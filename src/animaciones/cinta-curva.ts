// El texto de la cinta curva corre sin parar y se acelera un poco mientras haces scroll.
import { gsap, ScrollTrigger } from './gsap';
import { movimientoPausado } from './movimiento';

export function iniciarCintaCurva(): void {
  const textos = document.querySelectorAll<SVGTextPathElement>('[data-cinta-texto]');
  textos.forEach((tp) => {
    // La SVG oculta (celular o escritorio) mide 0: se mide hasta que se ve y se salta mientras tanto.
    let largo = 0;
    const estado = { desplazamiento: 0, extra: 0 };
    gsap.ticker.add((_, delta) => {
      if (!largo) largo = tp.getComputedTextLength() / 2;
      if (!largo || !tp.getClientRects().length || movimientoPausado()) return;
      estado.desplazamiento = (estado.desplazamiento + (0.045 + estado.extra) * delta) % largo;
      tp.setAttribute('startOffset', String(-estado.desplazamiento));
    });
    ScrollTrigger.create({
      onUpdate: (st) => {
        estado.extra = Math.min(Math.abs(st.getVelocity()) / 9000, 0.35);
        gsap.to(estado, { extra: 0, duration: 0.8, overwrite: true });
      },
    });
  });
}
