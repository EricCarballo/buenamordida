// Catálogo de fotos y videos que ya están en la landing (src/assets). Las fotos subidas desde el
// panel ("subidas/…", en R2) se listan aparte (servidor/medios.ts).
import type { ImageMetadata } from 'astro';
import { esSubida } from '../../../contenido/subidas';

const fotos = import.meta.glob<{ default: ImageMetadata }>('../../../src/assets/**/*.{jpg,jpeg,png,webp,avif}', { eager: true });
const videos = import.meta.glob<string>('../../../src/assets/**/*.{mp4,webm}', { eager: true, query: '?url', import: 'default' });

export interface Medio {
  /** Ruta dentro de src/assets sin extensión, como la guarda el contenido ("eventos/boda"). */
  archivo: string;
  tipo: 'foto' | 'video';
  carpeta: string;
  imagen?: ImageMetadata;
  url?: string;
}

const relativo = (ruta: string) => ruta.replace(/^.*\/src\/assets\//, '').replace(/\.[a-z0-9]+$/i, '');
// El logo no se elige como foto de contenido.
const elegible = (archivo: string) => !archivo.startsWith('logo/');

export const MEDIOS: Medio[] = [
  ...Object.entries(fotos).map(([ruta, m]) => ({ archivo: relativo(ruta), tipo: 'foto' as const, imagen: m.default })),
  ...Object.entries(videos).map(([ruta, url]) => ({ archivo: relativo(ruta), tipo: 'video' as const, url })),
]
  .filter((m) => elegible(m.archivo))
  .map((m) => ({ ...m, carpeta: m.archivo.split('/')[0] ?? '' }))
  .sort((a, b) => a.archivo.localeCompare(b.archivo));

export const medio = (archivo: string, tipo?: 'foto' | 'video') => MEDIOS.find((m) => m.archivo === archivo && (!tipo || m.tipo === tipo));

/** Nombres de carpeta en español para agrupar la lista. */
export const CARPETAS: Record<string, string> = {
  barra: 'La barra',
  eventos: 'Eventos',
  galeria: 'Galería',
  opiniones: 'Opiniones',
  vasitos: 'Vasitos',
  videos: 'Videos',
};

/** Fotos y videos elegidos que todavía no existen en src/assets. No impide guardar ni publicar: la
 *  landing muestra un espacio con el nombre del archivo que falta, para saber qué subir. */
export function archivosQueFaltan(valor: unknown, ruta: string[] = []): { ruta: string; mensaje: string }[] {
  if (Array.isArray(valor)) return valor.flatMap((v, i) => archivosQueFaltan(v, [...ruta, String(i)]));
  if (!valor || typeof valor !== 'object') return [];
  const o = valor as Record<string, unknown>;
  const problemas: { ruta: string; mensaje: string }[] = [];
  for (const [k, v] of Object.entries(o)) {
    if ((k === 'foto' || k === 'archivo') && typeof v === 'string') {
      if (v === '' || esSubida(v)) continue; // vacío (opcional o ya marcado) o foto subida a R2
      const tipo = k === 'archivo' && o.tipo === 'video' ? 'video' : 'foto';
      if (!medio(v, tipo)) problemas.push({ ruta: [...ruta, k].join('.'), mensaje: `Todavía no existe src/assets/${v}: en la página se ve un espacio vacío.` });
    } else if (v && typeof v === 'object') problemas.push(...archivosQueFaltan(v, [...ruta, k]));
  }
  return problemas;
}
