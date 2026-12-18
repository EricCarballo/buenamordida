// Autorización por rol. Cada página y endpoint protegido la llama al inicio, además del filtro
// por ruta del middleware: ocultar un botón nunca es la única barrera.
//   const s = await exigir(Astro, 'owner'); if (s instanceof Response) return s;
import type { APIContext } from 'astro';
import type { Rol } from './esquema';
import type { SesionActual } from './sesiones';
import { registrar } from './bitacora';

type Ctx = Pick<APIContext, 'locals' | 'url' | 'redirect' | 'rewrite' | 'request'>;

export const RUTAS_OWNER = ['/configuracion', '/publicar'];

export function soloOwner(ruta: string): boolean {
  return RUTAS_OWNER.some((r) => ruta === r || ruta.startsWith(`${r}/`) || ruta.startsWith(`${r}.`));
}

export async function denegar(ctx: Ctx, s: SesionActual): Promise<Response> {
  await registrar({ accion: 'acceso_denegado', usuarioId: s.usuario.id, nombre: s.usuario.nombre, ip: ctx.locals.ip, userAgent: ctx.locals.userAgent, detalle: { ruta: ctx.url.pathname, metodo: ctx.request.method } });
  return ctx.rewrite('/prohibido');
}

/** owner puede todo; editor edita el contenido y lo ve en la vista previa, pero no publica. */
export async function exigir(ctx: Ctx, rol: Rol = 'editor'): Promise<SesionActual | Response> {
  const s = ctx.locals.sesion;
  if (!s || s.estado !== 'activa') return ctx.redirect('/login', 303);
  if (rol === 'owner' && s.usuario.rol !== 'owner') return denegar(ctx, s);
  return s;
}

export function esOwner(s: SesionActual | null | undefined): boolean {
  return s?.usuario.rol === 'owner';
}
