// Flujo de inicio de sesión en dos pasos: contraseña (+ Turnstile) y después TOTP o código de
// recuperación. Mensajes genéricos: nunca se dice si el usuario existe.
import { z } from 'astro/zod';
import { entorno, normalizarNombre } from './entorno';
import { hashParaCuentaInexistente, verificarContrasena } from './cripto';
import { verificarTurnstile } from './turnstile';
import { anotarIntento, revisarBloqueo } from './limites';
import { registrar } from './bitacora';
import { anotarAcceso, buscarPorNombre, buscarPorId, guardarPasoTotp, secretoTotpDe, usarCodigoRecuperacion } from './usuarios';
import { cerrarSesion, crearSesion, sumarIntento2fa, type SesionActual } from './sesiones';
import { normalizarCodigoRecuperacion, verificarTotp } from './totp';

export const MENSAJE_GENERICO = 'Usuario o contraseña incorrectos.';
export const MAX_INTENTOS_2FA = 5;

const formLogin = z.object({
  nombre: z.string().trim().max(254),
  contrasena: z.string().min(1).max(256),
  turnstile: z.string().max(2048),
});

type Ctx = { ip: string; userAgent: string };

export type ResultadoLogin =
  | { ok: true; token: string; expiraEn: Date; directo?: boolean }
  | { ok: false; estado: number; mensaje: string; nombre: string };

// Solo con `astro dev` (en tu computadora) se entra sin el código de la app. En cualquier build —Vercel o
// `npm start`— Astro reemplaza `import.meta.env.DEV` por `false` y este atajo desaparece del código.
const SIN_SEGUNDO_FACTOR_LOCAL = import.meta.env.DEV;

export async function pasoContrasena(datos: FormData, ctx: Ctx): Promise<ResultadoLogin> {
  const r = formLogin.safeParse({ nombre: datos.get('usuario') ?? '', contrasena: datos.get('contrasena') ?? '', turnstile: datos.get('cf-turnstile-response') ?? '' });
  const nombreEscrito = typeof datos.get('usuario') === 'string' ? String(datos.get('usuario')).slice(0, 32) : '';
  if (!r.success) return { ok: false, estado: 400, mensaje: MENSAJE_GENERICO, nombre: nombreEscrito };
  const nombre = normalizarNombre(r.data.nombre);

  if (!(await verificarTurnstile(r.data.turnstile, ctx.ip))) {
    await registrar({ accion: 'login_fallo', nombre, ...ctx, detalle: { motivo: 'turnstile' } });
    return { ok: false, estado: 400, mensaje: 'Completa la verificación de seguridad e inténtalo de nuevo.', nombre: nombreEscrito };
  }

  const bloqueo = await revisarBloqueo(ctx.ip, nombre);
  if (bloqueo.bloqueado) {
    await registrar({ accion: 'login_bloqueado', nombre, ...ctx, detalle: { minutos: bloqueo.minutos } });
    return { ok: false, estado: 429, mensaje: `Demasiados intentos. Vuelve a intentarlo en ${bloqueo.minutos} min.`, nombre: nombreEscrito };
  }

  const usuario = await buscarPorNombre(nombre);
  const permitido = Boolean(usuario?.activo && entorno().adminUsuarios.has(nombre));
  // Siempre se verifica un hash (el real o uno ficticio) para que el tiempo no delate la cuenta.
  const correcta = await verificarContrasena(usuario?.hashContrasena ?? (await hashParaCuentaInexistente()), r.data.contrasena);
  if (!usuario || !permitido || !correcta) {
    await anotarIntento(ctx.ip, nombre, false);
    await registrar({ accion: 'login_fallo', nombre, usuarioId: usuario?.id, ...ctx, detalle: { motivo: 'credenciales' } });
    return { ok: false, estado: 401, mensaje: MENSAJE_GENERICO, nombre: nombreEscrito };
  }

  if (SIN_SEGUNDO_FACTOR_LOCAL) {
    const activa = await crearSesion({ usuarioId: usuario.id, estado: 'activa', ...ctx });
    await anotarIntento(ctx.ip, nombre, true);
    await anotarAcceso(usuario.id, ctx.ip);
    await registrar({ accion: 'login_ok', nombre, usuarioId: usuario.id, ...ctx, detalle: { metodo: 'local_sin_2fa' } });
    return { ok: true, token: activa.token, expiraEn: activa.expiraEn, directo: true };
  }

  const { token, expiraEn } = await crearSesion({ usuarioId: usuario.id, estado: 'pendiente_2fa', ...ctx });
  await registrar({ accion: 'login_contrasena_ok', nombre, usuarioId: usuario.id, ...ctx });
  return { ok: true, token, expiraEn };
}

export type Resultado2fa =
  | { ok: true; token: string; expiraEn: Date; ipNueva: boolean; codigosRestantes?: number }
  | { ok: false; estado: number; mensaje: string; reiniciar: boolean };

export async function pasoSegundoFactor(sesion: SesionActual, datos: FormData, ctx: Ctx): Promise<Resultado2fa> {
  const metodo = datos.get('metodo') === 'recuperacion' ? 'recuperacion' : 'totp';
  const codigo = String(datos.get('codigo') ?? '').slice(0, 40);
  const { usuario: u } = sesion;

  const bloqueo = await revisarBloqueo(ctx.ip, u.nombre);
  if (bloqueo.bloqueado) {
    await cerrarSesion(sesion.id);
    await registrar({ accion: 'login_bloqueado', nombre: u.nombre, usuarioId: u.id, ...ctx, detalle: { paso: '2fa', minutos: bloqueo.minutos } });
    return { ok: false, estado: 429, mensaje: `Demasiados intentos. Vuelve a intentarlo en ${bloqueo.minutos} min.`, reiniciar: true };
  }

  const usuario = await buscarPorId(u.id);
  if (!usuario) return { ok: false, estado: 401, mensaje: 'Tu sesión terminó. Vuelve a entrar.', reiniciar: true };

  let valido = false;
  let restantes: number | undefined;
  if (metodo === 'totp') {
    const paso = verificarTotp(secretoTotpDe(usuario), usuario.nombre, codigo, usuario.totpUltimoPaso);
    if (paso !== null) {
      await guardarPasoTotp(usuario.id, paso);
      valido = true;
    }
  } else {
    const normal = normalizarCodigoRecuperacion(codigo);
    const quedan = normal ? await usarCodigoRecuperacion(usuario.id, normal) : null;
    if (quedan !== null) {
      valido = true;
      restantes = quedan;
      await registrar({ accion: 'codigo_recuperacion_usado', nombre: usuario.nombre, usuarioId: usuario.id, ...ctx, detalle: { restantes: quedan } });
    }
  }

  if (!valido) {
    const intentos = sesion.intentos2fa + 1;
    await anotarIntento(ctx.ip, usuario.nombre, false);
    await registrar({ accion: '2fa_fallo', nombre: usuario.nombre, usuarioId: usuario.id, ...ctx, detalle: { metodo, intento: intentos } });
    if (intentos >= MAX_INTENTOS_2FA) {
      await cerrarSesion(sesion.id);
      return { ok: false, estado: 401, mensaje: 'Demasiados códigos incorrectos. Vuelve a escribir tu contraseña.', reiniciar: true };
    }
    await sumarIntento2fa(sesion.id, intentos);
    return { ok: false, estado: 401, mensaje: metodo === 'totp' ? 'Ese código no es válido o ya se usó. Espera el siguiente.' : 'Ese código de recuperación no es válido o ya se usó.', reiniciar: false };
  }

  // Sesión nueva con otro identificador (la pendiente se borra): evita fijación de sesión.
  await cerrarSesion(sesion.id);
  const nueva = await crearSesion({ usuarioId: usuario.id, estado: 'activa', ...ctx });
  const ipNueva = Boolean(usuario.ultimoAccesoIp && usuario.ultimoAccesoIp !== ctx.ip);
  await anotarIntento(ctx.ip, usuario.nombre, true);
  await anotarAcceso(usuario.id, ctx.ip);
  await registrar({ accion: 'login_ok', nombre: usuario.nombre, usuarioId: usuario.id, ...ctx, detalle: { metodo, ipNueva } });
  return { ok: true, token: nueva.token, expiraEn: nueva.expiraEn, ipNueva, codigosRestantes: restantes };
}
