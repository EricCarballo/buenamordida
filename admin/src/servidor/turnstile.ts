// Cloudflare Turnstile: se valida SIEMPRE en el servidor; el widget del navegador no basta.
import { entorno } from './entorno';

export async function verificarTurnstile(token: string, ip: string): Promise<boolean> {
  if (!token || token.length > 2048) return false;
  const datos = new URLSearchParams({ secret: entorno().turnstileSecretKey, response: token });
  if (ip !== 'desconocida') datos.set('remoteip', ip);
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: datos,
      signal: AbortSignal.timeout(8_000),
    });
    const j = (await r.json()) as { success?: boolean };
    return j.success === true;
  } catch (e) {
    console.error('[turnstile] no se pudo verificar:', (e as Error).message);
    return false;
  }
}
