// La frase de "Por qué agendar" se queda fija y cada palabra pasa de amarillo a tinta con el
// scroll. Al terminar, rebotan las píldoras. Es el momento para contarle a un amigo.
import { gsap, SplitText } from './gsap';

// Dorado que se distingue claramente de la tinta ya leída. Es un poco más oscuro que el del
// diseño (#E0A21F, 2.18:1) para pasar el contraste de texto grande de WCAG AA: 3.19:1 sobre la crema.
const COLOR_SIN_LEER = '#BF8209';
const COLOR_LEIDO = '#19191A';
// Cuánto scroll dura la frase fija, en altos de pantalla (antes 1.8; se sentía demasiado largo).
const RECORRIDO = '+=90%';

export function iniciarFraseColor(): void {
  const seccion = document.querySelector<HTMLElement>('[data-porque]');
  const fijo = seccion?.querySelector<HTMLElement>('[data-porque-fijo]');
  const frase = seccion?.querySelector<HTMLElement>('[data-porque-frase]');
  if (!seccion || !fijo || !frase) return;

  const division = new SplitText(frase, { type: 'words', wordsClass: 'palabra', tag: 'span', aria: 'none' });
  const pildoras = seccion.querySelectorAll('[data-porque-pildora]');
  gsap.set(division.words, { color: COLOR_SIN_LEER });
  gsap.set(pildoras, { scale: 0, opacity: 0 });

  gsap.timeline({
    scrollTrigger: { trigger: fijo, start: 'top top', end: RECORRIDO, pin: true, scrub: 0.5, anticipatePin: 1 },
  })
    // Cada palabra cambia rápido (0.25) y la siguiente empieza poco después (0.1): se ve una línea
    // de lectura clara en lugar de muchas palabras a medio color.
    .to(division.words, { color: COLOR_LEIDO, stagger: 0.1, duration: 0.25, ease: 'none' })
    .to(pildoras, { scale: 1, opacity: 1, stagger: 0.12, duration: 0.25, ease: 'back.out(3)' })
    .to({}, { duration: 0.1 });
}
