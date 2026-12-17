// Formato de texto limitado para el contenido editable (páginas legales, aviso simplificado).
// Nunca acepta HTML: todo se escapa y solo se generan las etiquetas de esta lista.
//
//   Párrafos ............ separados por una línea en blanco (un salto simple es un espacio)
//   ### Subtítulo ....... <h3>
//   - elemento .......... lista con viñetas (las líneas siguientes sin "- " continúan el elemento)
//   1. elemento ......... lista numerada
//   > texto ............. nota destacada
//   **negritas** ........ <strong>
//   `código` ............ <code>
//   [texto](destino) .... enlace: https://…, mailto:…, tel:…, /ruta, #ancla,
//                         whatsapp (o whatsapp:mensaje) y #configurar-cookies (abre el panel de cookies)
//   {variable} .......... dato del negocio (ver VARIABLES)
//   [[tabla-cookies]] ... bloque especial (solo donde la página lo ofrece)

export const VARIABLES = {
  negocio: 'Nombre comercial',
  responsable: 'Responsable de los datos',
  domicilio: 'Domicilio',
  correo: 'Correo de contacto legal',
  telefono: 'Teléfono',
  ciudad: 'Ciudad',
  estado: 'Estado',
  jurisdiccion: 'Ciudad de los tribunales',
  sitio: 'Dirección del sitio',
  cookie_sesion_ga: 'Nombre de la cookie de sesión de Google Analytics',
} as const;
export type Variable = keyof typeof VARIABLES;

export const BLOQUES_ESPECIALES = ['tabla-cookies'] as const;
export type BloqueEspecial = (typeof BLOQUES_ESPECIALES)[number];

export interface ContextoTexto {
  variables: Partial<Record<Variable, string>>;
  /** Enlace de WhatsApp con un mensaje (vacío = mensaje general). */
  whatsapp: (mensaje?: string) => string;
  /** Convierte una ruta interna ("/politica-de-cookies") en la de este entorno (vista previa). */
  ruta?: (ruta: string) => string;
  /** HTML ya armado para los bloques especiales que ofrece la página. */
  bloques?: Partial<Record<BloqueEspecial, string>>;
}

const NUEVA_PESTANA = '<span class="sr-only"> (se abre en una pestaña nueva)</span>';

export function escapar(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

type Destino =
  | { tipo: 'externo'; href: string }
  | { tipo: 'interno'; href: string }
  | { tipo: 'directo'; href: string }
  | { tipo: 'whatsapp'; mensaje: string }
  | { tipo: 'cookies' };

/** Interpreta el destino de un enlace; null si no está permitido. */
export function destinoDe(crudo: string): Destino | null {
  const d = crudo.trim();
  if (d === '#configurar-cookies') return { tipo: 'cookies' };
  if (d === 'whatsapp') return { tipo: 'whatsapp', mensaje: '' };
  if (d.startsWith('whatsapp:')) return { tipo: 'whatsapp', mensaje: d.slice('whatsapp:'.length).trim() };
  if (/^#[a-z0-9-]+$/i.test(d)) return { tipo: 'interno', href: d };
  if (/^\/(?!\/)[a-z0-9\-/#?=&._]*$/i.test(d)) return { tipo: 'interno', href: d };
  if (/^mailto:[^\s<>"'@]+@[^\s<>"'@]+\.[^\s<>"'@]+$/i.test(d)) return { tipo: 'directo', href: d };
  if (/^tel:\+?[0-9 ()-]{6,20}$/.test(d)) return { tipo: 'directo', href: d };
  if (/^https:\/\/[^\s<>"']+$/i.test(d)) {
    try {
      const u = new URL(d);
      if (u.protocol === 'https:' && !u.username && !u.password) return { tipo: 'externo', href: u.href };
    } catch { /* inválida */ }
  }
  return null;
}

// ——— Inline ———

type Pieza =
  | { t: 'texto'; v: string }
  | { t: 'negrita'; hijos: Pieza[] }
  | { t: 'codigo'; v: string }
  | { t: 'enlace'; hijos: Pieza[]; destino: string }
  | { t: 'variable'; nombre: string };

function piezas(s: string, dentroDeEnlace = false): Pieza[] {
  const out: Pieza[] = [];
  let texto = '';
  const vaciar = () => { if (texto) { out.push({ t: 'texto', v: texto }); texto = ''; } };
  let i = 0;
  while (i < s.length) {
    const resto = s.slice(i);
    let m: RegExpMatchArray | null;
    if ((m = resto.match(/^\*\*([^*]+?)\*\*/))) {
      vaciar(); out.push({ t: 'negrita', hijos: piezas(m[1]!, dentroDeEnlace) }); i += m[0].length; continue;
    }
    if ((m = resto.match(/^`([^`]+)`/))) {
      vaciar(); out.push({ t: 'codigo', v: m[1]! }); i += m[0].length; continue;
    }
    if (!dentroDeEnlace && (m = resto.match(/^\[([^\]]+)\]\(([^)\s]+(?: [^)]*)?)\)/))) {
      vaciar(); out.push({ t: 'enlace', hijos: piezas(m[1]!, true), destino: m[2]! }); i += m[0].length; continue;
    }
    if ((m = resto.match(/^\{([a-z_]+)\}/))) {
      vaciar(); out.push({ t: 'variable', nombre: m[1]! }); i += m[0].length; continue;
    }
    texto += s[i]; i++;
  }
  vaciar();
  return out;
}

function variable(nombre: string, ctx: ContextoTexto): string {
  const v = ctx.variables[nombre as Variable];
  return v === undefined ? `{${nombre}}` : v;
}

function htmlPiezas(ps: Pieza[], ctx: ContextoTexto): string {
  return ps.map((p) => {
    switch (p.t) {
      case 'texto': return escapar(p.v);
      case 'negrita': return `<strong>${htmlPiezas(p.hijos, ctx)}</strong>`;
      case 'codigo': return `<code>${escapar(p.v.replace(/\{([a-z_]+)\}/g, (_, n: string) => variable(n, ctx)))}</code>`;
      case 'variable': return escapar(variable(p.nombre, ctx));
      case 'enlace': {
        const dentro = htmlPiezas(p.hijos, ctx);
        const d = destinoDe(p.destino);
        if (!d) return dentro;
        if (d.tipo === 'cookies') return `<button type="button" class="enlace-boton" data-abrir-consentimiento>${dentro}</button>`;
        if (d.tipo === 'whatsapp') return `<a href="${escapar(ctx.whatsapp(d.mensaje || undefined))}" target="_blank" rel="noopener">${dentro}${NUEVA_PESTANA}</a>`;
        if (d.tipo === 'externo') return `<a href="${escapar(d.href)}" target="_blank" rel="noopener">${dentro}${NUEVA_PESTANA}</a>`;
        const href = d.tipo === 'interno' && d.href.startsWith('/') && ctx.ruta ? ctx.ruta(d.href) : d.href;
        return `<a href="${escapar(href)}">${dentro}</a>`;
      }
    }
  }).join('');
}

/** Una sola línea de texto con formato (sin bloques). */
export function renderizarLinea(fuente: string, ctx: ContextoTexto): string {
  return htmlPiezas(piezas(normalizar(fuente).replace(/\n+/g, ' ')), ctx);
}

// ——— Bloques ———

type Bloque =
  | { t: 'p'; v: string }
  | { t: 'h3'; v: string }
  | { t: 'nota'; v: string }
  | { t: 'ul' | 'ol'; elementos: string[] }
  | { t: 'especial'; nombre: string };

export function normalizar(s: string): string {
  return s.replace(/\r\n?/g, '\n');
}

function bloques(fuente: string): Bloque[] {
  const out: Bloque[] = [];
  for (const crudo of normalizar(fuente).split(/\n\s*\n/)) {
    let lineas = crudo.split('\n').map((l) => l.trim()).filter(Boolean);
    while (lineas.length) {
      const primera = lineas[0]!;
      const especial = primera.match(/^\[\[([a-z-]+)\]\]$/);
      if (especial) { out.push({ t: 'especial', nombre: especial[1]! }); lineas = lineas.slice(1); continue; }
      if (primera.startsWith('### ')) { out.push({ t: 'h3', v: primera.slice(4) }); lineas = lineas.slice(1); continue; }
      if (primera.startsWith('> ')) {
        const fin = lineas.findIndex((l, i) => i > 0 && !l.startsWith('> ') && /^(### |- |\d+\. |\[\[)/.test(l));
        const tomadas = fin === -1 ? lineas : lineas.slice(0, fin);
        out.push({ t: 'nota', v: tomadas.map((l) => l.replace(/^> ?/, '')).join(' ') });
        lineas = fin === -1 ? [] : lineas.slice(fin);
        continue;
      }
      const lista = primera.match(/^(- |\d+\. )/);
      if (lista) {
        const tipo = lista[1] === '- ' ? 'ul' : 'ol';
        const marca = tipo === 'ul' ? /^- / : /^\d+\. /;
        const elementos: string[] = [];
        let k = 0;
        for (; k < lineas.length; k++) {
          const l = lineas[k]!;
          if (marca.test(l)) elementos.push(l.replace(marca, ''));
          else if (/^(### |\[\[|> )/.test(l)) break;
          else elementos[elementos.length - 1] += ` ${l}`;
        }
        out.push({ t: tipo, elementos });
        lineas = lineas.slice(k);
        continue;
      }
      const fin = lineas.findIndex((l, i) => i > 0 && /^(### |- |\d+\. |\[\[|> )/.test(l));
      const tomadas = fin === -1 ? lineas : lineas.slice(0, fin);
      out.push({ t: 'p', v: tomadas.join(' ') });
      lineas = fin === -1 ? [] : lineas.slice(fin);
    }
  }
  return out;
}

/** Texto con formato de varios bloques (párrafos, subtítulos, listas, notas). */
export function renderizarBloques(fuente: string, ctx: ContextoTexto): string {
  return bloques(fuente).map((b) => {
    switch (b.t) {
      case 'p': return `<p>${htmlPiezas(piezas(b.v), ctx)}</p>`;
      case 'h3': return `<h3>${htmlPiezas(piezas(b.v), ctx)}</h3>`;
      case 'nota': return `<p class="nota">${htmlPiezas(piezas(b.v), ctx)}</p>`;
      case 'ul':
      case 'ol': return `<${b.t}>${b.elementos.map((e) => `<li>${htmlPiezas(piezas(e), ctx)}</li>`).join('')}</${b.t}>`;
      case 'especial': return ctx.bloques?.[b.nombre as BloqueEspecial] ?? '';
    }
  }).join('\n');
}

/** Problemas del texto para mostrarlos al editar: enlaces no permitidos, variables o bloques desconocidos. */
export function problemasDeTexto(fuente: string, opciones: { bloques?: readonly string[]; soloLinea?: boolean } = {}): string[] {
  const problemas = new Set<string>();
  const revisar = (ps: Pieza[]) => {
    for (const p of ps) {
      if (p.t === 'variable' && !(p.nombre in VARIABLES)) problemas.add(`La variable {${p.nombre}} no existe.`);
      if (p.t === 'enlace') {
        if (!destinoDe(p.destino)) problemas.add(`El enlace "${p.destino}" no está permitido: usa https://, mailto:, tel:, una ruta como /aviso-de-privacidad, whatsapp o #configurar-cookies.`);
        revisar(p.hijos);
      }
      if (p.t === 'negrita') revisar(p.hijos);
      if (p.t === 'codigo') for (const m of p.v.matchAll(/\{([a-z_]+)\}/g)) if (!(m[1]! in VARIABLES)) problemas.add(`La variable {${m[1]}} no existe.`);
    }
  };
  if (opciones.soloLinea) {
    revisar(piezas(normalizar(fuente)));
    return [...problemas];
  }
  for (const b of bloques(fuente)) {
    if (b.t === 'especial') {
      if (!opciones.bloques?.includes(b.nombre)) problemas.add(`El bloque [[${b.nombre}]] no se puede usar aquí.`);
      continue;
    }
    if ('elementos' in b) b.elementos.forEach((e) => revisar(piezas(e)));
    else revisar(piezas(b.v));
  }
  return [...problemas];
}
