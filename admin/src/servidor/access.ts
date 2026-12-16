// Verificación del token de Cloudflare Access (Zero Trust). Aunque alguien llegue al panel por otra
// URL (*.vercel.app), sin un token firmado por Cloudflare para esta aplicación no pasa.
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { entorno, normalizarEmail } from './entorno';

let jwks: ReturnType<typeof createRemoteJWKSet> | null = null;

export type ResultadoAccess = { ok: true; email: string } | { ok: false; motivo: string };

export async function verificarAccess(request: Request): Promise<ResultadoAccess> {
  const config = entorno().access;
  if (!config) return { ok: false, motivo: 'access-sin-configurar' };
  const token = request.headers.get('cf-access-jwt-assertion');
  if (!token) return { ok: false, motivo: 'sin-token' };
  jwks ??= createRemoteJWKSet(new URL(`https://${config.equipo}/cdn-cgi/access/certs`));
  try {
    const { payload } = await jwtVerify(token, jwks, { issuer: `https://${config.equipo}`, audience: config.aud });
    const email = typeof payload.email === 'string' ? normalizarEmail(payload.email) : '';
    if (!email || !entorno().accessEmails.has(email)) return { ok: false, motivo: 'correo-no-permitido' };
    return { ok: true, email };
  } catch {
    return { ok: false, motivo: 'token-invalido' };
  }
}
