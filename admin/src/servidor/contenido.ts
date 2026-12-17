// Contenido de la landing: borradores por documento, publicaciones inmutables y el Deploy Hook.
//   - Guardar valida el documento y usa la revisión para no pisar cambios de otra persona.
//   - Publicar junta todos los borradores, valida el sitio completo, crea una publicación nueva
//     y le pide a Vercel recompilar la landing. Si cambió la política de cookies, sube la versión
//     del consentimiento para que el aviso vuelva a preguntar.
//   - Restaurar crea una publicación nueva con el contenido de una anterior y pone los borradores igual.
// Un documento sin fila en contenido_borradores es igual a lo publicado (revisión 0).
import { and, desc, eq, sql } from 'drizzle-orm';
import { bd } from './bd';
import { contenidoBorradores, publicaciones } from './esquema';
import { entorno } from './entorno';
import { CLAVES, esquemaSitio, esquemas, type ClaveDocumento, type Sitio } from '../../../contenido/esquema';
import { predeterminado } from '../../../contenido/predeterminado';

export type Problemas = { ruta: string; mensaje: string }[];

export interface Borrador {
  clave: ClaveDocumento;
  datos: unknown;
  /** 0 = sin cambios guardados: es lo publicado (o el contenido inicial). */
  revision: number;
  actualizado: Date | null;
}

export interface Quien { usuarioId: string | null; nombre: string }

export function esClave(c: string): c is ClaveDocumento {
  return (CLAVES as string[]).includes(c);
}

/** JSON con las llaves ordenadas, para comparar contenidos sin importar el orden. */
export function canonico(v: unknown): string {
  return JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a.localeCompare(b))) : x));
}

const aProblemas = (issues: { path: PropertyKey[]; message: string }[]): Problemas =>
  issues.map((i) => ({ ruta: i.path.map(String).join('.'), mensaje: i.message }));

export function validarDocumento<K extends ClaveDocumento>(clave: K, datos: unknown) {
  const r = esquemas[clave].safeParse(datos);
  if (r.success) return { ok: true as const, datos: r.data };
  return { ok: false as const, problemas: aProblemas(r.error.issues) };
}

export function validarSitio(datos: unknown) {
  const r = esquemaSitio.safeParse(datos);
  if (r.success) return { ok: true as const, sitio: r.data as Sitio };
  return { ok: false as const, problemas: aProblemas(r.error.issues) };
}

export async function ultimaPublicacion() {
  const [fila] = await bd().select().from(publicaciones).orderBy(desc(publicaciones.id)).limit(1);
  return fila ?? null;
}

export async function borradores(): Promise<Record<ClaveDocumento, Borrador>> {
  const [filas, pub] = await Promise.all([bd().select().from(contenidoBorradores), ultimaPublicacion()]);
  const base = (pub?.datos as Sitio | undefined) ?? predeterminado;
  const porClave = new Map(filas.map((f) => [f.clave, f]));
  return Object.fromEntries(CLAVES.map((clave) => {
    const f = porClave.get(clave);
    return [clave, f ? { clave, datos: f.datos, revision: f.revision, actualizado: f.actualizado } : { clave, datos: base[clave], revision: 0, actualizado: null }];
  })) as Record<ClaveDocumento, Borrador>;
}

export async function borrador(clave: ClaveDocumento): Promise<Borrador> {
  return (await borradores())[clave];
}

/** El sitio armado con los borradores (para la vista previa). No se valida aquí. */
export async function sitioBorrador(): Promise<Record<ClaveDocumento, unknown>> {
  const todos = await borradores();
  return Object.fromEntries(CLAVES.map((c) => [c, todos[c].datos])) as Record<ClaveDocumento, unknown>;
}

export type ResultadoGuardar =
  | { ok: true; revision: number }
  | { ok: false; motivo: 'conflicto' }
  | { ok: false; motivo: 'invalido'; problemas: Problemas };

/** Guarda un documento si sigue en la revisión que la persona abrió. */
export async function guardarBorrador(clave: ClaveDocumento, datos: unknown, revisionAbierta: number, usuarioId: string): Promise<ResultadoGuardar> {
  const v = validarDocumento(clave, datos);
  if (!v.ok) return { ok: false, motivo: 'invalido', problemas: v.problemas };
  if (revisionAbierta === 0) {
    const r = await bd().insert(contenidoBorradores)
      .values({ clave, datos: v.datos, revision: 1, actualizadoPor: usuarioId })
      .onConflictDoNothing()
      .returning({ revision: contenidoBorradores.revision });
    return r[0] ? { ok: true, revision: 1 } : { ok: false, motivo: 'conflicto' };
  }
  const r = await bd().update(contenidoBorradores)
    .set({ datos: v.datos, revision: sql`${contenidoBorradores.revision} + 1`, actualizado: new Date(), actualizadoPor: usuarioId })
    .where(and(eq(contenidoBorradores.clave, clave), eq(contenidoBorradores.revision, revisionAbierta)))
    .returning({ revision: contenidoBorradores.revision });
  return r[0] ? { ok: true, revision: r[0].revision } : { ok: false, motivo: 'conflicto' };
}

/** Regresa el documento a lo publicado (o al contenido inicial si nunca se publicó). */
export async function descartarBorrador(clave: ClaveDocumento): Promise<boolean> {
  const r = await bd().delete(contenidoBorradores).where(eq(contenidoBorradores.clave, clave)).returning({ clave: contenidoBorradores.clave });
  return r.length > 0;
}

/** Documentos cuyo borrador es distinto de lo publicado. */
export async function pendientesDePublicar(): Promise<ClaveDocumento[]> {
  const [todos, pub] = await Promise.all([borradores(), ultimaPublicacion()]);
  if (!pub) return [...CLAVES];
  const publicado = pub.datos as Sitio;
  return CLAVES.filter((c) => canonico(todos[c].datos) !== canonico(publicado[c]));
}

export type Despliegue = 'pedido' | 'sin-hook' | 'fallo';

export type ResultadoPublicar =
  | { ok: true; id: number; versionConsentimiento: number; cambioConsentimiento: boolean; despliegue: Despliegue }
  | { ok: false; problemas: Problemas };

function siguienteVersion(anterior: { datos: unknown; versionConsentimiento: number } | undefined, sitio: Sitio): number {
  if (!anterior) return 1;
  const igual = canonico((anterior.datos as Sitio).cookies) === canonico(sitio.cookies);
  return igual ? anterior.versionConsentimiento : anterior.versionConsentimiento + 1;
}

async function crearPublicacion(sitio: Sitio, quien: Quien, nota: string, restauradaDe: number | null, limpiarBorradores: boolean) {
  return bd().transaction(async (tx) => {
    // Candado de la transacción: dos publicaciones a la vez no calculan la misma versión.
    await tx.execute(sql`select pg_advisory_xact_lock(4242001)`);
    const [anterior] = await tx.select().from(publicaciones).orderBy(desc(publicaciones.id)).limit(1);
    const versionConsentimiento = siguienteVersion(anterior, sitio);
    const [nueva] = await tx.insert(publicaciones)
      .values({ usuarioId: quien.usuarioId, nombre: quien.nombre, nota: nota || null, datos: sitio, versionConsentimiento, restauradaDe })
      .returning({ id: publicaciones.id });
    // Lo publicado pasa a ser la base: los borradores sin cambios ya no hacen falta.
    if (limpiarBorradores) await tx.delete(contenidoBorradores);
    if (!nueva) throw new Error('No se pudo crear la publicación.');
    return { id: nueva.id, versionConsentimiento, cambioConsentimiento: anterior !== undefined && versionConsentimiento !== anterior.versionConsentimiento };
  });
}

export async function publicar(quien: Quien, nota: string): Promise<ResultadoPublicar> {
  const v = validarSitio(await sitioBorrador());
  if (!v.ok) return { ok: false, problemas: v.problemas };
  const p = await crearPublicacion(v.sitio, quien, nota, null, true);
  return { ok: true, ...p, despliegue: await pedirDespliegue() };
}

/** Publica otra vez el contenido de una publicación anterior. Descarta los borradores. */
export async function restaurar(id: number, quien: Quien): Promise<ResultadoPublicar | null> {
  const [original] = await bd().select().from(publicaciones).where(eq(publicaciones.id, id));
  if (!original) return null;
  const v = validarSitio(original.datos);
  if (!v.ok) return { ok: false, problemas: v.problemas };
  const p = await crearPublicacion(v.sitio, quien, `Restaurada de la publicación #${id}`, id, true);
  return { ok: true, ...p, despliegue: await pedirDespliegue() };
}

export async function historial(limite = 30) {
  return bd().select({
    id: publicaciones.id,
    creada: publicaciones.creada,
    nombre: publicaciones.nombre,
    nota: publicaciones.nota,
    versionConsentimiento: publicaciones.versionConsentimiento,
    restauradaDe: publicaciones.restauradaDe,
  }).from(publicaciones).orderBy(desc(publicaciones.id)).limit(limite);
}

/** Le pide a Vercel recompilar la landing. No lanza errores: el resultado va a la bitácora. */
export async function pedirDespliegue(): Promise<Despliegue> {
  const hook = entorno().deployHook;
  if (!hook) return 'sin-hook';
  try {
    const r = await fetch(hook, { method: 'POST', signal: AbortSignal.timeout(10_000), redirect: 'error' });
    return r.ok ? 'pedido' : 'fallo';
  } catch (e) {
    console.error('[contenido] el Deploy Hook falló:', (e as Error).message);
    return 'fallo';
  }
}

/** Si no hay ninguna publicación, crea la primera con el contenido dado (por defecto el inicial). */
export async function sembrar(quien: Quien, sitio: unknown = predeterminado): Promise<{ creada: boolean; id: number }> {
  const v = validarSitio(sitio);
  if (!v.ok) throw new Error(`El contenido inicial no es válido: ${v.problemas.slice(0, 5).map((p) => `${p.ruta}: ${p.mensaje}`).join('; ')}`);
  const pub = await ultimaPublicacion();
  if (pub) return { creada: false, id: pub.id };
  const [nueva] = await bd().insert(publicaciones)
    .values({ usuarioId: quien.usuarioId, nombre: quien.nombre, nota: 'Contenido inicial', datos: v.sitio, versionConsentimiento: 1 })
    .returning({ id: publicaciones.id });
  if (!nueva) throw new Error('No se pudo crear la publicación inicial.');
  return { creada: true, id: nueva.id };
}
