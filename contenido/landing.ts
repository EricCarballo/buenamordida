// Lo que reciben los componentes de la landing en Astro.locals.landing: el contenido y cómo
// armar enlaces. En la compilación normal lo pone src/middleware.ts con la última publicación;
// en el panel, la vista previa lo pone con el borrador.
import type { Sitio } from './esquema';
import type { ContextoTexto } from './texto';

export const URL_SITIO = 'https://www.buenamordida.com';

export interface DatosLanding {
  sitio: Sitio;
  versionConsentimiento: number;
  /** Dirección pública del sitio, sin diagonal final. */
  urlSitio: string;
  /** Convierte una ruta interna ("/", "/aviso-de-privacidad") en la de este entorno. */
  ruta: (ruta: string) => string;
  /** Ruta actual relativa al sitio ("/", "/politica-de-cookies"). */
  rutaActual: string;
  vistaPrevia: boolean;
  idGa: string;
  /** Dirección base de las fotos subidas desde el panel (dominio del bucket de R2), sin "/" final.
   *  Vacía si no está configurada: esas fotos se ven como espacio pendiente. */
  medios: string;
}

/** Reemplaza {nombre} por su valor; lo que no existe se queda igual. */
export function interpolar(s: string, valores: Record<string, string>): string {
  return s.replace(/\{([a-z_]+)\}/g, (todo, n: string) => valores[n] ?? todo);
}

export function enlaceWhatsApp(sitio: Sitio, mensaje?: string): string {
  return `https://wa.me/${sitio.negocio.whatsapp}?text=${encodeURIComponent(mensaje ?? sitio.negocio.mensajeWhatsApp)}`;
}

export function telefonoInternacional(sitio: Sitio): string {
  return `+${sitio.negocio.whatsapp}`;
}

export function nombreCookieSesionGa(idGa: string): string {
  return idGa ? `_ga_${idGa.replace(/^G-/, '')}` : '_ga_<ID>';
}

export function contextoTexto(d: DatosLanding): ContextoTexto {
  const { negocio, legal } = d.sitio;
  return {
    variables: {
      negocio: negocio.nombre,
      responsable: legal.responsable,
      domicilio: legal.domicilio,
      correo: legal.correo,
      telefono: legal.telefono,
      ciudad: negocio.ciudad,
      estado: negocio.estado,
      jurisdiccion: legal.jurisdiccion,
      sitio: d.urlSitio,
      cookie_sesion_ga: nombreCookieSesionGa(d.idGa),
    },
    whatsapp: (m) => enlaceWhatsApp(d.sitio, m),
    ruta: d.ruta,
  };
}

/** Un texto con saltos de línea, partido en renglones (para mostrarlos con <br />). */
export function renglones(s: string): string[] {
  return s.split('\n');
}

/** Marcadores [ASI] sin llenar en el contenido, para avisar en la consola y en el panel. */
export function marcadoresPendientes(sitio: Sitio): string[] {
  return [...new Set(JSON.stringify(sitio).match(/\[[A-Z][A-Z0-9_]+(?=[\]:])/g)?.map((m) => `${m}]`) ?? [])];
}

/** Texto que todavía es un marcador completo, como "[Nombre]". */
export const esPendiente = (texto: string) => /^\s*\[.*\]\s*$/.test(texto);
