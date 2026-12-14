// El contenido del footer sube un poco mientras entra, como si se descubriera debajo de la página.
import { gsap } from './gsap';

export function iniciarCierre(): void {
  const cierre = document.querySelector<HTMLElement>('[data-cierre]');
  if (!cierre) return;
  gsap.from(cierre.querySelectorAll('[data-cierre-contenido], .cierre__nombre'), {
    yPercent: 18,
    ease: 'none',
    scrollTrigger: { trigger: cierre, start: 'top bottom', end: 'top 30%', scrub: true },
  });
}
