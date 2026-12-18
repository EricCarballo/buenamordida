// Bitácora inmutable de acciones. Nunca guarda contraseñas, códigos, tokens ni cookies.
// Ya no se muestra en el panel; se sigue guardando para revisar en la base si algún día hace falta.
import { and, desc, eq } from 'drizzle-orm';
import { bd } from './bd';
import { bitacora } from './esquema';

export const ACCIONES = {
  login_ok: 'Inicio de sesión',
  login_contrasena_ok: 'Contraseña correcta (falta 2FA)',
  login_fallo: 'Inicio de sesión fallido',
  login_bloqueado: 'Intento bloqueado por límite',
  '2fa_fallo': 'Código 2FA incorrecto',
  codigo_recuperacion_usado: 'Código de recuperación usado',
  logout: 'Cierre de sesión',
  sesion_expirada: 'Sesión expirada',
  sesion_revocada: 'Sesión cerrada a distancia',
  contrasena_cambiada: 'Contraseña cambiada',
  totp_reconfigurado: '2FA reconfigurado',
  codigos_regenerados: 'Códigos de recuperación nuevos',
  acceso_denegado: 'Acceso denegado (rol)',
  csrf_rechazado: 'Petición rechazada (CSRF)',
  access_rechazado: 'Rechazado por Cloudflare Access',
  usuario_creado: 'Usuario creado (CLI)',
  usuario_restablecido: 'Usuario restablecido (CLI)',
  usuario_desactivado: 'Usuario desactivado (CLI)',
  contenido_guardado: 'Contenido guardado (borrador)',
  contenido_descartado: 'Cambios descartados',
  contenido_publicado: 'Sitio publicado',
  contenido_restaurado: 'Publicación restaurada',
  despliegue_fallido: 'No se pudo recompilar la landing',
  medio_subido: 'Foto subida',
  medio_rechazado: 'Foto rechazada',
} as const;
export type Accion = keyof typeof ACCIONES;

export interface Entrada {
  accion: Accion;
  usuarioId?: string | null;
  nombre?: string | null;
  ip?: string | null;
  userAgent?: string | null;
  detalle?: Record<string, unknown>;
}

export async function registrar(e: Entrada): Promise<void> {
  try {
    await bd().insert(bitacora).values({
      accion: e.accion,
      usuarioId: e.usuarioId ?? null,
      nombre: e.nombre ?? null,
      ip: e.ip ?? null,
      userAgent: e.userAgent ?? null,
      detalle: e.detalle ?? null,
    });
  } catch (err) {
    // La acción principal no debe fallar por la bitácora, pero se deja rastro en el servidor.
    console.error('[bitacora] no se pudo registrar', e.accion, (err as Error).message);
  }
}

/** Los últimos inicios de sesión de una cuenta (el primero es el actual). */
export async function accesosRecientes(usuarioId: string, cuantos = 2) {
  return bd().select({ fecha: bitacora.fecha, ip: bitacora.ip, userAgent: bitacora.userAgent })
    .from(bitacora)
    .where(and(eq(bitacora.usuarioId, usuarioId), eq(bitacora.accion, 'login_ok')))
    .orderBy(desc(bitacora.id))
    .limit(cuantos);
}
