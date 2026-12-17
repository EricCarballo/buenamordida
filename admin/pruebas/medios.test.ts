// Subida de fotos: límite de 5 MB, tipos permitidos, metadatos (GPS) eliminados, orientación,
// CSRF, sesión y uso de la foto en el contenido y la vista previa. Corre contra el servidor local
// sin R2 (las fotos quedan en admin/.medios).
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { Cliente, bd, cerrarBd, entrar, prepararCuentas, sql, type Cuenta } from './ayuda';

const csrfDe = (html: string) => html.match(/name="_csrf" value="([^"]+)"/)![1]!;

async function subir(c: Cliente, cuerpo: Blob, nombre: string, csrf: string | null): Promise<Response> {
  const f = new FormData();
  f.append('archivo', cuerpo, nombre);
  return c.pedir('/medios/subir', { method: 'POST', body: f, headers: csrf ? { 'x-csrf-token': csrf } : {} });
}

/** JPEG de 2400 × 1600 guardado "acostado" (orientación EXIF 6) y con coordenadas GPS falsas. */
async function fotoConGps(): Promise<Blob> {
  const b = await sharp({ create: { width: 2400, height: 1600, channels: 3, background: '#FFC23D' } })
    .jpeg({ quality: 80 })
    .withMetadata({ orientation: 6 })
    .withExifMerge({ IFD0: { Make: 'Prueba' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '27/1 4/1 0/1', GPSLongitudeRef: 'W', GPSLongitude: '109/1 26/1 0/1' } })
    .toBuffer();
  return new Blob([new Uint8Array(b)], { type: 'image/jpeg' });
}

describe('fotos subidas', () => {
  let editor: Cuenta;
  let c: Cliente;
  let csrf: string;
  const creadas: string[] = [];

  before(async () => {
    ({ editor } = await prepararCuentas());
    c = await entrar(editor);
    csrf = csrfDe(await c.html('/contenido/eventos'));
  });

  after(async () => {
    for (const a of creadas) await bd().execute(sql`delete from medios where archivo = ${a}`);
    await bd().execute(sql`delete from contenido_borradores where clave = 'eventos'`);
    await cerrarBd();
  });

  test('sin token CSRF no se puede subir', async () => {
    const r = await subir(c, await fotoConGps(), 'a.jpg', null);
    assert.equal(r.status, 403);
  });

  test('sin sesión no se puede subir', async () => {
    const anonimo = new Cliente();
    const r = await subir(anonimo, await fotoConGps(), 'a.jpg', 'x');
    assert.notEqual(r.status, 201);
  });

  test('más de 5 MB se rechaza con 413', async () => {
    const grande = new Uint8Array(5 * 1024 * 1024 + 200_000);
    grande.set([0xff, 0xd8, 0xff]);
    const r = await subir(c, new Blob([grande], { type: 'image/jpeg' }), 'enorme.jpg', csrf);
    assert.equal(r.status, 413);
    assert.match((await r.json()).mensaje, /máximo es 5 MB/);
  });

  test('un archivo que no es foto, o una foto HEIC, se rechaza con 415', async () => {
    const texto = await subir(c, new Blob(['<script>alert(1)</script>'], { type: 'image/jpeg' }), 'falso.jpg', csrf);
    assert.equal(texto.status, 415);
    const heic = new Uint8Array(64);
    heic.set([0, 0, 0, 24, ...new TextEncoder().encode('ftypheic')]);
    const r = await subir(c, new Blob([heic], { type: 'image/heic' }), 'IMG_1.HEIC', csrf);
    assert.equal(r.status, 415);
    assert.match((await r.json()).mensaje, /HEIC/);
  });

  test('una foto válida se gira, pierde el GPS y queda en tres tamaños WebP', async () => {
    const r = await subir(c, await fotoConGps(), 'Boda de Ana.jpg', csrf);
    assert.equal(r.status, 201);
    const cuerpo = await r.json();
    creadas.push(cuerpo.archivo);
    // 2400 × 1600 con orientación 6 es en realidad vertical: 1600 de ancho (máximo) × 2400 de alto.
    assert.match(cuerpo.archivo, /^subidas\/[0-9a-f]{32}-1600x2400$/);
    assert.equal(cuerpo.nombre, 'Boda de Ana');
    const id = cuerpo.archivo.slice(8, 40);
    for (const w of [480, 960, 1600]) {
      const f = await c.pedir(`/medios/subidas/${id}-${w}.webp`);
      assert.equal(f.status, 200);
      assert.equal(f.headers.get('content-type'), 'image/webp');
      const meta = await sharp(Buffer.from(await f.arrayBuffer())).metadata();
      assert.equal(meta.format, 'webp');
      assert.equal(meta.width, w);
      assert.equal(meta.exif, undefined, 'no debe quedar EXIF (ni GPS)');
    }
    const [fila] = (await bd().execute(sql`select ancho, alto from medios where archivo = ${cuerpo.archivo}`)).rows as [{ ancho: number; alto: number }];
    assert.deepEqual(fila, { ancho: 1600, alto: 2400 });
  });

  test('las fotos locales piden sesión y no aceptan rutas raras', async () => {
    const id = creadas[0]!.slice(8, 40);
    const sinSesion = await new Cliente().pedir(`/medios/subidas/${id}-480.webp`);
    assert.equal(sinSesion.status, 303);
    assert.match(sinSesion.headers.get('location') ?? '', /\/login/);
    assert.equal((await c.pedir('/medios/subidas/..%2F..%2F.env')).status, 404);
    assert.equal((await c.pedir(`/medios/subidas/${id}-480.png`)).status, 404);
  });

  test('sin JS, la foto llega con el formulario del editor y queda en el borrador', async () => {
    const html = await c.html('/contenido/eventos');
    const f = new FormData();
    for (const m of html.matchAll(/<(input|textarea|select)\b[^>]*\bname="([^"]+)"[^>]*>/g)) {
      const etiqueta = m[0];
      const nombre = m[2]!;
      if (nombre.startsWith('_subir:') || /type="file"/.test(etiqueta)) continue;
      if (m[1] === 'input') f.set(nombre, etiqueta.match(/value="([^"]*)"/)?.[1]?.replace(/&quot;/g, '"').replace(/&amp;/g, '&') ?? '');
    }
    for (const m of html.matchAll(/<textarea\b[^>]*name="([^"]+)"[^>]*>([\s\S]*?)<\/textarea>/g)) f.set(m[1]!, m[2]!.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
    for (const m of html.matchAll(/<select\b[^>]*name="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)) f.set(m[1]!, m[2]!.match(/<option value="([^"]*)" selected/)?.[1] ?? '');
    f.set('accion', 'guardar');
    f.append('_subir:foto:elementos.0.foto', await fotoConGps(), 'bodas.jpg');
    const r = await c.pedir('/contenido/eventos', { method: 'POST', body: f });
    assert.equal(r.status, 303, await r.text());
    const [fila] = (await bd().execute(sql`select datos->'elementos'->0->>'foto' as foto from contenido_borradores where clave = 'eventos'`)).rows as [{ foto: string }];
    assert.match(fila.foto, /^subidas\/[0-9a-f]{32}-1600x2400$/);
    creadas.push(fila.foto);
    // La vista previa la pinta con srcset desde la ruta local de fotos.
    const vista = await c.html('/vista-previa');
    const id = fila.foto.slice(8, 40);
    assert.match(vista, new RegExp(`srcset="/medios/subidas/${id}-480\\.webp 480w, /medios/subidas/${id}-960\\.webp 960w, /medios/subidas/${id}-1600\\.webp 1600w"`));
    assert.match(vista, /width="1600" height="2400"/);
  });
});
