// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// Dirección oficial (buenamordida.com redirige a www). Se puede sobrescribir con la variable SITE_URL.
const SITE_URL = process.env.SITE_URL ?? 'https://www.buenamordida.com';

export default defineConfig({
  site: SITE_URL,
  integrations: [sitemap()],
  vite: { plugins: [tailwindcss()] },
  build: { inlineStylesheets: 'auto' },
  image: { layout: 'constrained', responsiveStyles: true },
  prefetch: false,
});
