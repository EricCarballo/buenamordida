// Crea la primera publicación del contenido, si todavía no hay ninguna. Sin ella, la landing no
// puede compilar en Vercel (lee la última publicación).
//
//   npm run contenido:sembrar
//   npm run contenido:sembrar -- --legal ./legal.local.json
//
// --legal es un JSON con los datos legales reales ({ "responsable": "…", "domicilio": "…", … }) que
// se mezclan con el contenido inicial. Así los datos personales van solo a la base de datos y nunca
// al repositorio. Guárdalo fuera de git (los archivos *.local.json están ignorados).
import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { cerrarBd } from '../src/servidor/bd';
import { sembrar } from '../src/servidor/contenido';
import { registrar } from '../src/servidor/bitacora';
import { predeterminado } from '../../contenido/predeterminado';

process.env.TURNSTILE_SITE_KEY ||= 'sin-uso-en-cli';
process.env.TURNSTILE_SECRET_KEY ||= 'sin-uso-en-cli';

const { values } = parseArgs({ options: { legal: { type: 'string' } } });

try {
  const sitio = structuredClone(predeterminado);
  if (values.legal) {
    const extra = JSON.parse(readFileSync(values.legal, 'utf8')) as Record<string, unknown>;
    const permitidas = new Set(Object.keys(sitio.legal));
    for (const k of Object.keys(extra)) if (!permitidas.has(k)) throw new Error(`Campo desconocido en ${values.legal}: ${k}`);
    sitio.legal = { ...sitio.legal, ...extra } as typeof sitio.legal;
  }
  const r = await sembrar({ usuarioId: null, nombre: 'Sistema' }, sitio);
  if (r.creada) {
    await registrar({ accion: 'contenido_publicado', nombre: 'Sistema', detalle: { publicacion: r.id, inicial: true } });
    console.log(`Publicación inicial #${r.id} creada.`);
  } else {
    console.log(`Ya hay publicaciones (la última es la #${r.id}); no se cambió nada.`);
  }
} catch (e) {
  console.error((e as Error).message);
  process.exitCode = 1;
} finally {
  await cerrarBd();
}
