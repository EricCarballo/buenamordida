// El contenido del footer sube un poco mientras entra, como si se descubriera debajo de la página.
import { gsap } from './gsap';

export function iniciarCierre(): void {
  const cierre = document.querySelector<HTMLElement>('[data-cierre]');
  if (!cierre) return;
  const contenido = cierre.querySelector<HTMLElement>('[data-cierre-contenido]');
  if (!contenido) return;
  // Todo baja la misma distancia (18 % del bloque principal) para que el bloque nunca se encime
  // sobre los enlaces legales del pie mientras entra.
  gsap.from(cierre.querySelectorAll('[data-cierre-contenido], [data-cierre-pie]'), {
    y: () => contenido.offsetHeight * 0.18,
    ease: 'none',
    scrollTrigger: { trigger: cierre, start: 'top bottom', end: 'top 30%', scrub: true, invalidateOnRefresh: true },
  });
}
