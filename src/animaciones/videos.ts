// Los videos se descargan solo cuando están por entrar en pantalla y se pausan al salir.
export function iniciarVideosDiferidos(): void {
  const videos = document.querySelectorAll<HTMLVideoElement>('video[data-video-diferido]');
  if (!videos.length) return;
  const observador = new IntersectionObserver((entradas) => {
    entradas.forEach(({ target, isIntersecting }) => {
      const video = target as HTMLVideoElement;
      if (isIntersecting) {
        if (!video.dataset.cargado) {
          video.querySelectorAll<HTMLSourceElement>('source[data-src]').forEach((s) => (s.src = s.dataset.src ?? ''));
          video.load();
          video.dataset.cargado = 'si';
        }
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
  }, { rootMargin: '200px 0px' });
  videos.forEach((v) => observador.observe(v));
}
