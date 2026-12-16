// Cierra la sesión (activa o pendiente de 2FA). Solo POST con token CSRF (lo revisa el middleware).
import type { APIRoute } from 'astro';
import { cerrarSesion, quitarCookie } from '../../servidor/sesiones';
import { registrar } from '../../servidor/bitacora';

export const POST: APIRoute = async ({ locals, cookies, redirect }) => {
  const s = locals.sesion;
  if (s) {
    await cerrarSesion(s.id);
    await registrar({ accion: 'logout', usuarioId: s.usuario.id, nombre: s.usuario.nombre, ip: locals.ip, userAgent: locals.userAgent });
  }
  quitarCookie(cookies);
  return redirect('/admin/login?salio=1', 303);
};
