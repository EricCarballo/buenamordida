import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/servidor/esquema.ts',
  out: './migraciones',
  dbCredentials: { url: process.env.DATABASE_URL ?? '' },
  strict: true,
});
