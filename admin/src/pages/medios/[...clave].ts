// Sirve las fotos subidas cuando se guardan en local (sin R2). Con R2 salen de su dominio público.
import type { APIRoute } from 'astro';
import { exigir } from '../../servidor/autorizacion';
import { leerLocal } from '../../servidor/medios';

export const GET: APIRoute = async (ctx) => {
  const s = await exigir(ctx);
  if (s instanceof Response) return new Response(null, { status: 401 });
  const datos = await leerLocal(ctx.params.clave ?? '');
  if (!datos) return new Response('No existe.', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  return new Response(new Uint8Array(datos), {
    headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'private, max-age=31536000, immutable' },
  });
};
