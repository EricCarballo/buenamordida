// @ts-check
// Panel administrativo: todo se renderiza en el servidor (sesiones, CSRF, cabeceras por petición).
// En Vercel (variable VERCEL=1 durante el build) usa su adaptador; en local, el de Node para poder
// probar el build real con su CSP (la CSP de Astro no se aplica en `astro dev`).
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import node from '@astrojs/node';

const enVercel = Boolean(process.env.VERCEL);

export default defineConfig({
  output: 'server',
  adapter: enVercel ? vercel() : node({ mode: 'standalone' }),
  site: process.env.ADMIN_URL ?? 'https://admin.buenamordida.com',
  trailingSlash: 'never',
  build: { inlineStylesheets: 'never' },
  devToolbar: { enabled: false },
  prefetch: false,
  server: { host: '127.0.0.1' },
  vite: {
    // tokens.css y el logo viven en la landing (carpeta padre): una sola fuente de verdad.
    server: { fs: { allow: ['..'] } },
  },
  security: {
    checkOrigin: true,
    // CSP estricta con hashes generados por Astro: sin 'unsafe-inline' ni 'unsafe-eval'.
    csp: {
      algorithm: 'SHA-384',
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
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
