// La fila de fotos corre de lado mientras la sección cruza la pantalla.
import { gsap } from './gsap';

export function iniciarGaleria(): void {
  const seccion = document.querySelector('[data-galeria]');
  const fila = seccion?.querySelector<HTMLElement>('[data-galeria-fila]');
  if (!seccion || !fila) return;
  gsap.fromTo(fila, { x: 0 }, {
    x: () => -Math.max(0, fila.scrollWidth - window.innerWidth * 0.85),
    ease: 'none',
    scrollTrigger: { trigger: seccion, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true },
  });
}
