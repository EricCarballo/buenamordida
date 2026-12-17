// Esquema del contenido editable de la landing. Lo comparten la landing (que lo lee al compilar)
// y el panel (que lo valida al guardar y al publicar). Cada clave de DOCUMENTOS es una página del
// panel; el sitio completo es la unión de todas.
import { z } from 'astro/zod';
import { problemasDeTexto, BLOQUES_ESPECIALES } from './texto';

/** Quita caracteres de control (menos saltos de línea), normaliza Unicode y recorta espacios. */
export function limpiar(s: string): string {
  return s.normalize('NFC').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F​-‏‪-‮⁦-⁩]/g, '').replace(/[ \t]+\n/g, '\n').trim();
}

const texto = (max: number, min = 1) =>
  z.string().transform(limpiar).pipe(z.string().min(min, min ? 'Este campo es obligatorio.' : undefined).max(max, `Máximo ${max} caracteres.`));
const linea = (max: number, min = 1) => texto(max, min).refine((s) => !s.includes('\n'), 'Escríbelo en una sola línea.');
/** Texto con hasta N renglones (se muestran con un salto de línea). */
const renglones = (max: number, n: number) => texto(max).refine((s) => s.split('\n').length <= n, `Máximo ${n} renglones.`);
const textoRico = (max: number, bloques: readonly string[] = []) =>
  texto(max).superRefine((s, ctx) => { for (const p of problemasDeTexto(s, { bloques })) ctx.addIssue({ code: 'custom', message: p }); });
const lineaRica = (max: number) =>
  linea(max).superRefine((s, ctx) => { for (const p of problemasDeTexto(s, { soloLinea: true })) ctx.addIssue({ code: 'custom', message: p }); });
/** Archivo dentro de src/assets, sin extensión (p. ej. "eventos/boda"). El panel revisa que exista. */
const archivo = z.string().regex(/^[a-z0-9-]+(\/[a-z0-9-]+)+$/, 'Elige un archivo de la lista.');
const alt = linea(250).describe('alt');
const lista = <T extends z.ZodTypeAny>(elemento: T, min: number, max: number) =>
  z.array(elemento).min(min, `Agrega al menos ${min}.`).max(max, `Máximo ${max}.`);

export const esquemas = {
  negocio: z.object({
    nombre: linea(60),
    lema: linea(140),
    descripcion: linea(300),
    ciudad: linea(60),
    estado: linea(60),
    telefono: linea(30).refine((s) => /^[0-9 ()+-]{7,30}$/.test(s), 'Solo números, espacios y guiones.'),
    whatsapp: z.string().transform(limpiar).pipe(z.string().regex(/^[0-9]{11,15}$/, 'Con clave de país y sin espacios, p. ej. 526421076638.')),
    instagram: linea(200).refine((s) => /^https:\/\/(www\.)?instagram\.com\/[A-Za-z0-9._]+\/?$/.test(s), 'Debe ser https://www.instagram.com/tu-cuenta'),
    instagramUsuario: linea(60).refine((s) => /^@[A-Za-z0-9._]+$/.test(s), 'Empieza con @, sin espacios.'),
    mensajeWhatsApp: linea(300),
    mensajeEvento: linea(300).refine((s) => s.includes('{evento}'), 'Debe incluir {evento}.'),
    mensajePaquete: linea(300).refine((s) => s.includes('{paquete}'), 'Debe incluir {paquete}.'),
    firma: linea(140),
  }),
  inicio: z.object({
    tituloSeo: linea(70),
    descripcionSeo: linea(170),
  }),
  cabecera: z.object({
    enlaceEventos: linea(20),
    enlaceMenu: linea(20),
    enlacePrecios: linea(20),
    lugar: renglones(80, 2),
    boton: linea(24),
  }),
  portada: z.object({
    titulo1: linea(30),
    titulo2: linea(30),
    paraLectores: linea(160),
    pildoras: z.array(linea(40)).length(3),
    altMascota: alt,
    vasitoIzquierdo: z.object({ foto: archivo, alt }),
    vasitoDerecho: z.object({ foto: archivo, alt }),
  }),
  porque: z.object({
    etiqueta: linea(60),
    frase: linea(240),
    pildoras: z.array(linea(30)).length(2),
  }),
  galeria: z.object({
    pista: linea(40),
    elementos: lista(z.object({ tipo: z.enum(['foto', 'video']), archivo, alt }), 2, 24),
  }),
  eventos: z.object({
    etiqueta: linea(60),
    titulo: renglones(40, 2),
    elementos: lista(z.object({ nombre: linea(40), detalle: linea(60), foto: archivo, alt, paraMensaje: linea(60) }), 1, 12),
    frase: linea(120),
    detalle: renglones(120, 4),
    boton: linea(30),
  }),
  menu: z.object({
    etiqueta: linea(60),
    titulo: renglones(40, 2),
    elementos: lista(z.object({ nombre: linea(40), lleva: linea(200), foto: archivo }), 1, 8),
  }),
  opiniones: z.object({
    etiqueta: linea(60),
    titulo: renglones(40, 2),
    elementos: lista(z.object({ texto: linea(400), nombre: linea(60), evento: linea(60), foto: z.union([archivo, z.literal('')]).default('') }), 0, 30),
  }),
  paquetes: z.object({
    etiqueta: linea(60),
    titulo: renglones(40, 2),
    boton: linea(30),
    elementos: lista(z.object({ nombre: linea(60), precio: linea(30), invitados: linea(60), incluye: linea(200), destacado: z.boolean().default(false) }), 1, 6),
  }),
  preguntas: z.object({
    etiqueta: linea(60),
    titulo: renglones(60, 2),
    elementos: lista(z.object({ pregunta: linea(160), respuesta: texto(800) }), 1, 20),
  }),
  cierre: z.object({
    titulo: linea(80),
    texto: linea(200),
    boton: linea(40),
  }),
  legal: z.object({
    responsable: linea(160),
    domicilio: linea(240),
    correo: linea(120).refine((s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s), 'Escribe un correo válido.'),
    telefono: linea(30),
    jurisdiccion: linea(120),
    fechaActualizacion: linea(30),
    avisoSimplificado: lineaRica(600),
  }),
  privacidad: paginaLegal(),
  terminos: paginaLegal(),
  cookies: paginaLegal().extend({
    cookies: lista(z.object({ nombre: linea(60), tipo: linea(40), proveedor: linea(80), finalidad: linea(300), duracion: linea(120), categoria: linea(40) }), 1, 30),
  }),
  accesibilidad: paginaLegal(),
};

function paginaLegal() {
  return z.object({
    titulo: linea(60),
    descripcion: linea(170),
    introduccion: textoRico(4000, BLOQUES_ESPECIALES).or(z.literal('')).default(''),
    apartados: lista(z.object({
      id: z.string().regex(/^[a-z0-9-]{1,40}$/, 'Solo minúsculas, números y guiones.'),
      titulo: linea(120),
      cuerpo: textoRico(12000, BLOQUES_ESPECIALES),
    }), 1, 30),
  });
}

export type ClaveDocumento = keyof typeof esquemas;
export const CLAVES = Object.keys(esquemas) as ClaveDocumento[];
export type Documento<K extends ClaveDocumento> = z.output<(typeof esquemas)[K]>;
export type Sitio = { [K in ClaveDocumento]: Documento<K> };

export const esquemaSitio = z.object(esquemas);

/** Lo que guarda cada publicación y lee la landing al compilar. */
export interface Publicado {
  sitio: Sitio;
  /** Versión de la política de cookies: si sube, el aviso vuelve a pedir el consentimiento. */
  versionConsentimiento: number;
}

/** Convierte un título en un id para el ancla (#quien-es-responsable). */
export function idDe(titulo: string): string {
  return titulo.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'apartado';
}
