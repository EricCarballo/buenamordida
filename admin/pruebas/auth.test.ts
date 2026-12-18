// Pruebas de autenticación y autorización contra el panel construido (npm run build && npm start).
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { cambiarContrasena } from '../src/servidor/usuarios';
const inmutable = (e: unknown) => /inmutable/.test(String((e as { cause?: Error }).cause?.message ?? e));
import { Cliente, bd, cerrarBd, codigoTotp, entrar, olvidarPasoTotp, pasoContrasena, prepararCuentas, sql, type Cuenta } from './ayuda';

let owner: Cuenta;
let editor: Cuenta;
let fuera: Cuenta;

before(async () => {
  ({ owner, editor, fuera } = await prepararCuentas());
});
after(async () => {
  await cerrarBd();
});

describe('direcciones viejas con /admin', () => {
  test('llevan a la misma página sin "/admin" (conservando los parámetros)', async () => {
    const c = new Cliente();
    const casos: [string, string][] = [['/admin', '/'], ['/admin/login', '/login'], ['/admin/contenido/menu?x=1', '/contenido/menu?x=1']];
    for (const [vieja, nueva] of casos) {
      const r = await c.pedir(vieja);
      assert.equal(r.status, 301, `GET ${vieja}`);
      assert.equal(r.headers.get('location'), nueva, `GET ${vieja}`);
    }
  });
  test('sin sesión, la raíz pide entrar', async () => {
    const r = await new Cliente().pedir('/');
    assert.equal(r.status, 303);
    assert.equal(r.headers.get('location'), '/login');
  });
});

describe('no existe registro', () => {
  const rutas = ['/registro', '/register', '/signup', '/crear-cuenta', '/api/registro', '/api/auth/register', '/api/admin/usuarios'];
  test('ninguna ruta de registro existe, ni siquiera con sesión de owner', async () => {
    const c = await entrar(owner);
    for (const ruta of rutas) {
      const r = await c.pedir(ruta);
      assert.equal(r.status, 404, `GET ${ruta}`);
    }
  });
  test('sin sesión, un POST a esas rutas nunca crea nada', async () => {
    const c = new Cliente();
    for (const ruta of rutas) {
      const r = await c.enviar(ruta, { usuario: 'prueba-x', contrasena: 'Una-contrasena-larga-123' });
      assert.ok([401, 403, 404].includes(r.status), `POST ${ruta} → ${r.status}`);
    }
    const [{ n }] = (await bd().execute(sql`select count(*)::int as n from usuarios where nombre = 'prueba-x'`)).rows as [{ n: number }];
    assert.equal(n, 0);
  });
  test('el login no ofrece registrarse', async () => {
    const html = await new Cliente().html('/login');
    assert.doesNotMatch(html, /regist|sign ?up|crear cuenta/i);
  });
});

describe('inicio de sesión', () => {
  test('el mensaje y el tiempo son iguales exista o no la cuenta', async () => {
    const c = new Cliente();
    const t1 = performance.now();
    const existe = await pasoContrasena(c, owner.nombre, 'contrasena-equivocada-123');
    const d1 = performance.now() - t1;
    const t2 = performance.now();
    const noExiste = await pasoContrasena(c, 'prueba-nadie-12345', 'contrasena-equivocada-123');
    const d2 = performance.now() - t2;
    assert.equal(existe.status, 401);
    assert.equal(noExiste.status, 401);
    const error = (h: string) => h.match(/role="alert"[^>]*>\s*<div>([^<]+)</)?.[1];
    assert.equal(error(await existe.text()), 'Usuario o contraseña incorrectos.');
    assert.equal(error(await noExiste.text()), 'Usuario o contraseña incorrectos.');
    assert.ok(Math.abs(d1 - d2) < 250, `diferencia de ${Math.round(Math.abs(d1 - d2))} ms`);
  });

  test('una cuenta que no está en ADMIN_USUARIOS no entra aunque la contraseña sea correcta', async () => {
    const r = await pasoContrasena(new Cliente(), fuera.nombre, fuera.contrasena);
    assert.equal(r.status, 401);
  });

  test('el rate limit bloquea tras 5 fallos, incluso con la contraseña correcta', async () => {
    await bd().execute(sql`delete from intentos_login`);
    const c = new Cliente();
    for (let i = 0; i < 5; i++) assert.equal((await pasoContrasena(c, editor.nombre, `mala-${i}-contrasena`)).status, 401);
    const r = await pasoContrasena(c, editor.nombre, editor.contrasena);
    assert.equal(r.status, 429);
    assert.match(await r.text(), /Demasiados intentos/);
    // También para un usuario que no existe (no se revela cuál existe).
    for (let i = 0; i < 5; i++) await pasoContrasena(c, 'prueba-fantasma', `mala-${i}-contrasena`);
    assert.equal((await pasoContrasena(c, 'prueba-fantasma', 'otra-mala-123456')).status, 429);
    await bd().execute(sql`delete from intentos_login`);
  });
});

describe('segundo factor obligatorio', () => {
  test('con la contraseña correcta aún no hay acceso al panel', async () => {
    const c = new Cliente();
    const r = await pasoContrasena(c, owner.nombre, owner.contrasena);
    assert.equal(r.status, 303);
    assert.equal(r.headers.get('location'), '/login/verificar');
    for (const ruta of ['/', '/cuenta', '/configuracion', '/styleguide']) {
      const p = await c.pedir(ruta);
      assert.equal(p.status, 303, ruta);
      assert.equal(p.headers.get('location'), '/login', ruta);
    }
  });

  test('un código incorrecto no da acceso y a los 5 se reinicia el login', async () => {
    await olvidarPasoTotp(owner.nombre);
    const c = new Cliente();
    await pasoContrasena(c, owner.nombre, owner.contrasena);
    for (let i = 0; i < 4; i++) {
      const csrf = await c.csrf('/login/verificar');
      assert.equal((await c.enviar('/login/verificar', { _csrf: csrf, metodo: 'totp', codigo: '000000' })).status, 401);
    }
    const csrf = await c.csrf('/login/verificar');
    const r = await c.enviar('/login/verificar', { _csrf: csrf, metodo: 'totp', codigo: '000000' });
    assert.equal(r.headers.get('location'), '/login?vencida=1');
    assert.equal((await c.pedir('/login/verificar')).headers.get('location'), '/login?vencida=1');
    await bd().execute(sql`delete from intentos_login`);
  });

  test('el mismo código TOTP no sirve dos veces', async () => {
    await olvidarPasoTotp(owner.nombre);
    const codigo = codigoTotp(owner);
    const c1 = new Cliente();
    await pasoContrasena(c1, owner.nombre, owner.contrasena);
    let csrf = await c1.csrf('/login/verificar');
    assert.equal((await c1.enviar('/login/verificar', { _csrf: csrf, metodo: 'totp', codigo })).status, 303);
    const c2 = new Cliente();
    await pasoContrasena(c2, owner.nombre, owner.contrasena);
    csrf = await c2.csrf('/login/verificar');
    assert.equal((await c2.enviar('/login/verificar', { _csrf: csrf, metodo: 'totp', codigo })).status, 401);
  });

  test('un código de recuperación sirve una sola vez', async () => {
    const codigo = editor.codigos[0]!;
    const usar = async () => {
      const c = new Cliente();
      await pasoContrasena(c, editor.nombre, editor.contrasena);
      const csrf = await c.csrf('/login/verificar');
      return c.enviar('/login/verificar', { _csrf: csrf, metodo: 'recuperacion', codigo: codigo.toLowerCase() });
    };
    assert.equal((await usar()).status, 303);
    assert.equal((await usar()).status, 401);
    await bd().execute(sql`delete from intentos_login`);
  });

  test('el identificador de sesión cambia al completar el login', async () => {
    await olvidarPasoTotp(owner.nombre);
    const c = new Cliente();
    await pasoContrasena(c, owner.nombre, owner.contrasena);
    const pendiente = c.cookies.get('__Host-bm_sesion');
    const csrf = await c.csrf('/login/verificar');
    await c.enviar('/login/verificar', { _csrf: csrf, metodo: 'totp', codigo: codigoTotp(owner) });
    const activa = c.cookies.get('__Host-bm_sesion');
    assert.ok(pendiente && activa && pendiente !== activa);
    const viejo = new Cliente();
    viejo.cookies.set('__Host-bm_sesion', pendiente!);
    assert.equal((await viejo.pedir('/')).status, 303);
  });
});

describe('sesiones', () => {
  test('la cookie es __Host-, HttpOnly, Secure y SameSite=Strict', async () => {
    const c = new Cliente();
    const r = await pasoContrasena(c, owner.nombre, owner.contrasena);
    const cookie = r.headers.getSetCookie().find((x) => x.startsWith('__Host-bm_sesion='))!;
    assert.match(cookie, /HttpOnly/i);
    assert.match(cookie, /Secure/i);
    assert.match(cookie, /SameSite=Strict/i);
    assert.match(cookie, /Path=\//i);
    assert.doesNotMatch(cookie, /Domain=/i);
  });

  test('expira tras 30 min de inactividad', async () => {
    const c = await entrar(owner);
    assert.equal((await c.pedir('/')).status, 200);
    await bd().execute(sql`update sesiones set ultima_actividad = now() - interval '31 minutes' where usuario_id = (select id from usuarios where nombre = ${owner.nombre})`);
    const r = await c.pedir('/');
    assert.equal(r.status, 303);
    assert.equal(r.headers.get('location'), '/login');
  });

  test('expira a las 12 h aunque haya actividad', async () => {
    const c = await entrar(owner);
    await bd().execute(sql`update sesiones set expira_en = now() - interval '1 second' where usuario_id = (select id from usuarios where nombre = ${owner.nombre})`);
    assert.equal((await c.pedir('/')).status, 303);
  });

  test('cerrar sesión la invalida en el servidor', async () => {
    const c = await entrar(owner);
    const token = c.cookies.get('__Host-bm_sesion')!;
    const csrf = await c.csrf('/');
    assert.equal((await c.enviar('/salir', { _csrf: csrf })).status, 303);
    const robada = new Cliente();
    robada.cookies.set('__Host-bm_sesion', token);
    assert.equal((await robada.pedir('/')).status, 303);
  });

  test('un editor no puede cerrar la sesión de otra cuenta (IDOR)', async () => {
    const dueno = await entrar(owner);
    const [{ id_publico }] = (await bd().execute(sql`select id_publico from sesiones where usuario_id = (select id from usuarios where nombre = ${owner.nombre}) order by creada desc limit 1`)).rows as [{ id_publico: string }];
    const ed = await entrar(editor);
    const csrf = await ed.csrf('/cuenta');
    await ed.enviar('/cuenta', { _csrf: csrf, accion: 'revocar', sesion: id_publico });
    assert.equal((await dueno.pedir('/')).status, 200);
  });
});

describe('roles', () => {
  test('un editor no entra a rutas de owner (403) y el owner sí', async () => {
    const ed = await entrar(editor);
    assert.equal((await ed.pedir('/configuracion')).status, 403);
    assert.doesNotMatch(await ed.html('/'), /href="\/configuracion"/);
    const ow = await entrar(owner);
    const config = await ow.pedir('/configuracion');
    assert.equal(config.status, 200);
    // Con token muestra el dominio; sin él, explica qué falta en lugar de fallar.
    assert.match(await config.text(), /Pagos a Cloudflare|Falta conectar Cloudflare/);
  });

  test('la bitácora ya no se muestra: sus direcciones llevan a Configuración', async () => {
    const ow = await entrar(owner);
    for (const ruta of ['/bitacora', '/bitacora.csv']) {
      const r = await ow.pedir(ruta);
      assert.equal(r.status, 301, ruta);
      assert.equal(r.headers.get('location'), '/configuracion', ruta);
    }
    assert.doesNotMatch(await ow.html('/'), /href="\/bitacora/);
  });
});

describe('CSRF', () => {
  test('una mutación sin token, o con uno falso, se rechaza', async () => {
    const c = await entrar(owner);
    assert.equal((await c.enviar('/salir', {})).status, 403);
    assert.equal((await c.enviar('/salir', { _csrf: 'falso' })).status, 403);
    assert.equal((await c.enviar('/cuenta', { accion: 'revocar-todas' })).status, 403);
    assert.equal((await c.pedir('/')).status, 200, 'la sesión sigue viva');
  });
  test('el login sin la cookie de doble envío se rechaza', async () => {
    const c = new Cliente();
    const r = await c.enviar('/login', { _csrf: 'x'.repeat(43), usuario: owner.nombre, contrasena: owner.contrasena });
    assert.equal(r.status, 403);
  });
  test('una petición desde otro origen se rechaza', async () => {
    const c = await entrar(owner);
    const csrf = await c.csrf('/');
    const r = await c.enviar('/salir', { _csrf: csrf }, { origin: 'https://sitio-malicioso.example' });
    assert.equal(r.status, 403);
  });
});

describe('cabeceras y datos', () => {
  test('CSP estricta y cabeceras de seguridad', async () => {
    const r = await new Cliente().pedir('/login');
    const csp = r.headers.get('content-security-policy') ?? '';
    assert.match(csp, /frame-ancestors 'none'/);
    assert.match(csp, /object-src 'none'/);
    assert.match(csp, /base-uri 'none'/);
    assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval/);
    assert.match(r.headers.get('strict-transport-security') ?? '', /max-age=\d{8}/);
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(r.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    assert.match(r.headers.get('x-robots-tag') ?? '', /noindex/);
    assert.match(r.headers.get('permissions-policy') ?? '', /camera=\(\)/);
    const robots = await (await new Cliente().pedir('/robots.txt')).text();
    assert.match(robots, /Disallow: \//);
  });

  test('la bitácora no se puede modificar ni borrar', async () => {
    await assert.rejects(bd().execute(sql`update bitacora set accion = 'x' where id = (select max(id) from bitacora)`), inmutable);
    await assert.rejects(bd().execute(sql`delete from bitacora`), inmutable);
    await assert.rejects(bd().execute(sql`truncate bitacora`), inmutable);
  });

  test('la base nunca guarda contraseñas, tokens ni códigos en claro', async () => {
    const c = await entrar(owner);
    const token = c.cookies.get('__Host-bm_sesion')!;
    const volcado = JSON.stringify((await bd().execute(sql`select row_to_json(t) from (select * from usuarios) t union all select row_to_json(s) from sesiones s union all select row_to_json(b) from bitacora b union all select row_to_json(k) from codigos_recuperacion k`)).rows);
    assert.ok(!volcado.includes(owner.contrasena), 'contraseña');
    assert.ok(!volcado.includes(token), 'token de sesión');
    assert.ok(!volcado.includes(owner.secreto), 'secreto TOTP');
    assert.ok(!owner.codigos.some((k) => volcado.includes(k)), 'códigos de recuperación');
  });
});

describe('contraseña temporal', () => {
  test('al entrar con una temporal solo se puede elegir la nueva; después el panel queda libre', async () => {
    const [u] = (await bd().execute(sql`select id from usuarios where nombre = ${editor.nombre}`)).rows as { id: string }[];
    await cambiarContrasena(u!.id, 'temporal123', true);
    const c = await entrar({ ...editor, contrasena: 'temporal123' });

    for (const ruta of ['/', '/contenido', '/cuenta', '/contenido/menu']) {
      const r = await c.pedir(ruta);
      assert.equal(r.status, 303, `GET ${ruta}`);
      assert.equal(r.headers.get('location'), '/cuenta/contrasena', `GET ${ruta}`);
    }
    assert.match(await c.html('/cuenta/contrasena'), /Elige tu/);

    const csrf = await c.csrf('/cuenta/contrasena');
    const nueva = `Nueva-${randomBytes(12).toString('base64url')}`;
    assert.equal((await c.enviar('/cuenta/contrasena', { _csrf: csrf, nueva, repetida: `${nueva}x` })).status, 400, 'no coinciden');
    assert.equal((await c.enviar('/cuenta/contrasena', { _csrf: csrf, nueva: 'temporal123', repetida: 'temporal123' })).status, 400, 'igual a la temporal');
    assert.equal((await c.enviar('/cuenta/contrasena', { _csrf: csrf, nueva: 'corta', repetida: 'corta' })).status, 400, 'débil');

    const ok = await c.enviar('/cuenta/contrasena', { _csrf: csrf, nueva, repetida: nueva });
    assert.equal(ok.status, 303);
    assert.equal(ok.headers.get('location'), '/?ok=contrasena_nueva');
    const [fila] = (await bd().execute(sql`select debe_cambiar_contrasena from usuarios where nombre = ${editor.nombre}`)).rows as { debe_cambiar_contrasena: boolean }[];
    assert.equal(fila!.debe_cambiar_contrasena, false);
    assert.equal((await c.pedir('/')).status, 200);
    const despues = await c.pedir('/cuenta/contrasena');
    assert.equal(despues.status, 303);
    assert.equal(despues.headers.get('location'), '/cuenta');
    editor.contrasena = nueva;
  });

  test('sin la marca, /cuenta/contrasena no deja cambiar la contraseña sin la actual', async () => {
    const c = await entrar(owner);
    const r = await c.pedir('/cuenta/contrasena');
    assert.equal(r.status, 303);
    assert.equal(r.headers.get('location'), '/cuenta');
  });
});
