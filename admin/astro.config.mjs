// @ts-check
// Panel administrativo: todo se renderiza en el servidor (sesiones, CSRF, cabeceras por petición).
// En Vercel (variable VERCEL=1 durante el build) usa su adaptador; en local, el de Node para poder
// probar el build real con su CSP (la CSP de Astro no se aplica en `astro dev`).
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import node from '@astrojs/node';
// La vista previa del contenido usa los componentes de la landing (carpeta padre), que llevan Tailwind.
// El plugin y sus dependencias vienen del node_modules de la landing.
import tailwindcss from '@tailwindcss/vite';

const enVercel = Boolean(process.env.VERCEL);
// En local, .env también define R2_PUBLIC_URL (si se usa R2): la CSP debe dejar cargar esas fotos.
if (!enVercel) {
  try { process.loadEnvFile('.env'); } catch { /* sin .env */ }
}
const origenMedios = process.env.R2_PUBLIC_URL?.replace(/\/+$/, '') ?? '';

export default defineConfig({
  output: 'server',
  adapter: enVercel ? vercel() : node({ mode: 'standalone' }),
  site: process.env.ADMIN_URL ?? 'https://admin.buenamordida.com',
  trailingSlash: 'never',
  build: { inlineStylesheets: 'never' },
  devToolbar: { enabled: false },
  prefetch: false,
  server: { host: '127.0.0.1' },
  // Igual que la landing, para que la vista previa se vea idéntica.
  image: { layout: 'constrained', responsiveStyles: true },
  vite: {
    // tokens.css, el logo y los componentes de la landing viven en la carpeta padre: una sola fuente de verdad.
    server: { fs: { allow: ['..'] } },
    // El plugin trae sus propios tipos de Vite (los de la landing): mismo Vite en ejecución.
    plugins: [/** @type {any} */ (tailwindcss())],
  },
  security: {
    checkOrigin: true,
    // CSP estricta con hashes generados por Astro: sin 'unsafe-inline' ni 'unsafe-eval'.
    csp: {
      algorithm: 'SHA-384',
      directives: [
        "default-src 'self'",
        `img-src 'self' data:${origenMedios ? ` ${origenMedios}` : ''}`,
        "font-src 'self'",
        "connect-src 'self'",
        'frame-src https://challenges.cloudflare.com',
        "frame-ancestors 'none'",
        "form-action 'self'",
        "base-uri 'none'",
        "object-src 'none'",
        "worker-src 'none'",
        "manifest-src 'self'",
        'upgrade-insecure-requests',
      ],
      scriptDirective: { resources: ["'self'", 'https://challenges.cloudflare.com'] },
      styleDirective: { resources: ["'self'"] },
    },
  },
});
