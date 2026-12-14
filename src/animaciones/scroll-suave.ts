// Scroll suave con Lenis, sincronizado con el reloj de GSAP para que ScrollTrigger no tiemble.
import Lenis from 'lenis';
import { gsap, ScrollTrigger } from './gsap';

export function iniciarScrollSuave(): Lenis {
  const lenis = new Lenis({ lerp: 0.1, smoothWheel: true, anchors: { offset: -80 } });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}
