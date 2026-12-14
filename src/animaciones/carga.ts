// Pantalla de carga: el trazo dibuja un círculo, el logo rebota y, cuando la página ya cargó,
// el trazo arena sale hacia abajo a la derecha y el amarillo hacia abajo a la izquierda.
import { gsap } from './gsap';

export function correrCarga(): Promise<void> {
  const raiz = document.documentElement;
  const carga = document.querySelector<HTMLElement>('[data-carga]');
  if (!carga || !raiz.classList.contains('cargando')) {
    raiz.classList.remove('cargando');
    return Promise.resolve();
  }

  const amarillo = carga.querySelector('[data-carga-amarillo]');
  const arena = carga.querySelector('[data-carga-arena]');
  const centro = carga.querySelector('[data-carga-centro]');
  const trazo = carga.querySelector('[data-carga-trazo]');
  const logo = carga.querySelector('[data-carga-logo]');

  carga.style.animation = 'none';
  gsap.set(trazo, { drawSVG: '0% 0%' });
  gsap.set(logo, { scale: 0, rotation: -14, transformOrigin: '50% 50%' });

  const entrada = gsap.timeline({ delay: 0.15 })
    .to(trazo, { drawSVG: '0% 22%', duration: 0.45, ease: 'power2.in' })
    .to(trazo, { drawSVG: '78% 100%', duration: 0.9, ease: 'none' })
    .to(trazo, { drawSVG: '100% 100%', duration: 0.45, ease: 'power2.out' })
    .to(logo, { scale: 1, rotation: 0, duration: 0.7, ease: 'back.out(2.6)' }, '-=0.55');

  const paginaLista = new Promise<void>((ok) => {
    if (document.readyState === 'complete') ok();
    else window.addEventListener('load', () => ok(), { once: true });
  });
  const limite = new Promise<void>((ok) => setTimeout(ok, 5000));
  const animacionLista = new Promise<void>((ok) => entrada.eventCallback('onComplete', () => ok()));

  return Promise.race([Promise.all([paginaLista, animacionLista]), limite]).then(
    () =>
      new Promise<void>((ok) => {
        const barrido = 0.7;
        gsap.timeline({
          onComplete: () => {
            carga.remove();
            raiz.classList.remove('cargando');
            ok();
          },
        })
          .to({}, { duration: 0.25 })
          .addLabel('salida')
          .to(arena, { drawSVG: '50% 100%', strokeWidth: 1000, x: 900, y: 1800, duration: barrido, ease: 'power2.inOut' }, 'salida')
          .to(centro, { opacity: 0, scale: 0.9, duration: 0.2, ease: 'power1.out' }, `salida+=${barrido * 0.2}`)
          .to(amarillo, { drawSVG: '50% 100%', strokeWidth: 1000, x: -900, y: 1800, duration: barrido, ease: 'power2.inOut' }, `salida+=${barrido * 0.25}`)
          .call(() => document.dispatchEvent(new CustomEvent('bm:revelar')), [], `salida+=${barrido * 0.55}`);
      }),
  );
}
