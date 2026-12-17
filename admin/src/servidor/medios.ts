// Fotos subidas desde la galería del teléfono o la computadora.
// 1) Se aceptan JPG, PNG, WebP y AVIF de hasta 5 MB (se revisa el contenido real, no la extensión).
// 2) sharp la gira según la cámara, le quita los metadatos (GPS incluido) y genera WebP de 480,
//    960 y 1600 px como máximo.
// 3) Los WebP van a R2 (o a admin/.medios en local) con nombres imposibles de adivinar e inmutables.
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { AwsClient } from 'aws4fetch';
import sharp from 'sharp';
import { desc } from 'drizzle-orm';
import { bd } from './bd';
import { medios } from './esquema';
import { entorno } from './entorno';
import { ANCHO_MAXIMO_SUBIDA, PESO_MAXIMO_SUBIDA, anchosDe, archivoSubida, claveObjeto } from '../../../contenido/subidas';

export const MB_MAXIMOS = PESO_MAXIMO_SUBIDA / 1024 / 1024;
/** Carpeta local cuando no hay R2 (ignorada por git). */
const CARPETA_LOCAL = resolve(process.cwd(), '.medios');
/** Fotos de más de 40 megapíxeles no se procesan (protege la memoria del servidor). */
const PIXELES_MAXIMOS = 40_000_000;

export type ResultadoSubida =
  | { ok: true; archivo: string; nombre: string; ancho: number; alto: number; miniatura: string }
  | { ok: false; estado: number; mensaje: string };

/** Base pública de las fotos: el dominio del bucket o, en local, la ruta del panel que las sirve. */
export function baseMedios(): string {
  return entorno().r2?.urlPublica ?? '/medios';
}

/** En Vercel sin R2 no hay dónde guardar (el disco de la función es temporal). */
export function puedeSubir(): boolean {
  return Boolean(entorno().r2) || !entorno().exigeAccess;
}

type Formato = 'jpeg' | 'png' | 'webp' | 'avif';

/** Formato por los primeros bytes del archivo. */
function formatoDe(b: Uint8Array): Formato | 'heic' | null {
  const ascii = (desde: number, hasta: number) => String.fromCharCode(...b.subarray(desde, hasta));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
  if (b[0] === 0x89 && ascii(1, 4) === 'PNG') return 'png';
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'webp';
  if (ascii(4, 8) === 'ftyp') {
    const marca = ascii(8, 12);
    if (marca === 'avif' || marca === 'avis') return 'avif';
    if (['heic', 'heix', 'hevc', 'mif1', 'msf1'].includes(marca)) return 'heic';
  }
  return null;
}

/** Nombre para mostrar: sin ruta ni extensión, sin caracteres raros, 60 caracteres como máximo. */
function nombreLimpio(nombre: string): string {
  const base = nombre.split(/[\\/]/).pop() ?? '';
  const limpio = base.replace(/\.[a-z0-9]{2,5}$/i, '').normalize('NFKC').replace(/[^\p{L}\p{N} ._-]/gu, ' ').replace(/\s+/g, ' ').trim();
  return (limpio || 'Foto').slice(0, 60);
}

let cliente: AwsClient | null = null;
async function guardarObjeto(clave: string, datos: Buffer): Promise<void> {
  const r2 = entorno().r2;
  if (!r2) {
    const destino = join(CARPETA_LOCAL, clave);
    await mkdir(dirname(destino), { recursive: true });
    await writeFile(destino, datos);
    return;
  }
  cliente ??= new AwsClient({ accessKeyId: r2.llave, secretAccessKey: r2.secreto, service: 's3', region: 'auto' });
  const r = await cliente.fetch(`https://${r2.cuenta}.r2.cloudflarestorage.com/${r2.bucket}/${clave}`, {
    method: 'PUT',
    body: new Uint8Array(datos),
    headers: {
      'Content-Type': 'image/webp',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Content-Length': String(datos.byteLength),
    },
    signal: AbortSignal.timeout(20_000),
  });
  if (!r.ok) throw new Error(`R2 respondió ${r.status} al guardar ${clave}`);
}

/** Lee una foto guardada en local (solo sin R2). Devuelve null si la clave no es válida o no existe. */
export async function leerLocal(clave: string): Promise<Buffer | null> {
  if (entorno().r2 || !/^subidas\/[0-9a-f]{32}-\d{1,5}\.webp$/.test(clave)) return null;
  try {
    return await readFile(join(CARPETA_LOCAL, clave));
  } catch {
    return null;
  }
}

export async function subirFoto(archivo: File, usuarioId: string): Promise<ResultadoSubida> {
  if (!puedeSubir()) return { ok: false, estado: 503, mensaje: 'Todavía no está configurado dónde guardar las fotos (R2).' };
  if (archivo.size === 0) return { ok: false, estado: 400, mensaje: 'El archivo está vacío.' };
  if (archivo.size > PESO_MAXIMO_SUBIDA) {
    return { ok: false, estado: 413, mensaje: `La foto pesa ${(archivo.size / 1024 / 1024).toFixed(1)} MB. El máximo es ${MB_MAXIMOS} MB.` };
  }
  const original = Buffer.from(await archivo.arrayBuffer());
  const formato = formatoDe(original);
  if (formato === 'heic') return { ok: false, estado: 415, mensaje: 'Las fotos HEIC del iPhone no se pueden usar. En Ajustes → Cámara → Formatos elige "Más compatible", o compártela como JPG.' };
  if (!formato) return { ok: false, estado: 415, mensaje: 'Ese archivo no es una foto JPG, PNG, WebP o AVIF.' };

  let ancho: number;
  let alto: number;
  try {
    const meta = await sharp(original, { limitInputPixels: PIXELES_MAXIMOS }).metadata();
    if (!meta.width || !meta.height) throw new Error('sin medidas');
    // Las orientaciones 5 a 8 de EXIF van giradas 90°: el ancho real es el alto.
    const girada = (meta.orientation ?? 1) >= 5;
    const anchoReal = girada ? meta.height : meta.width;
    const altoReal = girada ? meta.width : meta.height;
    ancho = Math.min(anchoReal, ANCHO_MAXIMO_SUBIDA);
    alto = Math.max(1, Math.round((altoReal * ancho) / anchoReal));
  } catch {
    return { ok: false, estado: 415, mensaje: 'No pudimos leer esa foto. Puede estar dañada o ser demasiado grande (más de 40 megapíxeles).' };
  }
  if (ancho < 200 || alto < 200) return { ok: false, estado: 400, mensaje: 'La foto es muy chica: necesita al menos 200 × 200 píxeles.' };

  const id = randomUUID().replace(/-/g, '');
  const anchos = anchosDe(ancho);
  try {
    // Sin withMetadata(): sharp no copia EXIF, GPS ni perfiles de la cámara.
    const variantes = await Promise.all(anchos.map((w) =>
      sharp(original, { limitInputPixels: PIXELES_MAXIMOS }).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 80, effort: 4 }).toBuffer()));
    await Promise.all(variantes.map((datos, i) => guardarObjeto(claveObjeto(id, anchos[i]!), datos)));
  } catch (e) {
    console.error('[medios] no se pudo procesar o guardar la foto:', e instanceof Error ? e.message : e);
    return { ok: false, estado: 502, mensaje: 'No se pudo guardar la foto. Inténtalo de nuevo en un momento.' };
  }

  const valor = archivoSubida({ id, ancho, alto });
  const nombre = nombreLimpio(archivo.name);
  const uuid = `${id.slice(0, 8)}-${id.slice(8, 12)}-${id.slice(12, 16)}-${id.slice(16, 20)}-${id.slice(20)}`;
  await bd().insert(medios).values({ id: uuid, archivo: valor, nombre, ancho, alto, bytes: archivo.size, subidoPor: usuarioId });
  return { ok: true, archivo: valor, nombre, ancho, alto, miniatura: `${baseMedios()}/${claveObjeto(id, anchos[0]!)}` };
}

export interface FotoSubida {
  archivo: string;
  nombre: string;
  creado: Date;
}

/** Las fotos subidas más recientes, para elegirlas de nuevo en cualquier campo. */
export async function fotosSubidas(limite = 200): Promise<FotoSubida[]> {
  return bd().select({ archivo: medios.archivo, nombre: medios.nombre, creado: medios.creado }).from(medios).orderBy(desc(medios.creado)).limit(limite);
}
