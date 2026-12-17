// Segundo factor: TOTP (RFC 6238, compatible con Google Authenticator, 1Password, Authy) y códigos
// de recuperación de un solo uso.
import { Secret, TOTP } from 'otpauth';
import QRCode from 'qrcode';
import { randomInt } from 'node:crypto';
import { hmac } from './cripto';

const EMISOR = 'Buena Mordida Admin';
const PERIODO = 30;

function totp(secretoBase32: string, nombre: string): TOTP {
  return new TOTP({ issuer: EMISOR, label: nombre, algorithm: 'SHA1', digits: 6, period: PERIODO, secret: Secret.fromBase32(secretoBase32) });
}

export function nuevoSecretoTotp(): string {
  return new Secret({ size: 20 }).base32;
}

export function uriTotp(secretoBase32: string, nombre: string): string {
  return totp(secretoBase32, nombre).toString();
}

/** QR como data URL de SVG (img-src 'self' data: en la CSP). */
export async function qrTotp(secretoBase32: string, nombre: string): Promise<string> {
  const svg = await QRCode.toString(uriTotp(secretoBase32, nombre), { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#19191A', light: '#FFFFFF' } });
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

/** El secreto en grupos de 4 para teclearlo a mano (alternativa al QR). */
export function secretoLegible(secretoBase32: string): string {
  return secretoBase32.replace(/(.{4})/g, '$1 ').trim();
}

export function limpiarCodigo(entrada: string): string {
  return entrada.replace(/[\s-]/g, '');
}

/**
 * Devuelve el paso (contador de 30 s) del código si es válido y posterior a `ultimoPaso`, o null.
 * Acepta un paso de desfase (±30 s) por relojes desajustados.
 */
export function verificarTotp(secretoBase32: string, nombre: string, codigo: string, ultimoPaso: number, ahora = Date.now()): number | null {
  const limpio = limpiarCodigo(codigo);
  if (!/^\d{6}$/.test(limpio)) return null;
  const t = totp(secretoBase32, nombre);
  const delta = t.validate({ token: limpio, timestamp: ahora, window: 1 });
  if (delta === null) return null;
  const paso = t.counter({ timestamp: ahora }) + delta;
  return paso > ultimoPaso ? paso : null;
}

// Sin 0/O, 1/I/L para que no se confundan al copiarlos.
const ALFABETO = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

export const CANTIDAD_CODIGOS = 10;

export function nuevosCodigosRecuperacion(): string[] {
  return Array.from({ length: CANTIDAD_CODIGOS }, () => {
    const c = Array.from({ length: 10 }, () => ALFABETO[randomInt(ALFABETO.length)]).join('');
    return `${c.slice(0, 5)}-${c.slice(5)}`;
  });
}

export function normalizarCodigoRecuperacion(entrada: string): string | null {
  const limpio = limpiarCodigo(entrada).toUpperCase();
  if (!/^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{10}$/.test(limpio)) return null;
  return `${limpio.slice(0, 5)}-${limpio.slice(5)}`;
}

export function hashCodigoRecuperacion(codigo: string): string {
  return hmac('codigo-recuperacion', codigo);
}
