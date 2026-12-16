// Datos de la petición que van a la bitácora y a los límites de intentos.
import type { APIContext } from 'astro';

export function ipCliente(ctx: Pick<APIContext, 'request' | 'clientAddress'>, detrasDeAccess: boolean): string {
  // Solo se confía en la cabecera de Cloudflare cuando el token de Access ya se verificó: eso prueba
  // que la petición pasó por Cloudflare y nadie pudo inventar la cabecera.
  if (detrasDeAccess) {
    const cf = ctx.request.headers.get('cf-connecting-ip');
    if (cf) return cf.slice(0, 64);
  }
  try {
    return ctx.clientAddress.slice(0, 64);
  } catch {
    return 'desconocida';
  }
}

export function agenteUsuario(request: Request): string {
  return (request.headers.get('user-agent') ?? '').slice(0, 300);
}
