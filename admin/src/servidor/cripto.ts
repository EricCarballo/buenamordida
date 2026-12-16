// Primitivas criptográficas del panel. Todo con node:crypto y @node-rs/argon2.
import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes, timingSafeEqual } from 'node:crypto';
import { hash, verify } from '@node-rs/argon2';
import { entorno } from './entorno';

// Argon2id (el algoritmo por defecto de @node-rs/argon2) con los parámetros mínimos de OWASP:
// 19 MiB de memoria, 2 iteraciones, 1 hilo.
const ARGON2 = { memoryCost: 19_456, timeCost: 2, parallelism: 1 } as const;

export const LONGITUD_MINIMA_CONTRASENA = 12;
export const LONGITUD_MAXIMA_CONTRASENA = 256;

export function hashContrasena(contrasena: string): Promise<string> {
  return hash(contrasena.normalize('NFKC'), ARGON2);
}

export async function verificarContrasena(hashGuardado: string, contrasena: string): Promise<boolean> {
  try {
    return await verify(hashGuardado, contrasena.normalize('NFKC'));
  } catch {
    return false;
  }
}

// Hash de una contraseña que nadie conoce: se verifica contra él cuando el usuario no existe, para que
// la respuesta tarde lo mismo exista o no la cuenta.
let hashFicticio: Promise<string> | null = null;
export function hashParaCuentaInexistente(): Promise<string> {
  hashFicticio ??= hashContrasena(randomBytes(32).toString('base64url'));
  return hashFicticio;
}

function llave(proposito: string): Buffer {
  return Buffer.from(hkdfSync('sha256', entorno().sessionSecret, 'buena-mordida-admin', proposito, 32));
}

export function tokenAleatorio(bytes = 32): string {
  return randomBytes(bytes).toString('base64url');
}

/** HMAC-SHA256 en hex, con una llave distinta por propósito (sesiones, códigos de recuperación). */
export function hmac(proposito: string, valor: string): string {
  return createHmac('sha256', llave(proposito)).update(valor).digest('hex');
}

export function igualesSeguro(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function cifrar(texto: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', llave('totp'), iv);
  const datos = Buffer.concat([c.update(texto, 'utf8'), c.final()]);
  return [iv, datos, c.getAuthTag()].map((b) => b.toString('base64url')).join('.');
}

export function descifrar(guardado: string): string {
  const [iv, datos, etiqueta] = guardado.split('.').map((p) => Buffer.from(p, 'base64url'));
  if (!iv || !datos || !etiqueta) throw new Error('Dato cifrado con formato inválido');
  const d = createDecipheriv('aes-256-gcm', llave('totp'), iv);
  d.setAuthTag(etiqueta);
  return Buffer.concat([d.update(datos), d.final()]).toString('utf8');
}

/** Espera hasta que hayan pasado `ms` desde `inicio`: respuestas de login con tiempo constante. */
export async function completarTiempo(inicio: number, ms: number): Promise<void> {
  const resta = ms - (performance.now() - inicio);
  if (resta > 0) await new Promise((r) => setTimeout(r, resta));
}
