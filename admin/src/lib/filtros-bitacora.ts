// Filtros de la bitácora desde el query string, validados (nunca se usan tal cual en SQL).
import { ACCIONES, type Filtros } from '../servidor/bitacora';

const fecha = (v: string | null, finDeDia = false): Date | undefined => {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return undefined;
  // Fechas de Navojoa (UTC-7, sin horario de verano).
  const d = new Date(`${v}T00:00:00-07:00`);
  if (Number.isNaN(d.getTime())) return undefined;
  return finDeDia ? new Date(d.getTime() + 86_400_000) : d;
};

export function leerFiltros(url: URL): { filtros: Filtros; crudos: Record<string, string>; pagina: number } {
  const p = url.searchParams;
  const accion = p.get('accion') ?? '';
  const nombre = (p.get('usuario') ?? '').slice(0, 64);
  const desde = p.get('desde') ?? '';
  const hasta = p.get('hasta') ?? '';
  const pagina = Math.max(1, Math.min(10_000, Number.parseInt(p.get('pagina') ?? '1', 10) || 1));
  return {
    filtros: { accion: accion in ACCIONES ? accion : undefined, nombre: nombre || undefined, desde: fecha(desde), hasta: fecha(hasta, true) },
    crudos: { accion: accion in ACCIONES ? accion : '', nombre, desde: fecha(desde) ? desde : '', hasta: fecha(hasta) ? hasta : '' },
    pagina,
  };
}
