// Todo pasa por aquí: Cloudflare Access → sesión → filtro de rutas → CSRF → cabeceras de seguridad.
import { defineMiddleware } from 'astro:middleware';
import { entorno } from './servidor/entorno';
import { verificarAccess } from './servidor/access';
import { agenteUsuario, ipCliente } from './servidor/peticion';
import { COOKIE_SESION, leerSesion, quitarCookie } from './servidor/sesiones';
import { registrar } from './servidor/bitacora';
import { igualesSeguro, tokenAleatorio } from './servidor/cripto';
import { denegar, soloOwner } from './servidor/autorizacion';

export const COOKIE_CSRF_LOGIN = '__Host-bm_csrf';
const METODOS_SEGUROS = new Set(['GET', 'HEAD', 'OPTIONS']);
const RUTAS_PUBLICAS = new Set(['/login', '/robots.txt']);
const RUTA_2FA = '/login/verificar';
// Con contraseña temporal solo se puede elegir la nueva (o salir).
export const RUTA_CONTRASENA_NUEVA = '/cuenta/contrasena';

function cabecerasDeSeguridad(r: Response): Response {
  const h = r.headers;
  h.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains');
  h.set('X-Content-Type-Options', 'nosniff');
  h.set('X-Frame-Options', 'DENY');
  h.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  h.set('Permissions-Policy', 'accelerometer=(), autoplay=(), camera=(), display-capture=(), encrypted-media=(), fullscreen=(self), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), midi=(), payment=(), picture-in-picture=(), publickey-credentials-get=(self), screen-wake-lock=(), sync-xhr=(), usb=(), xr-spatial-tracking=()');
  h.set('Cross-Origin-Opener-Policy', 'same-origin');
  h.set('Cross-Origin-Resource-Policy', 'same-origin');
  h.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  if (!h.has('Cache-Control')) h.set('Cache-Control', 'no-store');
  return r;
}

function texto(estado: number, mensaje: string): Response {
  return new Response(mensaje, { status: estado, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

async function tokenEnviado(request: Request): Promise<string> {
  const cabecera = request.headers.get('x-csrf-token');
  if (cabecera) return cabecera;
  const tipo = request.headers.get('content-type') ?? '';
  if (tipo.includes('application/x-www-form-urlencoded') || tipo.includes('multipart/form-data')) {
    try {
      const v = (await request.clone().formData()).get('_csrf');
      return typeof v === 'string' ? v : '';
    } catch {
      return '';
    }
  }
  return '';
}

export const onRequest = defineMiddleware(async (ctx, next) => {
  const ruta = ctx.url.pathname.replace(/\/+$/, '') || '/';
  const env = entorno();

  // 1) Cloudflare Access. En Vercel es obligatorio; en local se usa si está configurado.
  let detrasDeAccess = false;
  if (env.access || env.exigeAccess) {
    const a = await verificarAccess(ctx.request);
    if (!a.ok) {
      if (a.motivo !== 'access-sin-configurar') {
        await registrar({ accion: 'access_rechazado', ip: ctx.clientAddress, userAgent: agenteUsuario(ctx.request), detalle: { motivo: a.motivo, ruta } });
      }
      return cabecerasDeSeguridad(texto(a.motivo === 'access-sin-configurar' ? 503 : 403,
        a.motivo === 'access-sin-configurar' ? 'Panel no disponible: falta configurar Cloudflare Access.' : 'Acceso denegado.'));
    }
    detrasDeAccess = true;
  }

  ctx.locals.ip = ipCliente(ctx, detrasDeAccess);
  ctx.locals.userAgent = agenteUsuario(ctx.request);
  ctx.locals.sesion = null;
  ctx.locals.csrfLogin = '';

  // El panel vivía en /admin/...: los enlaces y marcadores viejos llevan a la ruta nueva (sin "/admin").
  if (ruta === '/admin' || ruta.startsWith('/admin/')) {
    const nueva = (ruta.slice('/admin'.length) || '/') + ctx.url.search;
    return cabecerasDeSeguridad(new Response(null, { status: METODOS_SEGUROS.has(ctx.request.method) ? 301 : 308, headers: { Location: nueva } }));
  }
  // La bitácora ya no se muestra (se sigue guardando): su lugar en el menú lo ocupa Configuración.
  if (ruta === '/bitacora' || ruta === '/bitacora.csv') {
    return cabecerasDeSeguridad(new Response(null, { status: 301, headers: { Location: '/configuracion' } }));
  }

  // 2) Sesión.
  const token = ctx.cookies.get(COOKIE_SESION)?.value;
  if (token) {
    const lectura = await leerSesion(token);
    if (lectura.sesion) ctx.locals.sesion = lectura.sesion;
    else {
      quitarCookie(ctx.cookies);
      if (lectura.expirada && lectura.usuario) {
        await registrar({ accion: 'sesion_expirada', usuarioId: lectura.usuario.id, nombre: lectura.usuario.nombre, ip: ctx.locals.ip, userAgent: ctx.locals.userAgent });
      }
    }
  }
  const sesion = ctx.locals.sesion;
  const esApi = ruta.startsWith('/api/');

  // 3) Filtro de rutas (cada página vuelve a comprobarlo). Todo el sitio es el panel: sin sesión solo
  // se ve el login (los archivos estáticos de /_astro y /marca no pasan por aquí).
  {
    if (ruta === '/salir') {
      // Cerrar sesión sirve también a mitad del 2FA ("Entrar con otra cuenta").
      if (!sesion) return cabecerasDeSeguridad(ctx.redirect('/login', 303));
    } else if (ruta === RUTA_2FA) {
      if (!sesion) return cabecerasDeSeguridad(ctx.redirect('/login?vencida=1', 303));
      if (sesion.estado === 'activa') return cabecerasDeSeguridad(ctx.redirect('/', 303));
    } else if (RUTAS_PUBLICAS.has(ruta)) {
      if (sesion?.estado === 'activa' && METODOS_SEGUROS.has(ctx.request.method)) return cabecerasDeSeguridad(ctx.redirect('/', 303));
    } else if (!sesion || sesion.estado !== 'activa') {
      if (esApi || !METODOS_SEGUROS.has(ctx.request.method)) return cabecerasDeSeguridad(texto(401, 'Inicia sesión.'));
      return cabecerasDeSeguridad(ctx.redirect('/login', 303));
    } else if (sesion.usuario.debeCambiarContrasena && ruta !== RUTA_CONTRASENA_NUEVA) {
      if (esApi) return cabecerasDeSeguridad(texto(403, 'Primero elige tu contraseña nueva.'));
      return cabecerasDeSeguridad(ctx.redirect(RUTA_CONTRASENA_NUEVA, 303));
    } else if (soloOwner(ruta) && sesion.usuario.rol !== 'owner') {
      return cabecerasDeSeguridad(esApi ? texto(403, 'Sin permiso.') : await denegar(ctx, sesion));
    }
  }

  // 4) CSRF en toda mutación: token de la sesión, o doble envío (cookie + campo) antes de tenerla.
  if (!METODOS_SEGUROS.has(ctx.request.method)) {
    const enviado = await tokenEnviado(ctx.request);
    const esperado = sesion ? sesion.csrf : (ctx.cookies.get(COOKIE_CSRF_LOGIN)?.value ?? '');
    if (!enviado || !esperado || !igualesSeguro(enviado, esperado)) {
      await registrar({ accion: 'csrf_rechazado', usuarioId: sesion?.usuario.id, nombre: sesion?.usuario.nombre, ip: ctx.locals.ip, userAgent: ctx.locals.userAgent, detalle: { ruta } });
      return cabecerasDeSeguridad(texto(403, 'La página caducó o la petición no es válida. Recarga e inténtalo de nuevo.'));
    }
  }

  // Token CSRF para el formulario de login (doble envío).
  if (ruta === '/login') {
    let csrf = ctx.cookies.get(COOKIE_CSRF_LOGIN)?.value;
    if (!csrf || csrf.length !== 43) {
      csrf = tokenAleatorio(32);
      ctx.cookies.set(COOKIE_CSRF_LOGIN, csrf, { httpOnly: true, secure: true, sameSite: 'strict', path: '/', maxAge: 60 * 60 });
    }
    ctx.locals.csrfLogin = csrf;
  }

  try {
    return cabecerasDeSeguridad(await next());
  } catch (e) {
    // Sin detalles internos hacia el cliente; el detalle queda en el log del servidor.
    console.error('[panel] error en', ruta, e instanceof Error ? e.message : e);
    return cabecerasDeSeguridad(texto(500, 'Algo salió mal. Inténtalo de nuevo.'));
  }
});
