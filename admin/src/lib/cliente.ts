// Mejoras progresivas del panel. Todo funciona sin JS (formularios normales); esto solo suma.

// 1) Los errores reciben el foco para que el lector de pantalla los lea.
document.querySelector<HTMLElement>('[data-enfocar]')?.focus();

// 2) Toast: se inserta después de cargar para que aria-live lo anuncie; se cierra con botón o Esc.
const zona = document.querySelector<HTMLElement>('[data-toast-zona]');
const inicial = document.querySelector<HTMLTemplateElement>('[data-toast-inicial]');
function cerrarToast() {
  zona?.replaceChildren();
}
if (zona && inicial) {
  window.setTimeout(() => zona.append(inicial.content.cloneNode(true)), 150);
  const url = new URL(location.href);
  if (url.searchParams.has('ok')) {
    url.searchParams.delete('ok');
    history.replaceState(null, '', url);
  }
}
document.addEventListener('click', (e) => {
  if ((e.target as Element).closest('[data-toast-cerrar]')) cerrarToast();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && zona?.childElementCount && !document.querySelector('dialog[open]')) cerrarToast();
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
for (const boton of document.querySelectorAll<HTMLButtonElement>('[data-abrir]')) {
  const dialogo = document.getElementById(boton.dataset.abrir!) as HTMLDialogElement | null;
  if (!dialogo) continue;
  boton.addEventListener('click', (e) => {
    e.preventDefault();
    dialogo.showModal();
    dialogo.querySelector<HTMLElement>('[autofocus], button')?.focus();
  });
  dialogo.addEventListener('close', () => boton.focus());
  for (const c of dialogo.querySelectorAll<HTMLButtonElement>('[data-cerrar]')) c.addEventListener('click', () => dialogo.close());
}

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

// 6) Botones de "un solo envío": evita dobles clics en formularios lentos (argon2, Turnstile).
for (const form of document.querySelectorAll<HTMLFormElement>('form[data-un-envio]')) {
  form.addEventListener('submit', () => {
    const b = form.querySelector<HTMLButtonElement>('button[type="submit"]');
    if (b) {
      b.setAttribute('aria-disabled', 'true');
      window.setTimeout(() => b.setAttribute('disabled', ''), 0);
    }
  });
}
