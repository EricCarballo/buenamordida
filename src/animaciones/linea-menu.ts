// La línea amarilla del menú se dibuja con el scroll y cada vasito aparece cuando la línea llega.
import { gsap } from './gsap';

export function iniciarLineaMenu(): void {
  const recorrido = document.querySelector<HTMLElement>('[data-menu-recorrido]');
  const trazo = recorrido?.querySelector('[data-menu-trazo]');
  if (!recorrido || !trazo) return;

  gsap.fromTo(trazo, { attr: { 'stroke-dashoffset': 1 } }, {
    attr: { 'stroke-dashoffset': 0 },
    ease: 'none',
    scrollTrigger: { trigger: recorrido, start: 'top 70%', end: 'bottom 75%', scrub: 0.6 },
  });

  recorrido.querySelectorAll<HTMLElement>('[data-menu-vasito]').forEach((vasito) => {
    const nombre = vasito.querySelectorAll('.vasito__nombre > span');
    const lleva = vasito.querySelector('.vasito__lleva');
    gsap.timeline({ scrollTrigger: { trigger: vasito, start: 'top 72%', toggleActions: 'play none none reverse' } })
      .from(nombre, { yPercent: 40, opacity: 0, duration: 0.6, stagger: 0.08, ease: 'power3.out' })
      .from(lleva, { scale: 0, opacity: 0, duration: 0.5, ease: 'back.out(3)' }, '-=0.25');
  });
}
