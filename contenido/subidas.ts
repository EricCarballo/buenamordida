// Fotos subidas desde el panel (R2). En el contenido se guardan como "subidas/<id>-<ancho>x<alto>":
// pasa el mismo validador que las rutas de src/assets y trae las medidas para reservar el espacio
// (sin saltos al cargar) y armar el srcset sin consultar nada al compilar la landing.

/** Anchos que se generan de cada foto; el último es el ancho final (máximo 1600 px). */
export const ANCHOS_SUBIDA = [480, 960, 1600] as const;
export const ANCHO_MAXIMO_SUBIDA = 1600;
/** Peso máximo del archivo original que se acepta (5 MB). */
export const PESO_MAXIMO_SUBIDA = 5 * 1024 * 1024;

const PATRON = /^subidas\/([0-9a-f]{32})-(\d{1,5})x(\d{1,5})$/;

export interface Subida {
  id: string;
  ancho: number;
  alto: number;
}

export const esSubida = (archivo: string) => PATRON.test(archivo);

export function leerSubida(archivo: string): Subida | null {
  const m = PATRON.exec(archivo);
  if (!m?.[1] || !m[2] || !m[3]) return null;
  const ancho = Number(m[2]);
  const alto = Number(m[3]);
  if (ancho < 1 || alto < 1 || ancho > ANCHO_MAXIMO_SUBIDA) return null;
  return { id: m[1], ancho, alto };
}

export const archivoSubida = (s: Subida) => `subidas/${s.id}-${s.ancho}x${s.alto}`;

/** Anchos disponibles de una foto: los estándar menores que su ancho, más su ancho final. */
export function anchosDe(ancho: number): number[] {
  return [...ANCHOS_SUBIDA.filter((w) => w < ancho), ancho];
}

/** Nombre del objeto en el bucket para un ancho. */
export const claveObjeto = (id: string, ancho: number) => `subidas/${id}-${ancho}.webp`;

/** URL pública de un ancho, con la base del bucket (sin "/" final). */
export const urlSubida = (base: string, id: string, ancho: number) => `${base}/${claveObjeto(id, ancho)}`;

/** srcset completo de una foto subida. */
export function srcsetSubida(base: string, s: Subida): string {
  return anchosDe(s.ancho).map((w) => `${urlSubida(base, s.id, w)} ${w}w`).join(', ');
}
