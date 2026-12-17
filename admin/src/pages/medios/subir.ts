// Sube una foto (multipart, campo "archivo"). Lo usa el editor al elegir una foto de la galería.
// CSRF y sesión los revisa el middleware; aquí, el rol, el límite por hora y la foto misma.
import type { APIRoute } from 'astro';
import { and, count, eq, gt } from 'drizzle-orm';
import { exigir } from '../../servidor/autorizacion';
import { registrar } from '../../servidor/bitacora';
import { bd } from '../../servidor/bd';
import { medios } from '../../servidor/esquema';
import { subirFoto } from '../../servidor/medios';

const POR_HORA = 60;

const json = (estado: number, cuerpo: unknown) =>
  new Response(JSON.stringify(cuerpo), { status: estado, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

export const POST: APIRoute = async (ctx) => {
  const s = await exigir(ctx);
  if (s instanceof Response) return json(401, { ok: false, mensaje: 'Tu sesión terminó. Vuelve a entrar.' });

  const [hechas] = await bd().select({ n: count() }).from(medios)
    .where(and(eq(medios.subidoPor, s.usuario.id), gt(medios.creado, new Date(Date.now() - 3_600_000))));
  if ((hechas?.n ?? 0) >= POR_HORA) return json(429, { ok: false, mensaje: `Llegaste al máximo de ${POR_HORA} fotos por hora. Espera un rato.` });

  let archivo: FormDataEntryValue | null = null;
  try {
    archivo = (await ctx.request.formData()).get('archivo');
  } catch {
    return json(400, { ok: false, mensaje: 'No llegó la foto. Inténtalo de nuevo.' });
  }
  if (!(archivo instanceof File)) return json(400, { ok: false, mensaje: 'No llegó ninguna foto.' });

  const quien = { usuarioId: s.usuario.id, nombre: s.usuario.nombre, ip: ctx.locals.ip, userAgent: ctx.locals.userAgent };
  const r = await subirFoto(archivo, s.usuario.id);
  if (!r.ok) {
    await registrar({ accion: 'medio_rechazado', ...quien, detalle: { motivo: r.mensaje, bytes: archivo.size } });
    return json(r.estado, { ok: false, mensaje: r.mensaje });
  }
  await registrar({ accion: 'medio_subido', ...quien, detalle: { archivo: r.archivo, bytes: archivo.size } });
  return json(201, r);
};
