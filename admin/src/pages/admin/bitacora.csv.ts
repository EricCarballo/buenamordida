// Exportación de la bitácora a CSV (solo owner). Las celdas se neutralizan contra fórmulas.
import type { APIRoute } from 'astro';
import { exigir } from '../../servidor/autorizacion';
import { ACCIONES, celdaCsv, registrar, todasParaCsv, type Accion } from '../../servidor/bitacora';
import { leerFiltros } from '../../lib/filtros-bitacora';

export const GET: APIRoute = async (ctx) => {
  const s = await exigir(ctx, 'owner');
  if (s instanceof Response) return s;
  const { filtros } = leerFiltros(ctx.url);
  const filas = await todasParaCsv(filtros);
  const encabezado = ['fecha', 'accion', 'descripcion', 'usuario', 'ip', 'user_agent', 'detalle'];
  const lineas = [encabezado.map(celdaCsv).join(',')];
  for (const f of filas) {
    lineas.push([f.fecha, f.accion, ACCIONES[f.accion as Accion] ?? '', f.nombre, f.ip, f.userAgent, f.detalle].map(celdaCsv).join(','));
  }
  await registrar({ accion: 'bitacora_exportada', usuarioId: s.usuario.id, nombre: s.usuario.nombre, ip: ctx.locals.ip, userAgent: ctx.locals.userAgent, detalle: { filas: filas.length } });
  const hoy = new Date().toISOString().slice(0, 10);
  // BOM para que Excel lea bien los acentos.
  return new Response(`﻿${lineas.join('\r\n')}\r\n`, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="bitacora-${hoy}.csv"`,
    },
  });
};
