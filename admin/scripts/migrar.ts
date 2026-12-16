// Aplica las migraciones pendientes:  npm run db:migrar  (usa DATABASE_URL de .env o del entorno).
import 'dotenv/config';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('Falta DATABASE_URL.');
  process.exit(1);
}
const pool = new pg.Pool({ connectionString: url, max: 1 });
try {
  await migrate(drizzle(pool), { migrationsFolder: fileURLToPath(new URL('../migraciones', import.meta.url)) });
  console.log('Migraciones aplicadas.');
} finally {
  await pool.end();
}
