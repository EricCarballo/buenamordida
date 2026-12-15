// Validación visual de la web con Playwright, en todos los tamaños.
//
//   npm run dev                      # en otra terminal
//   npm run validar                  # revisa http://localhost:4321
//   npm run validar -- --url http://localhost:4321 --solo 390,1440
//
// En cada tamaño (con movimiento y con "reducir movimiento") revisa:
//   - errores en la consola o del JavaScript
//   - scroll horizontal y elementos que se salen de la pantalla
//   - botones y enlaces de menos de 44 px (fuera de texto corrido)
//   - imágenes que no cargan
// y toma una captura de cada sección en validacion/<tamaño>/ para revisarlas a ojo.
// Termina con código 1 si encontró algún problema.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const opcion = (nombre, porDefecto) => {
  const i = args.indexOf(nombre);
  return i > -1 && args[i + 1] ? args[i + 1] : porDefecto;
};

const URL_BASE = opcion('--url', 'http://localhost:4321/');
const SALIDA = path.resolve(opcion('--salida', 'validacion'));
const TAMANOS = [
  { nombre: '320', ancho: 320, alto: 640, celular: true },
  { nombre: '390', ancho: 390, alto: 844, celular: true },
  { nombre: '768', ancho: 768, alto: 1024, celular: true },
  { nombre: '1024', ancho: 1024, alto: 768, celular: false },
  { nombre: '1280', ancho: 1280, alto: 800, celular: false },
  { nombre: '1440', ancho: 1440, alto: 900, celular: false },
  { nombre: '1920', ancho: 1920, alto: 1080, celular: false },
];
const solo = opcion('--solo', '');
const tamanos = solo ? TAMANOS.filter((t) => solo.split(',').includes(t.nombre)) : TAMANOS;

// Secciones a fotografiar, en el orden de la página.
const SECCIONES = [
  ['portada', '[data-portada]'],
  ['cinta', '[data-cinta]'],
  ['porque', '[data-porque]'],
  ['galeria', '[data-galeria]'],
  ['eventos', '#eventos'],
  ['menu', '#menu'],
  ['opiniones', '.opiniones'],
  ['precios', '#precios'],
  ['preguntas', '.preguntas'],
  ['footer', '[data-cierre]'],
];

const CHROME = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find((ruta) => ruta && fs.existsSync(ruta));

if (!CHROME) {
  console.error('No encontré Chrome. Define CHROME_PATH con la ruta de chrome.');
  process.exit(1);
}

// Revisión que corre dentro de la página.
function revisarPagina() {
  const ancho = document.documentElement.clientWidth;
  const resultado = { scrollHorizontal: document.documentElement.scrollWidth - ancho, desbordes: [], botonesChicos: [], imagenesRotas: [] };

  const describir = (el) => {
    const clase = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
    const texto = (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    return `${el.tagName.toLowerCase()}${clase}${texto ? ` "${texto}"` : ''}`;
  };
  // No cuenta como desborde lo recortado a propósito (overflow hidden/clip) ni lo que está
  // dentro de una fila que se desliza de lado (overflow auto/scroll).
  const recortado = (el) => {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const o = getComputedStyle(p).overflowX;
      if (['hidden', 'clip', 'auto', 'scroll'].includes(o)) return true;
    }
    return false;
  };
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0;
  };

  // Texto que se sale de la pantalla aunque un contenedor lo recorte: se ve cortado.
  const tieneTextoPropio = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  // Filas pensadas para pasar de la orilla: las que se deslizan con el dedo (overflow auto/scroll)
  // y las pistas más anchas que la pantalla que se mueven con el scroll (como la galería).
  const enFilaDeslizable = (el) => {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      if (['auto', 'scroll'].includes(getComputedStyle(p).overflowX)) return true;
      if (p.getBoundingClientRect().width > ancho + 1) return true;
    }
    return false;
  };

  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('[aria-hidden="true"], .sr-only, svg') || !visible(el)) continue;
    const r = el.getBoundingClientRect();
    const fuera = r.right > ancho + 1 || r.left < -1;
    if (!fuera) continue;
    if (!recortado(el)) resultado.desbordes.push(`${describir(el)} (${Math.round(r.left)}→${Math.round(r.right)} de ${ancho})`);
    else if (tieneTextoPropio(el) && !enFilaDeslizable(el)) resultado.desbordes.push(`texto cortado: ${describir(el)} (${Math.round(r.left)}→${Math.round(r.right)} de ${ancho})`);
  }

  for (const el of document.querySelectorAll('a[href], button, summary')) {
    if (!visible(el) || el.closest('.sr-only') || el.matches('.salto')) continue;
    // Enlaces y botones dentro de un párrafo o renglón de lista con más texto son texto corrido:
    // no se les exige 44 px (excepción "en línea" de WCAG 2.5.8).
    const corrido = el.closest('p, li');
    if (el.tagName !== 'SUMMARY' && corrido && corrido.textContent.trim() !== el.textContent.trim()) continue;
    // Tamaño de diseño (sin transformaciones): una animación de entrada en curso no lo achica.
    const ancho = el.offsetWidth || el.getBoundingClientRect().width;
    const alto = el.offsetHeight || el.getBoundingClientRect().height;
    if (alto < 44 || ancho < 44) resultado.botonesChicos.push(`${describir(el)} (${Math.round(ancho)}×${Math.round(alto)})`);
  }

  for (const img of document.querySelectorAll('img')) {
    if (img.complete && img.naturalWidth === 0) resultado.imagenesRotas.push(img.currentSrc || img.src);
  }

  // Quita repetidos: un mismo hijo que se sale arrastra a sus hijos.
  resultado.desbordes = [...new Set(resultado.desbordes)].slice(0, 15);
  return resultado;
}

const navegador = await chromium.launch({ executablePath: CHROME });
const resumen = [];
let hayProblemas = false;
fs.rmSync(SALIDA, { recursive: true, force: true });

for (const tamano of tamanos) {
  for (const reducido of [false, true]) {
    const etiqueta = `${tamano.nombre}${reducido ? '-sin-movimiento' : ''}`;
    const carpeta = path.join(SALIDA, etiqueta);
    fs.mkdirSync(carpeta, { recursive: true });

    const contexto = await navegador.newContext({
      viewport: { width: tamano.ancho, height: tamano.alto },
      deviceScaleFactor: 1,
      isMobile: tamano.celular,
      hasTouch: tamano.celular,
      reducedMotion: reducido ? 'reduce' : 'no-preference',
    });
    const pagina = await contexto.newPage();
    const errores = [];
    pagina.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
    pagina.on('pageerror', (e) => errores.push(e.message));

    await pagina.goto(URL_BASE, { waitUntil: 'load' });
    // Espera a que termine la pantalla de carga (o 8 s como máximo).
    await pagina.waitForFunction(() => !document.documentElement.classList.contains('cargando'), null, { timeout: 8000 }).catch(() => errores.push('La pantalla de carga no terminó en 8 s'));
    await pagina.waitForTimeout(1200);

    let n = 0;
    for (const [nombre, selector] of SECCIONES) {
      const existe = await pagina.$(selector);
      if (!existe) continue;
      await pagina.evaluate((sel) => {
        const el = document.querySelector(sel);
        window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 1);
      }, selector);
      await pagina.waitForTimeout(900);
      n += 1;
      await pagina.screenshot({ path: path.join(carpeta, `${String(n).padStart(2, '0')}-${nombre}.png`) });
    }

    // Revisa la página completa después de recorrerla (todo ya cargado y animado).
    const revision = await pagina.evaluate(revisarPagina);
    const fila = { tamaño: etiqueta, errores, ...revision };
    resumen.push(fila);

    const problemas = errores.length + revision.desbordes.length + revision.botonesChicos.length + revision.imagenesRotas.length + (revision.scrollHorizontal > 1 ? 1 : 0);
    if (problemas) hayProblemas = true;
    console.log(`${problemas ? '✗' : '✓'} ${etiqueta.padEnd(20)} ${problemas ? `${problemas} problema(s)` : 'sin problemas'}`);
    if (revision.scrollHorizontal > 1) console.log(`    scroll horizontal de ${revision.scrollHorizontal}px`);
    for (const e of errores) console.log(`    error: ${e}`);
    for (const d of revision.desbordes) console.log(`    se sale: ${d}`);
    for (const b of revision.botonesChicos) console.log(`    botón chico: ${b}`);
    for (const i of revision.imagenesRotas) console.log(`    imagen rota: ${i}`);

    await contexto.close();
  }
}

await navegador.close();
fs.writeFileSync(path.join(SALIDA, 'resumen.json'), JSON.stringify(resumen, null, 2));
console.log(`\nCapturas en ${SALIDA}`);
process.exit(hayProblemas ? 1 : 0);
