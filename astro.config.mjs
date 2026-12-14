// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// Cambia SITE_URL cuando tengan dominio (por ejemplo https://buenamordida.mx).
const SITE_URL = process.env.SITE_URL ?? 'https://buenamordida.vercel.app';

export default defineConfig({
  site: SITE_URL,
  integrations: [sitemap()],
  vite: { plugins: [tailwindcss()] },
  build: { inlineStylesheets: 'auto' },
  image: { layout: 'constrained', responsiveStyles: true },
  prefetch: false,
});
