// Draggable Marquee, de Obsidian UI por Atharvsinh. MIT License, Copyright (c) 2026 ObsidianUI.
// https://gitlab.com/Atharvsinh-codez/ObsidianUI
// Adaptado de React a TypeScript sin framework para este proyecto; el comportamiento es el del
// original: la fila avanza sola, se arrastra con inercia, hace loop sin costuras y se mueve con
// las flechas del teclado. Con "reducir movimiento" no se anima y queda una fila deslizable normal.
import { gsap, Draggable, movimientoReducido } from './gsap';
import { movimientoPausado } from './movimiento';

const AJUSTES = {
  speed: 1,
  throwMultiplier: 2.8,
  throwFriction: 0.975,
  maxThrowVelocity: 60,
  initialOffset: 0,
  loopStart: 0,
  loopEndMultiplier: -1.02,
};

// El original reasigna la posición del Draggable; los tipos de GSAP la marcan de solo lectura.
const fijarX = (d: Draggable, valor: number): void => {
  (d as unknown as { x: number }).x = valor;
};

export function iniciarGaleria(): void {
  const root = document.querySelector<HTMLElement>('[data-galeria-raiz]');
  const track = root?.querySelector<HTMLElement>('[data-galeria-fila]');
  if (!root || !track) return;
  const repeatCount = Number(root.dataset.copias) || 3;
  const pista = document.querySelector<HTMLElement>('[data-galeria-pista]');
  if (pista) mostrarPista(root, pista);
  const { speed, throwMultiplier, throwFriction, maxThrowVelocity, initialOffset, loopStart, loopEndMultiplier } = AJUSTES;

  const media = gsap.matchMedia();
  media.add('(prefers-reduced-motion: no-preference)', () => {
    let singleSetWidth = 0;
    let x = initialOffset;
    let throwVelocity = 0;
    let isDragging = false;
    let lastDragX = 0;
    let lastDragTime = 0;
    let wrapValue: (value: number) => number = (value) => value;
    let resizeRaf = 0;
    let drag: Draggable | null = null;

    const observers: ResizeObserver[] = [];
    const setX = gsap.quickSetter(track, 'x', 'px') as (value: number) => void;

    const getGap = (): number => {
      const styles = window.getComputedStyle(track);
      return parseFloat(styles.columnGap || styles.gap || '0') || 0;
    };

    const buildWrap = (): void => {
      wrapValue = gsap.utils.wrap(singleSetWidth * loopEndMultiplier, loopStart);
    };

    const getProgressInLoop = (): number => {
      if (!singleSetWidth) return 0;
      const min = singleSetWidth * loopEndMultiplier;
      const range = loopStart - min;
      if (!range) return 0;
      let wrapped = x;
      while (wrapped < min) wrapped += range;
      while (wrapped > loopStart) wrapped -= range;
      return (wrapped - min) / range;
    };

    const setProgressInLoop = (progress: number): void => {
      if (!singleSetWidth) return;
      const min = singleSetWidth * loopEndMultiplier;
      x = wrapValue(min + (loopStart - min) * progress);
      setX(x);
      if (drag) fijarX(drag, x);
    };

    const firstSet = (): HTMLElement[] => {
      const children = Array.from(track.children) as HTMLElement[];
      return children.slice(0, Math.floor(children.length / repeatCount));
    };

    const measure = (): void => {
      const items = firstSet();
      if (!items.length) return;
      const prevProgress = getProgressInLoop();
      const widths = items.reduce((sum, child) => sum + child.getBoundingClientRect().width, 0);
      singleSetWidth = widths + getGap() * Math.max(0, items.length - 1);
      buildWrap();
      if (!Number.isFinite(prevProgress)) {
        x = wrapValue(initialOffset);
        setX(x);
      } else {
        setProgressInLoop(prevProgress);
      }
    };

    const scheduleMeasure = (): void => {
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(measure);
    };

    const update = (): void => {
      if (!isDragging) {
        // Con "Pausar movimiento" deja de avanzar sola, pero se sigue arrastrando con inercia.
        if (!movimientoPausado()) x -= speed;
        x += throwVelocity;
        throwVelocity *= throwFriction;
        if (Math.abs(throwVelocity) < 0.01) throwVelocity = 0;
      }
      x = wrapValue(x);
      setX(x);
    };

    measure();

    drag = Draggable.create(track, {
      type: 'x',
      allowContextMenu: true,
      dragClickables: true,
      onPress(this: Draggable) {
        isDragging = true;
        throwVelocity = 0;
        fijarX(this, x);
        lastDragX = this.x;
        lastDragTime = performance.now();
      },
      onDrag(this: Draggable) {
        const now = performance.now();
        const dx = this.x - lastDragX;
        const dt = now - lastDragTime;
        x = wrapValue(this.x);
        setX(x);
        fijarX(this, x);
        if (dt > 0) {
          const sampledVelocity = (dx / dt) * 36.67;
          throwVelocity = gsap.utils.clamp(-maxThrowVelocity, maxThrowVelocity, sampledVelocity * throwMultiplier);
        }
        lastDragX = this.x;
        lastDragTime = now;
      },
      onRelease() {
        isDragging = false;
      },
    })[0] ?? null;

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      x = wrapValue(x + (event.key === 'ArrowLeft' ? 1 : -1) * root.clientWidth * 0.35);
      throwVelocity = 0;
      setX(x);
    };
    root.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', scheduleMeasure);

    const trackObserver = new ResizeObserver(scheduleMeasure);
    trackObserver.observe(track);
    observers.push(trackObserver);
    const imgs: HTMLImageElement[] = [];
    firstSet().forEach((child) => {
      const ro = new ResizeObserver(scheduleMeasure);
      ro.observe(child);
      observers.push(ro);
      child.querySelectorAll('img').forEach((img) => {
        if (!img.complete) {
          img.addEventListener('load', scheduleMeasure);
          imgs.push(img);
        }
      });
    });

    gsap.ticker.add(update);

    return () => {
      root.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', scheduleMeasure);
      gsap.ticker.remove(update);
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      observers.forEach((observer) => observer.disconnect());
      imgs.forEach((img) => img.removeEventListener('load', scheduleMeasure));
      drag?.kill();
      drag = null;
    };
  });
}

// Píldora "Desliza para ver más": entra cuando la galería ya se ve, se queda unos segundos y sale.
// Si la persona empieza a arrastrar (o a moverla con el teclado) antes, sale de inmediato.
// Con movimiento reducido solo aparece y desaparece, sin desplazarse.
const PISTA_SEGUNDOS = 3;

function mostrarPista(root: HTMLElement, pista: HTMLElement): void {
  const quieto = movimientoReducido();
  let estado: 'espera' | 'visible' | 'fuera' = 'espera';
  let salidaPendiente: gsap.core.Tween | null = null;

  const salir = (): void => {
    if (estado === 'fuera') return;
    const estabaVisible = estado === 'visible';
    estado = 'fuera';
    salidaPendiente?.kill();
    observador.disconnect();
    quitarEscuchas();
    if (!estabaVisible) return;
    gsap.killTweensOf(pista);
    gsap.to(pista, quieto
      ? { autoAlpha: 0, duration: 0.3, ease: 'power1.out' }
      : { autoAlpha: 0, yPercent: 50, scale: 0.85, duration: 0.45, ease: 'power3.in' });
  };

  const entrar = (): void => {
    estado = 'visible';
    gsap.fromTo(pista, quieto ? { autoAlpha: 0 } : { autoAlpha: 0, yPercent: 60, scale: 0.7 }, quieto
      ? { autoAlpha: 1, duration: 0.3, ease: 'power1.out' }
      : { autoAlpha: 1, yPercent: 0, scale: 1, duration: 0.6, ease: 'back.out(3)' });
    salidaPendiente = gsap.delayedCall(PISTA_SEGUNDOS + 0.6, salir);
  };

  // Ya interactuó: la pista sobra.
  const alInteractuar = (): void => salir();
  const alTeclear = (e: KeyboardEvent): void => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') salir();
  };
  root.addEventListener('pointerdown', alInteractuar);
  root.addEventListener('keydown', alTeclear);
  root.addEventListener('scroll', alInteractuar, { passive: true });
  const quitarEscuchas = (): void => {
    root.removeEventListener('pointerdown', alInteractuar);
    root.removeEventListener('keydown', alTeclear);
    root.removeEventListener('scroll', alInteractuar);
  };

  // Entra cuando más de la mitad de la galería está en pantalla (y la carga ya terminó).
  const html = document.documentElement;
  const observador = new IntersectionObserver((entradas) => {
    if (!entradas.some((e) => e.isIntersecting) || estado !== 'espera') return;
    observador.disconnect();
    if (!html.classList.contains('cargando')) return entrar();
    // Si se recargó con la galería en pantalla, espera a que se quite la pantalla de carga.
    const fin = new MutationObserver(() => {
      if (html.classList.contains('cargando')) return;
      fin.disconnect();
      if (estado === 'espera') entrar();
    });
    fin.observe(html, { attributes: true, attributeFilter: ['class'] });
  }, { threshold: 0.6 });
  observador.observe(root);
}
