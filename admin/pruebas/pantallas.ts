// Recorrido visual del panel en un navegador real (Chrome) a varios tamaños:
// capturas, axe-core, scroll horizontal, objetivos táctiles, errores de consola y violaciones de CSP.
//   npx tsx pruebas/pantallas.ts <ruta-a-axe.min.js> [carpeta-capturas]
import { readFileSync, mkdirSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { chromium, type Page } from 'playwright-core';
import { URL_BASE, bd, cerrarBd, codigoTotp, olvidarPasoTotp, prepararCuentas, sql, type Cuenta } from './ayuda';

const axe = readFileSync(process.argv[2] ?? '', 'utf8');
const salida = process.argv[3] ?? 'pruebas/capturas';
mkdirSync(salida, { recursive: true });
const TAMANOS = [320, 390, 768, 1024, 1440];
const ALTO: Record<number, number> = { 320: 640, 390: 844, 768: 1024, 1024: 768, 1440: 900 };
const problemas: string[] = [];

async function revisar(p: Page, nombre: string, ancho: number) {
  await p.waitForLoadState('networkidle').catch(() => {});
  await p.waitForTimeout(300);
  // Las entradas animadas (y la transición entre páginas) deben terminar antes de medir contraste o capturar.
  // Se excluyen las infinitas (pulsos) y la barra de tiempo de los avisos, que dura varios segundos a propósito.
  await p.evaluate(() => Promise.all(document.getAnimations()
    .filter((a) => {
      const t = a.effect?.getComputedTiming();
      const objetivo = (a.effect as KeyframeEffect | null)?.target as Element | null;
      return t && t.iterations !== Infinity && !objetivo?.closest?.('.toast-zona');
    })
    .map((a) => a.finished.catch(() => {}))));
  await p.screenshot({ path: `${salida}/${nombre}-${ancho}.png`, fullPage: true });
  const r = await p.evaluate(async (codigo) => {
    if (!(window as any).axe) (0, eval)(codigo);
    const res = await (window as any).axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } });
    const desborde = document.documentElement.scrollWidth - window.innerWidth;
    const chicos = [...document.querySelectorAll('a, button, input, select, [role="button"]')]
      .filter((e) => { const b = e.getBoundingClientRect(); const s = getComputedStyle(e); return b.width > 0 && s.visibility !== 'hidden' && !(e as HTMLInputElement).hidden && (b.width < 24 || b.height < 24) && !e.closest('p, li, td, .texto-sm') && (e as HTMLInputElement).type !== 'hidden' && (e as HTMLInputElement).type !== 'radio'; })
      .map((e) => `${e.tagName.toLowerCase()} "${(e.textContent ?? '').trim().slice(0, 30)}"`);
    return { violaciones: res.violations.map((v: any) => `${v.id} (${v.impact}): ${v.nodes.slice(0, 2).map((n: any) => n.target.join(' ')).join(' | ')}`), desborde, chicos };
  }, axe);
  for (const v of r.violaciones) problemas.push(`${nombre} ${ancho}: axe ${v}`);
  if (r.desborde > 0) problemas.push(`${nombre} ${ancho}: scroll horizontal de ${r.desborde}px`);
  for (const c of r.chicos) problemas.push(`${nombre} ${ancho}: objetivo menor a 24px: ${c}`);
}

async function entrarEnNavegador(p: Page, c: Cuenta, ancho: number, capturar: boolean) {
  await olvidarPasoTotp(c.nombre);
  await p.goto(`${URL_BASE}/login`);
  if (capturar) await revisar(p, 'login', ancho);
  await p.fill('#usuario', c.nombre);
  await p.fill('#contrasena', c.contrasena);
  await p.waitForFunction(() => (document.querySelector('input[name="cf-turnstile-response"]') as HTMLInputElement | null)?.value, null, { timeout: 30_000 });
  await Promise.all([p.waitForURL('**/login/verificar'), p.click('button[type="submit"]')]);
  if (capturar) await revisar(p, 'verificar', ancho);
  await p.fill('#codigo', codigoTotp(c));
  await Promise.all([p.waitForURL(/\/\?ok=bienvenida/), p.click('form[data-un-envio] button[type="submit"]')]);
}

const { owner, editor } = await prepararCuentas();
const navegador = await chromium.launch({ channel: 'chrome' });
try {
  for (const ancho of TAMANOS) {
    const ctx = await navegador.newContext({ viewport: { width: ancho, height: ALTO[ancho]! }, locale: 'es-MX' });
    const p = await ctx.newPage();
    // Los 401/404 de la propia página (login fallido, ruta inexistente) son esperados; los de recursos no.
    p.on('console', (m) => { if (m.type() === 'error' && !/challenges\.cloudflare\.com|turnstile|Private Access Token|Failed to load resource/i.test(m.text())) problemas.push(`consola ${ancho}: ${m.text().slice(0, 200)}`); });
    p.on('response', (r) => { if (r.status() >= 400 && r.request().resourceType() !== 'document' && !r.url().includes('challenges.cloudflare.com')) problemas.push(`recurso ${ancho}: ${r.status()} ${r.url()}`); });
    p.on('pageerror', (e) => problemas.push(`error JS ${ancho}: ${e.message}`));

    // Error de login con mensaje genérico.
    await p.goto(`${URL_BASE}/login`);
    await p.fill('#usuario', 'prueba-nadie');
    await p.fill('#contrasena', 'una-contrasena-equivocada');
    await p.waitForFunction(() => (document.querySelector('input[name="cf-turnstile-response"]') as HTMLInputElement | null)?.value, null, { timeout: 30_000 });
    await p.click('button[type="submit"]');
    await p.waitForLoadState('load');
    if ((await p.evaluate(() => document.activeElement?.getAttribute('role'))) !== 'alert') problemas.push(`login-error ${ancho}: el error no recibió el foco`);
    await revisar(p, 'login-error', ancho);

    await entrarEnNavegador(p, owner, ancho, true);
    await revisar(p, 'inicio', ancho);
    // Navegación inmediata: al tocar una pestaña, en ese momento cambian la pestaña activa y el título y aparece el
    // esqueleto del destino. La prueba cancela la salida para examinarlo (con una navegación pendiente no se puede).
    await p.evaluate(() => addEventListener('beforeunload', ((window as any).__quedarse = (e: Event) => e.preventDefault())));
    p.once('dialog', (d) => void d.dismiss());
    await p.click('a.pestana[href="/contenido"]');
    await p.waitForTimeout(450);
    const esq = await p.evaluate(() => ({
      hay: Boolean(document.querySelector('#principal[aria-busy="true"] .esq')),
      titulo: document.querySelector('.franja__titulo')?.textContent,
      activa: document.querySelector('a.pestana[aria-current="page"]')?.getAttribute('href'),
      desborde: document.documentElement.scrollWidth - innerWidth,
    }));
    if (!esq.hay || esq.titulo !== 'Contenido' || esq.activa !== '/contenido' || esq.desborde > 0) problemas.push(`esqueleto ${ancho}: ${JSON.stringify(esq)}`);
    await p.screenshot({ path: `${salida}/esqueleto-${ancho}.png` });
    await p.evaluate(() => removeEventListener('beforeunload', (window as any).__quedarse));
    await p.goto(`${URL_BASE}/`);
    // Perfil y salir viven juntos en el menú de la cuenta.
    await p.click('button.avatar');
    await p.waitForSelector('#menu-cuenta:popover-open');
    await revisar(p, 'menu-cuenta', ancho);
    if (!(await p.isVisible('#menu-cuenta .menu__opcion--salir'))) problemas.push(`menu ${ancho}: no se ve Salir`);
    await p.keyboard.press('Escape');
    // Guardar sin hacer scroll: el dock está a la vista al abrir una sección larga.
    await p.goto(`${URL_BASE}/contenido/menu`);
    const dock = await p.evaluate(async () => { await Promise.all(document.querySelector('[data-dock]')?.getAnimations().filter((x) => x.effect?.getComputedTiming().iterations !== Infinity).map((x) => x.finished) ?? []); const b = document.querySelector('[data-dock] .dock__boton--principal')?.getBoundingClientRect(); return b ? b.bottom <= innerHeight && b.top >= 0 : false; });
    if (!dock) problemas.push(`dock ${ancho}: Guardar no está a la vista`);
    for (const [nombre, ruta] of [['cuenta', '/cuenta'], ['configuracion', '/configuracion'], ['styleguide', '/styleguide'], ['no-existe', '/no-existe'],
      ['contenido', '/contenido'], ['contenido-negocio', '/contenido/negocio'], ['contenido-portada', '/contenido/portada'],
      ['contenido-eventos', '/contenido/eventos'], ['contenido-privacidad', '/contenido/privacidad'], ['contenido-cookies', '/contenido/cookies'],
      ['publicar', '/publicar'], ['vista-previa', '/vista-previa'], ['vista-previa-cookies', '/vista-previa/politica-de-cookies']] as const) {
      await p.goto(`${URL_BASE}${ruta}`);
      await revisar(p, nombre, ancho);
    }
    // Listas: agregar un elemento (con JS el formulario se reemplaza sin recargar) y que el foco llegue al nuevo.
    await p.goto(`${URL_BASE}/contenido/preguntas`);
    const antes = Number(await p.inputValue('input[name="elementos.__n"]'));
    await p.click('button[value="agregar:elementos"]');
    await p.waitForFunction((n) => Number((document.querySelector('input[name="elementos.__n"]') as HTMLInputElement | null)?.value) === n + 1, antes, { timeout: 10_000 })
      .catch(() => problemas.push(`lista ${ancho}: agregar no cambió el formulario`));
    await p.waitForTimeout(400);
    if (!(await p.$eval('[data-toast-zona]', (z) => /nuevo al final/.test(z.textContent ?? '')))) problemas.push(`lista ${ancho}: no avisó que agregó`);
    const enfocado = await p.evaluate(() => document.activeElement?.closest('details')?.id ?? document.activeElement?.tagName);
    if (!String(enfocado).startsWith('c-elementos-')) problemas.push(`lista ${ancho}: el foco quedó en ${enfocado}`);
    await revisar(p, 'contenido-agregar', ancho);
    // Enter en un campo guarda (no sube ni quita elementos).
    await p.goto(`${URL_BASE}/contenido/cierre`);
    // Sin cambios "Guardar" está apagado (no se puede guardar dos veces lo mismo).
    if (!(await p.isDisabled('[data-dock] .dock__boton--principal'))) problemas.push(`dock ${ancho}: Guardar activo sin cambios`);
    await p.focus('#c-titulo');
    await p.keyboard.type('x');
    await p.keyboard.press('Backspace');
    if (await p.isDisabled('[data-dock] .dock__boton--principal')) problemas.push(`dock ${ancho}: Guardar no se activó al editar`);
    await Promise.all([p.waitForURL('**/contenido/cierre?ok=guardado'), p.keyboard.press('Enter')]).catch(() => problemas.push(`enter ${ancho}: Enter no guardó (${p.url()})`));
    // Flujo de 2FA: paso 1 (código actual) → paso 2 (QR).
    await olvidarPasoTotp(owner.nombre);
    await p.goto(`${URL_BASE}/cuenta/2fa`);
    await revisar(p, '2fa-paso1', ancho);
    await p.fill('#codigo', codigoTotp(owner));
    await p.click('form[data-un-envio] button[type="submit"]');
    await p.waitForSelector('img.qr');
    await revisar(p, '2fa-paso2', ancho);
    // Toast con medalla.
    await p.goto(`${URL_BASE}/styleguide?ok=prueba`);
    await p.waitForSelector('.toast');
    await p.screenshot({ path: `${salida}/toast-${ancho}.png` });
    if (!(await p.$eval('[data-toast-zona]', (z) => z.textContent?.includes('Guardado')))) problemas.push(`toast ${ancho}: no se anunció`);
    // Diálogo: abre, atrapa el foco y Esc lo cierra devolviendo el foco.
    await p.click('[data-abrir="sg-dialogo"]');
    await p.keyboard.press('Escape');
    if (!(await p.evaluate(() => document.activeElement?.getAttribute('data-abrir') === 'sg-dialogo'))) problemas.push(`dialogo ${ancho}: el foco no volvió`);
    await ctx.close();

    // Editor: ve 403 en la bitácora.
    const ctx2 = await navegador.newContext({ viewport: { width: ancho, height: ALTO[ancho]! }, locale: 'es-MX' });
    const p2 = await ctx2.newPage();
    p2.on('pageerror', (e) => problemas.push(`error JS editor ${ancho}: ${e.message}`));
    await entrarEnNavegador(p2, editor, ancho, false);
    const r = await p2.goto(`${URL_BASE}/configuracion`);
    if (r?.status() !== 403) problemas.push(`prohibido ${ancho}: estado ${r?.status()}`);
    await revisar(p2, 'prohibido', ancho);
    // Contraseña temporal: cualquier ruta lleva a elegir una nueva; al guardarla entra al inicio.
    await bd().execute(sql`update usuarios set debe_cambiar_contrasena = true where nombre = ${editor.nombre}`);
    await p2.goto(`${URL_BASE}/contenido`);
    if (new URL(p2.url()).pathname !== '/cuenta/contrasena') problemas.push(`temporal ${ancho}: no pidió la contraseña nueva (${p2.url()})`);
    await revisar(p2, 'contrasena-temporal', ancho);
    await p2.fill('#nueva', 'una-distinta-de-verdad-1');
    await p2.fill('#repetida', 'otra-cosa-que-no-coincide');
    await p2.click('form[data-un-envio] button[type="submit"]');
    await p2.waitForLoadState('load');
    await revisar(p2, 'contrasena-temporal-error', ancho);
    const nueva = randomBytes(18).toString('base64url');
    await p2.fill('#nueva', nueva);
    await p2.fill('#repetida', nueva);
    await Promise.all([p2.waitForURL(/\/\?ok=contrasena_nueva/), p2.click('form[data-un-envio] button[type="submit"]')])
      .catch(() => problemas.push(`temporal ${ancho}: guardar no llevó al inicio (${p2.url()})`));
    editor.contrasena = nueva;
    await p2.waitForSelector('.toast');
    await p2.screenshot({ path: `${salida}/contrasena-guardada-${ancho}.png` });
    await ctx2.close();
    console.log(`✓ ${ancho}px revisado`);
  }

  // Teclado: lo primero que recibe el foco es "Saltar al contenido" y se ve.
  const ctx = await navegador.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  await p.goto(`${URL_BASE}/login`);
  await p.keyboard.press('Tab');
  const primero = await p.evaluate(() => ({ texto: document.activeElement?.textContent?.trim(), top: document.activeElement?.getBoundingClientRect().top ?? -1 }));
  if (primero.texto !== 'Saltar al contenido' || primero.top < 0) problemas.push(`teclado: el primer foco es "${primero.texto}"`);
  // Reducción de movimiento.
  await ctx.close();
} finally {
  await navegador.close();
  await cerrarBd();
}

if (problemas.length) {
  console.log(`\n${problemas.length} problemas:`);
  for (const x of [...new Set(problemas)]) console.log(` - ${x}`);
  process.exitCode = 1;
} else console.log('\nTODO BIEN');
