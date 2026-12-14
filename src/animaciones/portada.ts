// Entrada de la portada (una sola vez, al quitarse la pantalla de carga) y capas que se mueven a
// distinta velocidad al bajar: trazos atrás, mascota en medio, vasitos al frente.
import { gsap } from './gsap';

export function prepararPortada(): () => void {
  const portada = document.querySelector<HTMLElement>('[data-portada]');
  if (!portada) return () => {};

  const lineas = portada.querySelectorAll('.portada__linea > span');
  const pildoras = portada.querySelectorAll('[data-entrada-pildora]');
  const mascota = portada.querySelector('[data-entrada-mascota] img');
  const vasitos = portada.querySelectorAll('[data-entrada-vasito] > *');
  const trazos = portada.querySelectorAll('[data-dibujar]');

  gsap.set(lineas, { yPercent: 110 });
  gsap.set(pildoras, { scale: 0, opacity: 0 });
  gsap.set(mascota, { yPercent: 18, opacity: 0 });
  gsap.set(vasitos, { yPercent: 40, opacity: 0 });
  gsap.set(trazos, { drawSVG: '0%' });

  // Capas: cada una se desplaza según su data-capa mientras la portada sale de pantalla.
  portada.querySelectorAll<HTMLElement>('[data-capa]').forEach((capa) => {
    const velocidad = Number(capa.dataset.capa ?? 0);
    gsap.to(capa, {
      y: () => window.innerHeight * velocidad * -0.6,
      ease: 'none',
      scrollTrigger: { trigger: portada, start: 'top top', end: 'bottom top', scrub: true, invalidateOnRefresh: true },
    });
  });

  return () => {
    gsap.timeline({ defaults: { ease: 'power3.out' } })
      .to(lineas, { yPercent: 0, duration: 1, stagger: 0.12 })
      .to(trazos, { drawSVG: '100%', duration: 1.4, ease: 'power2.inOut' }, 0.1)
      .to(mascota, { yPercent: 0, opacity: 1, duration: 1.1 }, 0.25)
      .to(vasitos, { yPercent: 0, opacity: 1, duration: 1, stagger: 0.1 }, 0.4)
      .to(pildoras, { scale: 1, opacity: 1, duration: 0.6, stagger: 0.1, ease: 'back.out(3)' }, 0.55);
  };
}
