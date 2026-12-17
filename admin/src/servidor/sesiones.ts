// Sesiones guardadas en el servidor. La cookie solo lleva un token aleatorio; la base guarda su HMAC.
import { and, eq, ne } from 'drizzle-orm';
import type { AstroCookies } from 'astro';
import { bd } from './bd';
import { sesiones, usuarios, type EstadoSesion, type Rol } from './esquema';
import { hmac, tokenAleatorio } from './cripto';
import { entorno } from './entorno';

export const COOKIE_SESION = '__Host-bm_sesion';
const PENDIENTE_MS = 5 * 60_000; // entre la contraseña y el código 2FA
const TOQUE_MS = 60_000; // no escribir en la base en cada petición

export interface SesionActual {
  id: string;
  idPublico: string;
  estado: EstadoSesion;
  csrf: string;
  creada: Date;
  intentos2fa: number;
  usuario: { id: string; nombre: string; rol: Rol; ultimoAcceso: Date | null; ultimoAccesoIp: string | null; debeCambiarContrasena: boolean };
}

const idDe = (token: string) => hmac('sesion', token);

export async function crearSesion(datos: { usuarioId: string; estado: EstadoSesion; ip: string; userAgent: string }) {
  const token = tokenAleatorio(32);
  const ahora = Date.now();
  const expiraEn = new Date(ahora + (datos.estado === 'pendiente_2fa' ? PENDIENTE_MS : entorno().maximaMs));
  await bd().insert(sesiones).values({
    id: idDe(token),
    usuarioId: datos.usuarioId,
    estado: datos.estado,
    csrf: tokenAleatorio(32),
    expiraEn,
    ip: datos.ip,
    userAgent: datos.userAgent,
  });
  return { token, expiraEn };
}

export function ponerCookie(cookies: AstroCookies, token: string, expiraEn: Date): void {
  cookies.set(COOKIE_SESION, token, {
    httpOnly: true,
    secure: true,
    sameSite: 'strict',
    path: '/',
    expires: expiraEn,
  });
}

export function quitarCookie(cookies: AstroCookies): void {
  cookies.delete(COOKIE_SESION, { path: '/', secure: true, httpOnly: true, sameSite: 'strict' });
}

export type Lectura = { sesion: SesionActual } | { sesion: null; expirada: boolean; usuario?: { id: string; nombre: string } };

export async function leerSesion(token: string | undefined, ahora = Date.now()): Promise<Lectura> {
  if (!token || token.length > 100) return { sesion: null, expirada: false };
  const id = idDe(token);
  const [fila] = await bd()
    .select({ s: sesiones, u: { id: usuarios.id, nombre: usuarios.nombre, rol: usuarios.rol, activo: usuarios.activo, ultimoAcceso: usuarios.ultimoAcceso, ultimoAccesoIp: usuarios.ultimoAccesoIp, debeCambiarContrasena: usuarios.debeCambiarContrasena } })
    .from(sesiones)
    .innerJoin(usuarios, eq(usuarios.id, sesiones.usuarioId))
    .where(eq(sesiones.id, id))
    .limit(1);
  if (!fila) return { sesion: null, expirada: false };
  const { s, u } = fila;
  const inactividad = s.estado === 'pendiente_2fa' ? PENDIENTE_MS : entorno().inactividadMs;
  const vencida = s.expiraEn.getTime() <= ahora || s.ultimaActividad.getTime() + inactividad <= ahora;
  // La lista ADMIN_USUARIOS se revisa en cada petición: quitar un usuario corta su acceso al instante.
  const permitida = u.activo && entorno().adminUsuarios.has(u.nombre);
  if (vencida || !permitida) {
    await bd().delete(sesiones).where(eq(sesiones.id, id));
    return { sesion: null, expirada: vencida, usuario: { id: u.id, nombre: u.nombre } };
  }
  if (ahora - s.ultimaActividad.getTime() > TOQUE_MS) {
    await bd().update(sesiones).set({ ultimaActividad: new Date(ahora) }).where(eq(sesiones.id, id));
  }
  return {
    sesion: {
      id,
      idPublico: s.idPublico,
      estado: s.estado,
      csrf: s.csrf,
      creada: s.creada,
      intentos2fa: s.intentos2fa,
      usuario: { id: u.id, nombre: u.nombre, rol: u.rol, ultimoAcceso: u.ultimoAcceso, ultimoAccesoIp: u.ultimoAccesoIp, debeCambiarContrasena: u.debeCambiarContrasena },
    },
  };
}

export async function cerrarSesion(id: string): Promise<void> {
  await bd().delete(sesiones).where(eq(sesiones.id, id));
}

export async function sumarIntento2fa(id: string, intentos: number): Promise<void> {
  await bd().update(sesiones).set({ intentos2fa: intentos }).where(eq(sesiones.id, id));
}

export async function sesionesDe(usuarioId: string) {
  return bd()
    .select({ idPublico: sesiones.idPublico, id: sesiones.id, creada: sesiones.creada, ultimaActividad: sesiones.ultimaActividad, ip: sesiones.ip, userAgent: sesiones.userAgent })
    .from(sesiones)
    .where(and(eq(sesiones.usuarioId, usuarioId), eq(sesiones.estado, 'activa')))
    .orderBy(sesiones.creada);
}

/** Cierra una sesión del MISMO usuario (protección IDOR: nunca solo por el id). */
export async function revocarSesion(usuarioId: string, idPublico: string): Promise<boolean> {
  const r = await bd().delete(sesiones).where(and(eq(sesiones.usuarioId, usuarioId), eq(sesiones.idPublico, idPublico))).returning({ id: sesiones.id });
  return r.length > 0;
}

export async function cerrarOtrasSesiones(usuarioId: string, idActual: string): Promise<number> {
  const r = await bd().delete(sesiones).where(and(eq(sesiones.usuarioId, usuarioId), ne(sesiones.id, idActual))).returning({ id: sesiones.id });
  return r.length;
}
