// Pone el contenido publicado en Astro.locals.landing para todos los componentes (también al
// generar las páginas estáticas). El panel hace lo mismo con el borrador en su vista previa.
import { defineMiddleware } from 'astro:middleware';
import { cargarPublicado } from '../contenido/cargar';
import { URL_SITIO } from '../contenido/landing';

export const onRequest = defineMiddleware(async (ctx, next) => {
  const { sitio, versionConsentimiento } = await cargarPublicado();
  ctx.locals.landing = {
    sitio,
    versionConsentimiento,
    urlSitio: (ctx.site?.href ?? URL_SITIO).replace(/\/$/, ''),
    ruta: (r) => r,
    rutaActual: ctx.url.pathname,
    vistaPrevia: false,
    idGa: import.meta.env.PUBLIC_GA_ID ?? '',
    medios: (import.meta.env.PUBLIC_MEDIOS_URL ?? '').replace(/\/+$/, ''),
  };
  return next();
});
