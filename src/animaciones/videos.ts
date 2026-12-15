// Los videos se descargan solo cuando están por entrar en pantalla y se pausan al salir.
// No corren con "reducir movimiento" ni mientras el botón "Pausar movimiento" esté activo.
import { movimientoPausado } from './movimiento';

export function iniciarVideosDiferidos(): void {
  const videos = document.querySelectorAll<HTMLVideoElement>('video[data-video-diferido]');
  if (!videos.length) return;
  const visibles = new Set<HTMLVideoElement>();
  const puedeCorrer = () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches && !movimientoPausado();
  const observador = new IntersectionObserver((entradas) => {
    entradas.forEach(({ target, isIntersecting }) => {
      const video = target as HTMLVideoElement;
      if (isIntersecting) {
        visibles.add(video);
        if (!video.dataset.cargado) {
          video.querySelectorAll<HTMLSourceElement>('source[data-src]').forEach((s) => (s.src = s.dataset.src ?? ''));
          video.load();
          video.dataset.cargado = 'si';
        }
        if (puedeCorrer()) video.play().catch(() => {});
      } else {
        visibles.delete(video);
        video.pause();
      }
    });
  }, { rootMargin: '200px 0px' });
  videos.forEach((v) => observador.observe(v));

  document.addEventListener('bm:movimiento', () => {
    if (puedeCorrer()) visibles.forEach((v) => v.play().catch(() => {}));
    else videos.forEach((v) => v.pause());
  });
}
