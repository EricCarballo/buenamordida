// Bitácora inmutable de acciones. Nunca guarda contraseñas, códigos, tokens ni cookies.
import { and, desc, eq, gte, ilike, lt, sql, type SQL } from 'drizzle-orm';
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
  bitacora_exportada: 'Bitácora exportada',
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

export interface Filtros {
  accion?: string;
  nombre?: string;
  desde?: Date;
  hasta?: Date;
}

function condiciones(f: Filtros): SQL | undefined {
  const c: SQL[] = [];
  if (f.accion && f.accion in ACCIONES) c.push(eq(bitacora.accion, f.accion));
  if (f.nombre) c.push(ilike(bitacora.nombre, `%${f.nombre.replace(/[%_\\]/g, '\\$&')}%`));
  if (f.desde) c.push(gte(bitacora.fecha, f.desde));
  if (f.hasta) c.push(lt(bitacora.fecha, f.hasta));
  return c.length ? and(...c) : undefined;
}

export async function consultar(f: Filtros, pagina: number, porPagina = 50) {
  const donde = condiciones(f);
  const [filas, [{ total } = { total: 0 }]] = await Promise.all([
    bd().select().from(bitacora).where(donde).orderBy(desc(bitacora.id)).limit(porPagina).offset((pagina - 1) * porPagina),
    bd().select({ total: sql<number>`count(*)::int` }).from(bitacora).where(donde),
  ]);
  return { filas, total };
}

export async function todasParaCsv(f: Filtros) {
  return bd().select().from(bitacora).where(condiciones(f)).orderBy(desc(bitacora.id)).limit(50_000);
}

/** Celda CSV segura: comillas escapadas y sin fórmulas (=, +, -, @) que Excel pueda ejecutar. */
export function celdaCsv(v: unknown): string {
  let s = v == null ? '' : typeof v === 'string' ? v : v instanceof Date ? v.toISOString() : JSON.stringify(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

/** Los últimos inicios de sesión de una cuenta (el primero es el actual). */
export async function accesosRecientes(usuarioId: string, cuantos = 2) {
  return bd().select({ fecha: bitacora.fecha, ip: bitacora.ip, userAgent: bitacora.userAgent })
    .from(bitacora)
    .where(and(eq(bitacora.usuarioId, usuarioId), eq(bitacora.accion, 'login_ok')))
    .orderBy(desc(bitacora.id))
    .limit(cuantos);
}
