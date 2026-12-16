// Conexión a Postgres (Neon en producción, Docker en local). Consultas siempre parametrizadas
// a través de Drizzle: nunca se concatena SQL con datos del usuario.
import pg from 'pg';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as esquema from './esquema';
import { entorno } from './entorno';

let instancia: NodePgDatabase<typeof esquema> | null = null;
let pool: pg.Pool | null = null;

export function bd(): NodePgDatabase<typeof esquema> {
  if (instancia) return instancia;
  // Pocas conexiones por instancia: en Vercel cada función tiene la suya y Neon hace el pooling.
  pool = new pg.Pool({ connectionString: entorno().databaseUrl, max: 3, idleTimeoutMillis: 10_000 });
  pool.on('error', (e) => console.error('[bd] error del pool:', e.message));
  instancia = drizzle(pool, { schema: esquema });
  return instancia;
}

export async function cerrarBd(): Promise<void> {
  await pool?.end();
  pool = null;
  instancia = null;
}
