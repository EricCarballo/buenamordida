// Carga el contenido publicado para compilar la landing (solo en el servidor, nunca en el navegador).
//  - Con CONTENIDO_DATABASE_URL: lee la última publicación de la base (usuario de solo lectura).
//    Si la base falla o el contenido no es válido, la compilación FALLA: Vercel deja publicada
//    la versión anterior en vez de publicar algo a medias.
//  - Sin la variable, fuera de Vercel (astro dev local): usa el contenido inicial y lo avisa.
import pg from 'pg';
import { esquemaSitio, type Publicado } from './esquema';
import { predeterminado } from './predeterminado';

let cache: Promise<Publicado> | null = null;

export function cargarPublicado(): Promise<Publicado> {
  cache ??= leer();
  return cache;
}

async function leer(): Promise<Publicado> {
  const url = process.env.CONTENIDO_DATABASE_URL;
  if (!url) {
    if (process.env.VERCEL) throw new Error('Falta CONTENIDO_DATABASE_URL: la landing no puede compilar sin el contenido publicado.');
    console.warn('[contenido] Sin CONTENIDO_DATABASE_URL: se usa el contenido inicial (contenido/predeterminado.ts).');
    return { sitio: predeterminado, versionConsentimiento: 1 };
  }
  const cliente = new pg.Client({ connectionString: url, connectionTimeoutMillis: 15_000, statement_timeout: 15_000 });
  await cliente.connect();
  try {
    const r = await cliente.query<{ id: number; datos: unknown; version_consentimiento: number }>(
      'select id, datos, version_consentimiento from publicaciones order by id desc limit 1',
    );
    const fila = r.rows[0];
    if (!fila) throw new Error('No hay ninguna publicación en la base de datos.');
    const v = esquemaSitio.safeParse(fila.datos);
    if (!v.success) throw new Error(`La publicación ${fila.id} no es válida: ${v.error.issues.slice(0, 5).map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`);
    console.info(`[contenido] Publicación ${fila.id} cargada.`);
    return { sitio: v.data, versionConsentimiento: fila.version_consentimiento };
  } finally {
    await cliente.end();
  }
}
