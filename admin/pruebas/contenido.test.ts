// Pruebas del contenido (fase 2): formato seguro, esquema, formularios, roles, CSRF, conflictos,
// vista previa y publicación. Contra el panel construido (npm run build && npm start).
// Ojo: las publicaciones son inmutables; estas pruebas agregan algunas a la base LOCAL y al final
// vuelven a publicar la que estaba en línea, para dejar el contenido como lo encontraron.
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { Cliente, bd, cerrarBd, entrar, prepararCuentas, sql, type Cuenta } from './ayuda';
import { renderizarBloques, renderizarLinea, problemasDeTexto, type ContextoTexto } from '../../contenido/texto';
import { esquemaSitio, esquemas, CLAVES, type Sitio } from '../../contenido/esquema';
import { predeterminado } from '../../contenido/predeterminado';
import { FORMULARIOS, aplicarOperacion, leerFormulario, leerOperacion, type Campo } from '../src/lib/formularios';
import { canonico, restaurar, sembrar, ultimaPublicacion } from '../src/servidor/contenido';

const ctx: ContextoTexto = {
  variables: { negocio: 'Buena <Mordida>', responsable: 'R', domicilio: 'D', correo: 'c@e.com', telefono: '1', ciudad: 'C', estado: 'E', jurisdiccion: 'J', sitio: 'https://x', cookie_sesion_ga: '_ga_X' },
  whatsapp: (m) => `https://wa.me/52?text=${encodeURIComponent(m ?? '')}`,
};

/** Convierte un documento en el envío que mandaría su formulario (la inversa de leerFormulario). */
function aEnvio(campos: Campo[], datos: Record<string, unknown>, f = new FormData(), prefijo = ''): FormData {
  for (const c of campos) {
    const n = prefijo + c.clave;
    const v = datos[c.clave];
    if (c.tipo === 'casilla') { if (v === true) f.set(n, 'si'); }
    else if (c.tipo === 'medio') f.set(n, `${datos[c.claveTipo]}:${v}`);
    else if (c.tipo === 'grupo') aEnvio(c.campos, v as Record<string, unknown>, f, `${n}.`);
    else if (c.tipo === 'textos') (v as string[]).forEach((x, i) => f.set(`${n}.${i}`, x));
    else if (c.tipo === 'lista') {
      const lista = v as Record<string, unknown>[];
      f.set(`${n}.__n`, String(lista.length));
      lista.forEach((el, i) => aEnvio(c.campos, el, f, `${n}.${i}.`));
    } else f.set(n, String(v ?? ''));
  }
  return f;
}

const enviarForm = (c: Cliente, ruta: string, f: FormData) =>
  c.pedir(ruta, { method: 'POST', body: new URLSearchParams([...f].map(([k, v]) => [k, String(v)])), headers: { 'content-type': 'application/x-www-form-urlencoded' } });

const csrfDe = (html: string) => html.match(/name="_csrf" value="([^"]+)"/)![1]!;

describe('formato limitado de los textos', () => {
  test('escapa HTML y no deja pasar etiquetas', () => {
    const html = renderizarLinea('<script>alert(1)</script> <img src=x onerror=alert(1)> **ok**', ctx);
    assert.doesNotMatch(html, /<script|<img/i);
    assert.match(html, /&lt;script&gt;/);
    assert.match(html, /<strong>ok<\/strong>/);
  });
  test('las variables también se escapan', () => {
    assert.match(renderizarLinea('{negocio}', ctx), /Buena &lt;Mordida&gt;/);
  });
  test('rechaza enlaces javascript:, data: y otros esquemas', () => {
    for (const malo of ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'data:text/html,x', 'vbscript:x', '//evil.com', 'http://inseguro.com']) {
      assert.ok(problemasDeTexto(`[x](${malo})`).length > 0, malo);
      assert.doesNotMatch(renderizarBloques(`[x](${malo})`, ctx), /<a /i, malo);
    }
  });
  test('los enlaces externos abren en otra pestaña con noopener y lo avisan', () => {
    const html = renderizarLinea('[IG](https://instagram.com/x)', ctx);
    assert.match(html, /target="_blank" rel="noopener"/);
    assert.match(html, /pestaña nueva/);
  });
  test('#configurar-cookies es un botón, no un enlace', () => {
    assert.match(renderizarLinea('[Configurar](#configurar-cookies)', ctx), /<button type="button" class="enlace-boton" data-abrir-consentimiento>/);
  });
  test('un bloque especial solo vale donde se permite', () => {
    assert.ok(problemasDeTexto('[[tabla-cookies]]').length > 0);
    assert.equal(problemasDeTexto('[[tabla-cookies]]', { bloques: ['tabla-cookies'] }).length, 0);
  });
});

describe('esquema y formularios', () => {
  test('el contenido inicial es válido', () => {
    const r = esquemaSitio.safeParse(predeterminado);
    assert.ok(r.success, r.success ? '' : JSON.stringify(r.error.issues.slice(0, 3)));
  });
  test('cada documento tiene formulario y el formulario cubre todos sus campos (ida y vuelta)', () => {
    for (const clave of CLAVES) {
      const f = FORMULARIOS[clave];
      assert.ok(f, clave);
      const leido = leerFormulario(f.campos, aEnvio(f.campos, predeterminado[clave] as Record<string, unknown>));
      const r = esquemas[clave].safeParse(leido);
      assert.ok(r.success, `${clave}: ${r.success ? '' : JSON.stringify(r.error.issues.slice(0, 2))}`);
      assert.equal(canonico(r.data), canonico(predeterminado[clave]), clave);
    }
  });
  test('quita caracteres de control y bidi, y limita el largo', () => {
    assert.ok(!esquemas.cierre.safeParse({ titulo: 'Hola', texto: 'x'.repeat(201), boton: 'Ir' }).success);
    const ok = esquemas.cierre.parse({ titulo: '  Hola‮\u0007 mundo  ', texto: 'x', boton: 'Ir' });
    assert.equal(ok.titulo, 'Hola mundo');
  });
  test('el WhatsApp debe llevar clave de país y solo dígitos', () => {
    const base = predeterminado.negocio;
    assert.ok(!esquemas.negocio.safeParse({ ...base, whatsapp: '642 107 6638' }).success);
    assert.ok(esquemas.negocio.safeParse({ ...base, whatsapp: '526421076638' }).success);
  });
  test('las operaciones de lista respetan mínimo, máximo y rutas válidas', () => {
    const campos = FORMULARIOS.preguntas.campos;
    const datos = structuredClone(predeterminado.preguntas) as unknown as Record<string, unknown>;
    const n = (datos.elementos as unknown[]).length;
    assert.ok(aplicarOperacion(campos, datos, leerOperacion('agregar:elementos')!));
    assert.equal((datos.elementos as unknown[]).length, n + 1);
    assert.ok(aplicarOperacion(campos, datos, leerOperacion(`subir:elementos.${n}`)!));
    assert.equal(aplicarOperacion(campos, datos, leerOperacion('subir:elementos.0')!), null);
    assert.equal(leerOperacion('quitar:../../etc'), null);
    assert.equal(leerOperacion('borrar:elementos.0'), null);
    const cierre = { titulo: 'a', texto: 'b', boton: 'c' };
    assert.equal(aplicarOperacion(FORMULARIOS.cierre.campos, cierre, leerOperacion('agregar:titulo')!), null);
  });
  test('un envío con muchísimos elementos no crea más que el máximo + 1', () => {
    const f = new FormData();
    f.set('elementos.__n', '100000');
    const leido = leerFormulario(FORMULARIOS.menu.campos, f);
    assert.ok((leido.elementos as unknown[]).length <= 9);
  });
});

describe('panel de contenido', () => {
  let owner: Cuenta;
  let editor: Cuenta;
  let enLinea: number;

  before(async () => {
    ({ owner, editor } = await prepararCuentas());
    await sembrar({ usuarioId: null, nombre: 'Sistema' });
    enLinea = (await ultimaPublicacion())!.id;
    await bd().execute(sql`delete from contenido_borradores`);
  });
  after(async () => {
    // Deja en línea lo que estaba al empezar.
    if ((await ultimaPublicacion())!.id !== enLinea) await restaurar(enLinea, { usuarioId: null, nombre: 'Pruebas' });
    await bd().execute(sql`delete from contenido_borradores`);
    await cerrarBd();
  });

  test('sin sesión no se ve el contenido, la vista previa ni publicar', async () => {
    const c = new Cliente();
    for (const ruta of ['/contenido', '/contenido/negocio', '/vista-previa', '/vista-previa/aviso-de-privacidad', '/publicar']) {
      const r = await c.pedir(ruta);
      assert.equal(r.status, 303, ruta);
      assert.equal(r.headers.get('location'), '/login', ruta);
    }
  });

  test('un documento o página que no existe da 404', async () => {
    const c = await entrar(editor);
    assert.equal((await c.pedir('/contenido/no-existe')).status, 404);
    assert.equal((await c.pedir('/vista-previa/no-existe')).status, 404);
  });

  test('el editor guarda borradores pero no puede publicar', async () => {
    const c = await entrar(editor);
    assert.equal((await c.pedir('/contenido')).status, 200);
    const csrf = csrfDe(await c.html('/contenido/cierre'));
    const f = aEnvio(FORMULARIOS.cierre.campos, { ...predeterminado.cierre, titulo: 'Título de prueba del editor' });
    f.set('_csrf', csrf); f.set('_revision', '0'); f.set('accion', 'guardar');
    const r = await enviarForm(c, '/contenido/cierre', f);
    assert.equal(r.status, 303);
    assert.equal(r.headers.get('location'), '/contenido/cierre?ok=guardado');

    assert.equal((await c.pedir('/publicar')).status, 403);
    const antes = (await ultimaPublicacion())!.id;
    const p = await c.enviar('/publicar', { _csrf: csrf, accion: 'publicar' });
    assert.equal(p.status, 403);
    assert.equal((await ultimaPublicacion())!.id, antes, 'el editor no debe crear publicaciones');
  });

  test('guardar sin token CSRF se rechaza y no cambia nada', async () => {
    const c = await entrar(editor);
    const f = aEnvio(FORMULARIOS.cierre.campos, { ...predeterminado.cierre, titulo: 'Sin token' });
    f.set('_revision', '1');
    const r = await enviarForm(c, '/contenido/cierre', f);
    assert.equal(r.status, 403);
    const [fila] = (await bd().execute(sql`select datos->>'titulo' as t from contenido_borradores where clave = 'cierre'`)).rows as [{ t: string }];
    assert.equal(fila.t, 'Título de prueba del editor');
  });

  test('guardar con una revisión vieja avisa del conflicto (409) y no pisa el cambio', async () => {
    const c = await entrar(owner);
    const f = aEnvio(FORMULARIOS.cierre.campos, { ...predeterminado.cierre, titulo: 'Versión vieja' });
    f.set('_csrf', await c.csrf('/contenido/cierre')); f.set('_revision', '0');
    const r = await enviarForm(c, '/contenido/cierre', f);
    assert.equal(r.status, 409);
    assert.match(await r.text(), /Alguien más guardó/);
    const [fila] = (await bd().execute(sql`select datos->>'titulo' as t from contenido_borradores where clave = 'cierre'`)).rows as [{ t: string }];
    assert.equal(fila.t, 'Título de prueba del editor');
  });

  test('un campo inválido no se guarda y se marca con su error', async () => {
    const c = await entrar(owner);
    const f = aEnvio(FORMULARIOS.negocio.campos, { ...predeterminado.negocio, whatsapp: 'abc' });
    f.set('_csrf', await c.csrf('/contenido/negocio')); f.set('_revision', '0');
    const r = await enviarForm(c, '/contenido/negocio', f);
    assert.equal(r.status, 400);
    const html = await r.text();
    assert.match(html, /id="c-whatsapp"[^>]*aria-invalid="true"/);
    assert.match(html, /id="c-whatsapp-error"/);
    assert.equal((await bd().execute(sql`select 1 from contenido_borradores where clave = 'negocio'`)).rows.length, 0);
  });

  test('agregar un elemento cambia el formulario sin guardar', async () => {
    const c = await entrar(owner);
    const f = aEnvio(FORMULARIOS.menu.campos, predeterminado.menu as unknown as Record<string, unknown>);
    f.set('_csrf', await c.csrf('/contenido/menu')); f.set('_revision', '0'); f.set('_op', 'agregar:elementos');
    const r = await enviarForm(c, '/contenido/menu', f);
    assert.equal(r.status, 200);
    const html = await r.text();
    assert.match(html, new RegExp(`name="elementos.__n" value="${predeterminado.menu.elementos.length + 1}"`));
    assert.match(html, /data-sin-guardar/);
    assert.match(html, /Cambios sin guardar/);
    assert.equal((await bd().execute(sql`select 1 from contenido_borradores where clave = 'menu'`)).rows.length, 0);
  });

  test('la vista previa muestra el borrador escapado, sin indexar y sin Google Analytics', async () => {
    const c = await entrar(owner);
    const csrf = csrfDe(await c.html('/contenido/privacidad'));
    const datos = structuredClone(predeterminado.privacidad);
    // Un enlace javascript: no se puede guardar…
    datos.apartados[0]!.cuerpo = 'Texto con [mal](javascript:alert(1)).';
    let f = aEnvio(FORMULARIOS.privacidad.campos, datos as unknown as Record<string, unknown>);
    f.set('_csrf', csrf); f.set('_revision', '0');
    assert.equal((await enviarForm(c, '/contenido/privacidad', f)).status, 400);
    // …y el HTML se guarda como texto.
    datos.apartados[0]!.cuerpo = 'Texto de vista previa con <script>alert(1)</script>.';
    f = aEnvio(FORMULARIOS.privacidad.campos, datos as unknown as Record<string, unknown>);
    f.set('_csrf', csrf); f.set('_revision', '0');
    assert.equal((await enviarForm(c, '/contenido/privacidad', f)).status, 303);

    const previa = await c.pedir('/vista-previa/aviso-de-privacidad');
    assert.equal(previa.status, 200);
    const p = await previa.text();
    assert.match(p, /Texto de vista previa con &lt;script&gt;alert\(1\)&lt;\/script&gt;\./);
    assert.doesNotMatch(p, /<script>alert/);
    assert.match(p, /<meta name="robots" content="noindex, nofollow"/);
    assert.match(p, /Vista previa del borrador/);
    assert.doesNotMatch(p, /googletagmanager/);
    assert.match(p, /href="\/vista-previa\/politica-de-cookies"/);
    const inicio = await c.pedir('/vista-previa');
    assert.equal(inicio.status, 200);
    assert.match(await inicio.text(), /Título de prueba del editor/);
  });

  test('la vista previa lleva CSP estricta', async () => {
    const c = await entrar(owner);
    const r = await c.pedir('/vista-previa');
    const csp = r.headers.get('content-security-policy') ?? '';
    assert.match(csp, /default-src 'self'/);
    assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval/);
  });

  test('publicar crea una publicación inmutable con el borrador y limpia los borradores', async () => {
    const c = await entrar(owner);
    const antes = (await ultimaPublicacion())!;
    const r = await c.enviar('/publicar', { _csrf: await c.csrf('/publicar'), accion: 'publicar', nota: 'Prueba automática' });
    assert.equal(r.status, 303);
    assert.match(r.headers.get('location') ?? '', /^\/publicar\?ok=publicado/);
    const nueva = (await ultimaPublicacion())!;
    assert.ok(nueva.id > antes.id);
    assert.equal((nueva.datos as Sitio).cierre.titulo, 'Título de prueba del editor');
    assert.equal(nueva.nota, 'Prueba automática');
    assert.equal(nueva.versionConsentimiento, antes.versionConsentimiento, 'sin cambios en cookies, misma versión');
    assert.equal((await bd().execute(sql`select 1 from contenido_borradores`)).rows.length, 0);
    const inmutable = (e: unknown) => /inmutables/.test(String((e as { cause?: Error }).cause?.message ?? e));
    await assert.rejects(bd().execute(sql`update publicaciones set nota = 'x' where id = ${nueva.id}`), inmutable);
    await assert.rejects(bd().execute(sql`delete from publicaciones where id = ${nueva.id}`), inmutable);
    const [{ accion }] = (await bd().execute(sql`select accion from bitacora order by id desc limit 1`)).rows as [{ accion: string }];
    assert.equal(accion, 'contenido_publicado');
  });

  test('si cambia la política de cookies, sube la versión del consentimiento', async () => {
    const c = await entrar(owner);
    const antes = (await ultimaPublicacion())!;
    const datos = structuredClone((antes.datos as Sitio).cookies);
    datos.cookies[0]!.duracion = '6 meses';
    const f = aEnvio(FORMULARIOS.cookies.campos, datos as unknown as Record<string, unknown>);
    f.set('_csrf', await c.csrf('/contenido/cookies')); f.set('_revision', '0');
    assert.equal((await enviarForm(c, '/contenido/cookies', f)).status, 303);
    assert.match(await c.html('/publicar'), /vuelve a pedir el consentimiento/);
    await c.enviar('/publicar', { _csrf: await c.csrf('/publicar'), accion: 'publicar' });
    const nueva = (await ultimaPublicacion())!;
    assert.equal(nueva.versionConsentimiento, antes.versionConsentimiento + 1);
    assert.match(await c.html('/vista-previa'), new RegExp(`data-version-consentimiento="${nueva.versionConsentimiento}"`));
  });

  test('volver a publicar una versión anterior crea otra publicación igual a esa', async () => {
    const c = await entrar(owner);
    const r = await c.enviar('/publicar', { _csrf: await c.csrf('/publicar'), accion: 'restaurar', publicacion: String(enLinea) });
    assert.equal(r.status, 303);
    const nueva = (await ultimaPublicacion())!;
    assert.equal(nueva.restauradaDe, enLinea);
    const [original] = (await bd().execute(sql`select datos from publicaciones where id = ${enLinea}`)).rows as [{ datos: unknown }];
    assert.equal(canonico(nueva.datos), canonico(original.datos));
    const malo = await c.enviar('/publicar', { _csrf: await c.csrf('/publicar'), accion: 'restaurar', publicacion: '999999999' });
    assert.equal(malo.status, 400);
  });
});
