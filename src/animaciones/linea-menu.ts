// La línea amarilla del menú se dibuja con el scroll y cada vasito aparece cuando la línea llega.
// La punta de la línea va pegada a una altura fija de la pantalla (PUNTA): se calcula qué parte del
// trazo está a esa altura, en vez de repartir el largo del trazo a lo largo del scroll. Así baja
// al mismo ritmo que el contenido aunque la línea dé curvas muy abiertas de lado a lado.
import { gsap, ScrollTrigger } from './gsap';

const PUNTA = 0.55; // la punta va al 55 % de la altura de la pantalla
const MUESTRAS = 400;

// El trazo original vive en un viewBox de 1400x1500 estirado a la caja. Con ese estiramiento
// desigual, Chrome calcula mal los guiones en pantallas angostas y la línea sale completa. Por eso
// se reescala el trazo a los píxeles reales de la caja: así el largo y los guiones son exactos.
const escalar = (d: string, sx: number, sy: number): string => {
  let i = 0;
  return d.replace(/-?\d*\.?\d+/g, (n) => String(Math.round(parseFloat(n) * (i++ % 2 ? sy : sx) * 10) / 10));
};

export function iniciarLineaMenu(): void {
  const recorrido = document.querySelector<HTMLElement>('[data-menu-recorrido]');
  const svg = recorrido?.querySelector<SVGSVGElement>('svg');
  const trazo = recorrido?.querySelector<SVGPathElement>('[data-menu-trazo]');
  const guia = svg?.querySelector<SVGPathElement>('path:not([data-menu-trazo])');
  if (!recorrido || !svg || !trazo || !guia) return;
  const original = guia.getAttribute('d') ?? '';
  const vista = svg.viewBox.baseVal;
  const anchoVista = vista.width || 1;
  const altoVista = vista.height || 1;

  let largo = 1;
  let puntos: { fraccion: number; y: number }[] = [];
  let medida = '';

  // Para cada muestra del trazo: qué fracción del largo es y a qué altura relativa (0 a 1) queda.
  const medir = (): void => {
    const ancho = recorrido.clientWidth;
    const alto = recorrido.clientHeight;
    if (!ancho || !alto || medida === `${ancho}x${alto}`) return;
    medida = `${ancho}x${alto}`;
    const d = escalar(original, ancho / anchoVista, alto / altoVista);
    svg.setAttribute('viewBox', `0 0 ${ancho} ${alto}`);
    guia.setAttribute('d', d);
    trazo.setAttribute('d', d);
    largo = guia.getTotalLength();
    trazo.setAttribute('stroke-dasharray', `${largo} ${largo}`);
    puntos = Array.from({ length: MUESTRAS + 1 }, (_, i) => ({
      fraccion: i / MUESTRAS,
      y: guia.getPointAtLength((largo * i) / MUESTRAS).y / alto,
    }));
    // Altura máxima alcanzada hasta cada muestra: la línea nunca "sube" aunque la curva regrese un poco.
    let maximo = 0;
    for (const q of puntos) q.y = maximo = Math.max(maximo, q.y);
  };

  const fraccionHasta = (yRelativa: number): number => {
    if (yRelativa <= 0 || !puntos.length) return 0;
    if (yRelativa >= 1) return 1;
    let bajo = 0;
    let alto = MUESTRAS;
    while (bajo < alto) {
      const medio = (bajo + alto + 1) >> 1;
      if (puntos[medio].y <= yRelativa) bajo = medio;
      else alto = medio - 1;
    }
    const a = puntos[bajo];
    const b = puntos[Math.min(MUESTRAS, bajo + 1)];
    const t = b.y > a.y ? (yRelativa - a.y) / (b.y - a.y) : 0;
    return a.fraccion + (b.fraccion - a.fraccion) * Math.min(1, t);
  };

  const estado = { dibujado: 0 };
  const pintar = (): void => {
    trazo.setAttribute('stroke-dashoffset', String(largo * (1 - estado.dibujado)));
  };
  const seguir = gsap.quickTo(estado, 'dibujado', { duration: 0.5, ease: 'power3.out', onUpdate: pintar });

  const objetivo = (): number => {
    const caja = recorrido.getBoundingClientRect();
    return fraccionHasta((window.innerHeight * PUNTA - caja.top) / caja.height);
  };
  const colocar = (): void => {
    medir();
    estado.dibujado = objetivo();
    pintar();
  };

  ScrollTrigger.create({
    trigger: recorrido,
    start: 'top bottom',
    end: 'bottom top',
    onUpdate: () => seguir(objetivo()),
    onRefresh: colocar,
  });
  new ResizeObserver(() => {
    medir();
    pintar();
  }).observe(recorrido);
  colocar();

  // Cada vasito entra cuando la punta de la línea llega a su altura.
  recorrido.querySelectorAll<HTMLElement>('[data-menu-vasito]').forEach((vasito) => {
    const nombre = vasito.querySelectorAll('.vasito__nombre > span');
    const lleva = vasito.querySelector('.vasito__lleva');
    gsap.timeline({ scrollTrigger: { trigger: vasito, start: `top ${PUNTA * 100 + 10}%`, toggleActions: 'play none none reverse' } })
      .from(nombre, { yPercent: 40, opacity: 0, duration: 0.6, stagger: 0.08, ease: 'power3.out' })
      .from(lleva, { scale: 0, opacity: 0, duration: 0.5, ease: 'back.out(3)' }, '-=0.25');
  });
}
