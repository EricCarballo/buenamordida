// Mejoras progresivas del panel. Todo funciona sin JS (formularios normales); esto solo suma.
// Escucha en `document` (delegación): el editor reemplaza su formulario sin recargar la página.

const reducido = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const csrf = () => document.querySelector<HTMLInputElement>('input[name="_csrf"]')?.value ?? '';

// 1) Los errores reciben el foco para que el lector de pantalla los lea.
document.querySelector<HTMLElement>('[data-enfocar]')?.focus();

// 2) Avisos ("toasts"): se apilan (3 como máximo), se cierran solos (5 s; errores 9 s), se pausan
// con el puntero o el foco encima y se cierran con su botón o con Esc.
const zona = document.querySelector<HTMLElement>('[data-toast-zona]');
type Tipo = 'exito' | 'error' | 'info';

function cerrarToast(nodo: HTMLElement) {
  if (nodo.dataset.saliendo !== undefined) return;
  nodo.dataset.saliendo = '';
  if (reducido()) return nodo.remove();
  nodo.classList.add('toast--saliendo');
  nodo.addEventListener('animationend', (e) => { if (e.target === nodo) nodo.remove(); });
  window.setTimeout(() => nodo.remove(), 700);
}

export function avisar(texto: string, tipo: Tipo = 'exito') {
  const molde = document.querySelector<HTMLTemplateElement>(`[data-toast-molde="${tipo}"]`);
  const base = molde?.content.firstElementChild;
  if (!zona || !base || !texto) return;
  const nodo = base.cloneNode(true) as HTMLElement;
  nodo.querySelector('.toast__texto')!.textContent = texto;
  const duracion = tipo === 'error' ? 9000 : 5000;
  nodo.style.setProperty('--duracion', `${duracion}ms`);
  while (zona.childElementCount >= 3) zona.firstElementChild?.remove();
  zona.append(nodo);
  // Temporizador que se pausa mientras el puntero o el foco están en el aviso.
  let restante = duracion;
  let inicio = performance.now();
  let reloj = window.setTimeout(() => cerrarToast(nodo), restante);
  const pausar = () => {
    if (nodo.dataset.pausa !== undefined) return;
    window.clearTimeout(reloj);
    restante -= performance.now() - inicio;
    nodo.dataset.pausa = '';
  };
  const seguir = () => {
    if (nodo.matches(':hover, :focus-within') || nodo.dataset.pausa === undefined) return;
    delete nodo.dataset.pausa;
    inicio = performance.now();
    reloj = window.setTimeout(() => cerrarToast(nodo), Math.max(restante, 1200));
  };
  nodo.addEventListener('pointerenter', pausar);
  nodo.addEventListener('focusin', pausar);
  nodo.addEventListener('pointerleave', seguir);
  nodo.addEventListener('focusout', () => window.setTimeout(seguir, 0));
}

const inicial = document.querySelector<HTMLTemplateElement>('[data-toast-inicial]');
if (inicial) {
  window.setTimeout(() => avisar(inicial.content.textContent?.trim() ?? '', (inicial.dataset.tipo as Tipo) ?? 'exito'), 200);
  const url = new URL(location.href);
  if (url.searchParams.has('ok')) {
    url.searchParams.delete('ok');
    url.searchParams.delete('despliegue');
    history.replaceState(null, '', url);
  }
}
document.addEventListener('click', (e) => {
  const boton = (e.target as Element).closest('[data-toast-cerrar]');
  const toast = boton?.closest<HTMLElement>('.toast');
  if (toast) cerrarToast(toast);
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || document.querySelector('dialog[open], [popover]:popover-open')) return;
  const ultimo = zona?.lastElementChild as HTMLElement | null;
  if (ultimo) cerrarToast(ultimo);
});

// 3) Mostrar u ocultar contraseña.
for (const boton of document.querySelectorAll<HTMLButtonElement>('[data-mostrar]')) {
  const campo = document.getElementById(boton.dataset.mostrar!) as HTMLInputElement | null;
  if (!campo) continue;
  boton.hidden = false;
  boton.addEventListener('click', () => {
    const visible = campo.type === 'password';
    campo.type = visible ? 'text' : 'password';
    boton.setAttribute('aria-pressed', String(visible));
    boton.firstChild!.textContent = visible ? 'Ocultar' : 'Mostrar';
  });
}

// 4) Diálogos de confirmación: <button data-abrir="id"> abre <dialog id>; showModal atrapa el foco,
// Esc lo cierra y el foco vuelve al botón que lo abrió.
let abridor: HTMLElement | null = null;
document.addEventListener('click', (e) => {
  const objetivo = e.target as Element;
  const boton = objetivo.closest<HTMLElement>('[data-abrir]');
  if (boton) {
    const dialogo = document.getElementById(boton.dataset.abrir!) as HTMLDialogElement | null;
    if (!dialogo) return;
    e.preventDefault();
    abridor = boton;
    dialogo.showModal();
    dialogo.querySelector<HTMLElement>('[autofocus], button')?.focus();
    return;
  }
  if (objetivo.closest('[data-cerrar]')) objetivo.closest('dialog')?.close();
});
for (const dialogo of document.querySelectorAll('dialog')) dialogo.addEventListener('close', () => abridor?.focus());

// 5) Segundo factor: la etiqueta y el teclado cambian según el método elegido.
const metodo = document.querySelectorAll<HTMLInputElement>('input[name="metodo"]');
const codigo = document.querySelector<HTMLInputElement>('[data-codigo]');
const ayuda = document.getElementById('codigo-ayuda');
const etiqueta = document.querySelector<HTMLLabelElement>('label[for="codigo"]');
function actualizarMetodo() {
  if (!codigo) return;
  const recuperacion = [...metodo].find((m) => m.checked)?.value === 'recuperacion';
  codigo.inputMode = recuperacion ? 'text' : 'numeric';
  codigo.maxLength = recuperacion ? 11 : 6;
  codigo.autocomplete = recuperacion ? 'off' : 'one-time-code';
  codigo.value = '';
  if (etiqueta) etiqueta.textContent = recuperacion ? 'Código de recuperación' : 'Código de 6 dígitos';
  if (ayuda) ayuda.textContent = recuperacion ? 'Uno de los 10 códigos que guardaste, por ejemplo ABCDE-23456.' : 'Lo muestra tu app de autenticación y cambia cada 30 segundos.';
}
for (const m of metodo) m.addEventListener('change', actualizarMetodo);

// 6) Editor: cambios sin guardar. La barra de abajo lo indica y salir de la página pide confirmar.
let sucio = Boolean(document.querySelector('form.editor[data-sin-guardar]'));
let enviando = false;
function marcarSucio(valor: boolean) {
  sucio = valor;
  // Sin cambios no hay nada que guardar: "Guardar borrador" (y el Enter, que usa el botón oculto) se apagan
  // hasta que se edite algo. Sin JS el botón queda siempre activo.
  for (const b of document.querySelectorAll<HTMLButtonElement>('form.editor button[name="accion"][value="guardar"]')) b.disabled = !valor;
  const dock = document.querySelector<HTMLElement>('[data-dock]');
  if (!dock) return;
  dock.toggleAttribute('data-sucio', valor);
  const estado = dock.querySelector('[data-dock-estado]');
  if (estado) estado.textContent = valor ? 'Cambios sin guardar' : 'Todo guardado';
}
marcarSucio(sucio);
const enEditor = (e: Event) => {
  const t = e.target as Element | null;
  return Boolean(t?.closest?.('form.editor')) && !t!.matches('.subir__input');
};
document.addEventListener('input', (e) => { if (enEditor(e)) marcarSucio(true); });
document.addEventListener('change', (e) => { if (enEditor(e)) marcarSucio(true); });
window.addEventListener('beforeunload', (e) => {
  if (sucio && !enviando) e.preventDefault();
});

// 7) Editor: agregar, quitar, subir o bajar elementos sin recargar. Se pide el formulario nuevo al
// servidor (la misma respuesta que sin JS) y se cambia con una transición; el elemento nuevo entra
// con animación y recibe el foco.
async function aplicarOperacion(form: HTMLFormElement, boton: HTMLButtonElement) {
  const datos = new FormData(form, boton);
  for (const k of [...datos.keys()]) if (k.startsWith('_subir:')) datos.delete(k);
  form.setAttribute('aria-busy', 'true');
  try {
    const r = await fetch(location.href, { method: 'POST', body: datos, headers: { 'x-csrf-token': csrf() } });
    const html = await r.text();
    const nuevo = new DOMParser().parseFromString(html, 'text/html').querySelector<HTMLFormElement>('form.editor');
    if (!r.ok || !nuevo) throw new Error(String(r.status));
    const cambiar = () => form.replaceWith(nuevo);
    if (document.startViewTransition && !reducido()) await document.startViewTransition(cambiar).updateCallbackDone;
    else cambiar();
    marcarSucio(true);
    const foco = nuevo.querySelector<HTMLElement>('[data-enfocar]');
    if (foco) {
      foco.focus({ preventScroll: true });
      foco.scrollIntoView({ block: 'center', behavior: reducido() ? 'auto' : 'smooth' });
    }
    if (boton.dataset.aviso) avisar(boton.dataset.aviso, 'info');
  } catch {
    form.removeAttribute('aria-busy');
    avisar('No se pudo hacer el cambio. Revisa tu conexión e inténtalo de nuevo.', 'error');
  }
}

document.addEventListener('submit', (e) => {
  const form = e.target as HTMLFormElement;
  const boton = (e as SubmitEvent).submitter as HTMLButtonElement | null;
  if (form.matches('form.editor') && boton?.name === '_op') {
    e.preventDefault();
    void aplicarOperacion(form, boton);
    return;
  }
  if (form.matches('form.editor')) enviando = true;
});

// 8) Botones de "un solo envío": evita dobles clics en formularios lentos (argon2, Turnstile).
document.addEventListener('submit', (e) => {
  const form = e.target as HTMLFormElement;
  if (e.defaultPrevented || !form.matches('form[data-un-envio]')) return;
  const b = ((e as SubmitEvent).submitter as HTMLButtonElement | null) ?? form.querySelector<HTMLButtonElement>('button[type="submit"]');
  if (b) {
    b.setAttribute('aria-disabled', 'true');
    b.classList.add('ocupado');
    window.setTimeout(() => b.setAttribute('disabled', ''), 0);
  }
});

// 9) Subir fotos de la galería. Más de 5 MB se rechaza aquí mismo (y el servidor lo vuelve a
// revisar). Las de más de 4 MB se reducen antes de enviarlas: Vercel no recibe más de 4.5 MB.
const MAXIMO = 5 * 1024 * 1024;
const REDUCIR_DESDE = 4 * 1024 * 1024;
const mb = (n: number) => (n / 1024 / 1024).toFixed(1).replace('.0', '');

async function reducir(archivo: File): Promise<Blob> {
  const imagen = await createImageBitmap(archivo, { imageOrientation: 'from-image' });
  const escala = Math.min(1, 3200 / Math.max(imagen.width, imagen.height));
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.round(imagen.width * escala);
  lienzo.height = Math.round(imagen.height * escala);
  lienzo.getContext('2d')!.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  imagen.close();
  return new Promise((ok, mal) => lienzo.toBlob((b) => (b ? ok(b) : mal(new Error('canvas'))), 'image/jpeg', 0.9));
}

interface RespuestaSubida { ok: boolean; mensaje?: string; archivo?: string; nombre?: string; miniatura?: string }
function enviarFoto(datos: FormData, progreso: (p: number) => void): Promise<{ estado: number; cuerpo: RespuestaSubida | null }> {
  return new Promise((ok) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/medios/subir');
    xhr.setRequestHeader('x-csrf-token', csrf());
    xhr.responseType = 'json';
    xhr.upload.addEventListener('progress', (e) => { if (e.lengthComputable) progreso(e.loaded / e.total); });
    xhr.addEventListener('load', () => ok({ estado: xhr.status, cuerpo: xhr.response as RespuestaSubida | null }));
    xhr.addEventListener('error', () => ok({ estado: 0, cuerpo: null }));
    xhr.send(datos);
  });
}

document.addEventListener('change', async (e) => {
  const input = e.target as HTMLInputElement;
  if (!input.matches?.('.subir__input')) return;
  const archivo = input.files?.[0];
  const caja = input.closest<HTMLElement>('[data-subir]');
  const select = caja ? (document.getElementById(caja.dataset.para!) as HTMLSelectElement | null) : null;
  if (!archivo || !caja || !select) return;
  const estado = caja.querySelector<HTMLElement>('[data-subir-estado]');
  const barra = caja.querySelector<HTMLElement>('[data-subir-barra]');
  const fallar = (mensaje: string) => {
    input.value = '';
    caja.classList.remove('subir--error');
    void caja.offsetWidth; // reinicia la animación de error
    caja.classList.add('subir--error');
    caja.removeAttribute('aria-busy');
    if (barra) barra.hidden = true;
    if (estado) estado.textContent = 'JPG, PNG o WebP de hasta 5 MB.';
    avisar(mensaje, 'error');
  };

  if (archivo.size > MAXIMO) return fallar(`“${archivo.name}” pesa ${mb(archivo.size)} MB. El máximo es 5 MB: elige otra foto o redúcela.`);
  if (/heic|heif/i.test(archivo.type) || /\.(heic|heif)$/i.test(archivo.name)) {
    return fallar('Las fotos HEIC del iPhone no se pueden usar. En Ajustes → Cámara → Formatos elige "Más compatible", o compártela como JPG.');
  }
  if (archivo.type && !/^image\/(jpeg|png|webp|avif)$/.test(archivo.type)) return fallar('Ese archivo no es una foto JPG, PNG, WebP o AVIF.');

  caja.classList.remove('subir--error');
  caja.setAttribute('aria-busy', 'true');
  if (estado) estado.textContent = 'Subiendo…';
  if (barra) { barra.hidden = false; barra.style.setProperty('--avance', '0'); }
  let cuerpo: Blob = archivo;
  if (archivo.size > REDUCIR_DESDE) {
    if (estado) estado.textContent = 'Preparando la foto…';
    try { cuerpo = await reducir(archivo); } catch { /* se intenta con el original */ }
  }
  const datos = new FormData();
  datos.append('archivo', cuerpo, archivo.name);
  const r = await enviarFoto(datos, (p) => {
    barra?.style.setProperty('--avance', String(p));
    if (estado) estado.textContent = `Subiendo… ${Math.round(p * 100)} %`;
  });
  const c = r.cuerpo;
  if (r.estado !== 201 || !c?.ok || !c.archivo) {
    return fallar(c?.mensaje ?? (r.estado === 413 ? 'La foto pesa demasiado. El máximo es 5 MB.' : 'No se pudo subir la foto. Revisa tu conexión e inténtalo de nuevo.'));
  }

  // La foto queda elegida en el campo y disponible en la lista de "Fotos subidas".
  const valor = caja.dataset.subir === 'medio' ? `foto:${c.archivo}` : c.archivo;
  let grupo = select.querySelector<HTMLOptGroupElement>('optgroup[data-subidas]');
  if (!grupo) {
    grupo = document.createElement('optgroup');
    grupo.label = 'Fotos subidas';
    grupo.dataset.subidas = '';
    // Justo después de "Elige un archivo…" (y de la opción actual, si no está en ninguna lista): hijos directos, no
    // `options`, que también cuenta las opciones dentro de los grupos.
    const primerGrupo = select.querySelector(':scope > optgroup');
    select.insertBefore(grupo, primerGrupo);
  }
  grupo.prepend(new Option(c.nombre ?? 'Foto', valor, true, true));
  select.value = valor;
  select.dispatchEvent(new Event('change', { bubbles: true }));
  const vista = caja.closest('.campo')?.querySelector<HTMLElement>('[data-medio-vista]');
  if (vista && c.miniatura) {
    const img = new Image(160, 160);
    img.alt = '';
    img.src = c.miniatura;
    img.className = 'medio__nueva';
    vista.replaceChildren(img);
  }
  input.value = '';
  caja.removeAttribute('aria-busy');
  if (barra) barra.hidden = true;
  if (estado) estado.textContent = `Lista: ${c.nombre ?? 'foto'}`;
  avisar('Foto subida. Guarda el borrador para que se use en la página.', 'exito');
});

// 10) Contenido: los chips filtran la lista (una sección a la vez) en lugar de obligar a bajar.
const filtros = [...document.querySelectorAll<HTMLAnchorElement>('[data-filtro]')];
if (filtros.length) {
  const paneles = [...document.querySelectorAll<HTMLElement>('[data-panel]')];
  const mostrar = (id: string, animar: boolean) => {
    for (const f of filtros) f.setAttribute('aria-current', String(f.dataset.filtro === id));
    for (const p of paneles) {
      const visible = p.dataset.panel === id;
      p.hidden = !visible;
      if (visible && animar) { p.classList.remove('panel--entra'); void p.offsetWidth; p.classList.add('panel--entra'); }
    }
  };
  const desdeHash = filtros.find((f) => `#${f.dataset.filtro}` === location.hash)?.dataset.filtro;
  mostrar(desdeHash ?? filtros[0]!.dataset.filtro!, false);
  for (const f of filtros) {
    f.addEventListener('click', (e) => {
      e.preventDefault();
      mostrar(f.dataset.filtro!, true);
      history.replaceState(null, '', `#${f.dataset.filtro}`);
    });
  }
}
