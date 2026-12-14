// La frase de "Por qué agendar" se queda fija y cada palabra pasa de dorado a tinta con el
// scroll. Al terminar, rebotan las píldoras. Es el momento para contarle a un amigo.
import { gsap, SplitText } from './gsap';

export function iniciarFraseColor(): void {
  const seccion = document.querySelector<HTMLElement>('[data-porque]');
  const fijo = seccion?.querySelector<HTMLElement>('[data-porque-fijo]');
  const frase = seccion?.querySelector<HTMLElement>('[data-porque-frase]');
  if (!seccion || !fijo || !frase) return;

  const division = new SplitText(frase, { type: 'words', wordsClass: 'palabra', tag: 'span', aria: 'none' });
  const pildoras = seccion.querySelectorAll('[data-porque-pildora]');
  // Dorado con contraste 3.6:1 sobre crema: se lee aunque todavía no se haya llenado de tinta.
  gsap.set(division.words, { color: '#A67F25' });
  gsap.set(pildoras, { scale: 0, opacity: 0 });

  gsap.timeline({
    scrollTrigger: { trigger: fijo, start: 'top top', end: '+=180%', pin: true, scrub: 0.8, anticipatePin: 1 },
  })
    .to(division.words, { color: '#19191A', stagger: 0.1, duration: 0.6, ease: 'none' })
    .to(pildoras, { scale: 1, opacity: 1, stagger: 0.12, duration: 0.25, ease: 'back.out(3)' })
    .to({}, { duration: 0.35 });
}
