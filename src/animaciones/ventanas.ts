// Las fotos de las tarjetas se mueven dentro de su marco (ventana) al hacer scroll.
import { gsap } from './gsap';

export function iniciarVentanas(): void {
  document.querySelectorAll<HTMLElement>('[data-ventana]').forEach((marco) => {
    const foto = marco.querySelector('[data-ventana-foto]');
    if (!foto) return;
    gsap.fromTo(foto, { yPercent: -7 }, {
      yPercent: 7,
      ease: 'none',
      scrollTrigger: { trigger: marco, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });
}
