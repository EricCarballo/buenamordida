// Operaciones sobre cuentas. No hay registro: crearUsuario solo lo llama la CLI (scripts/admin.ts).
import { and, eq, isNull } from 'drizzle-orm';
import { bd } from './bd';
import { codigosRecuperacion, usuarios, type Rol } from './esquema';
import { cifrar, descifrar, hashContrasena } from './cripto';
import { hashCodigoRecuperacion, nuevosCodigosRecuperacion, nuevoSecretoTotp } from './totp';
import { normalizarNombre } from './entorno';

export async function buscarPorNombre(nombre: string) {
  const [u] = await bd().select().from(usuarios).where(eq(usuarios.nombre, normalizarNombre(nombre))).limit(1);
  return u ?? null;
}

export async function buscarPorId(id: string) {
  const [u] = await bd().select().from(usuarios).where(eq(usuarios.id, id)).limit(1);
  return u ?? null;
}

export function secretoTotpDe(u: { totpSecreto: string }): string {
  return descifrar(u.totpSecreto);
}

/** Crea la cuenta con su contraseña, su secreto TOTP y sus códigos de recuperación (en claro solo aquí). */
export async function crearUsuario(datos: { nombre: string; rol: Rol; contrasena: string; secretoTotp?: string; temporal?: boolean }) {
  const secreto = datos.secretoTotp ?? nuevoSecretoTotp();
  const codigos = nuevosCodigosRecuperacion();
  const u = await bd().transaction(async (tx) => {
    const [nuevo] = await tx.insert(usuarios).values({
      nombre: normalizarNombre(datos.nombre),
      rol: datos.rol,
      hashContrasena: await hashContrasena(datos.contrasena),
      totpSecreto: cifrar(secreto),
      debeCambiarContrasena: datos.temporal ?? false,
    }).returning();
    await tx.insert(codigosRecuperacion).values(codigos.map((c) => ({ usuarioId: nuevo!.id, hash: hashCodigoRecuperacion(c) })));
    return nuevo!;
  });
  return { usuario: u, secreto, codigos };
}

/** Con temporal, la persona tendrá que elegir una contraseña propia la próxima vez que entre. */
export async function cambiarContrasena(usuarioId: string, contrasena: string, temporal = false): Promise<void> {
  await bd().update(usuarios).set({ hashContrasena: await hashContrasena(contrasena), contrasenaCambiada: new Date(), debeCambiarContrasena: temporal }).where(eq(usuarios.id, usuarioId));
}

export async function guardarPasoTotp(usuarioId: string, paso: number): Promise<void> {
  await bd().update(usuarios).set({ totpUltimoPaso: paso }).where(eq(usuarios.id, usuarioId));
}

export async function cambiarSecretoTotp(usuarioId: string, secreto: string, paso: number): Promise<void> {
  await bd().update(usuarios).set({ totpSecreto: cifrar(secreto), totpUltimoPaso: paso }).where(eq(usuarios.id, usuarioId));
}

export async function regenerarCodigos(usuarioId: string): Promise<string[]> {
  const codigos = nuevosCodigosRecuperacion();
  await bd().transaction(async (tx) => {
    await tx.delete(codigosRecuperacion).where(eq(codigosRecuperacion.usuarioId, usuarioId));
    await tx.insert(codigosRecuperacion).values(codigos.map((c) => ({ usuarioId, hash: hashCodigoRecuperacion(c) })));
  });
  return codigos;
}

/** Marca como usado el código si existe y no se había usado. Devuelve cuántos quedan, o null si no sirvió. */
export async function usarCodigoRecuperacion(usuarioId: string, codigo: string): Promise<number | null> {
  const hash = hashCodigoRecuperacion(codigo);
  const usado = await bd()
    .update(codigosRecuperacion)
    .set({ usadoEn: new Date() })
    .where(and(eq(codigosRecuperacion.usuarioId, usuarioId), eq(codigosRecuperacion.hash, hash), isNull(codigosRecuperacion.usadoEn)))
    .returning({ id: codigosRecuperacion.id });
  if (!usado.length) return null;
  return codigosRestantes(usuarioId);
}

export async function codigosRestantes(usuarioId: string): Promise<number> {
  const filas = await bd().select({ id: codigosRecuperacion.id }).from(codigosRecuperacion)
    .where(and(eq(codigosRecuperacion.usuarioId, usuarioId), isNull(codigosRecuperacion.usadoEn)));
  return filas.length;
}

export async function anotarAcceso(usuarioId: string, ip: string): Promise<void> {
  await bd().update(usuarios).set({ ultimoAcceso: new Date(), ultimoAccesoIp: ip }).where(eq(usuarios.id, usuarioId));
}
