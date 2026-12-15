// Las tiras de reseñas (Marquee de Magic UI, MIT) se pausan mientras están fuera de la pantalla,
// como en el componente original. La animación misma es CSS (componentes/secciones/Opiniones.astro).
export function iniciarOpiniones(): void {
  const marquesinas = document.querySelectorAll<HTMLElement>('[data-marquesina]');
  if (!marquesinas.length) return;
  const observador = new IntersectionObserver((entradas) => {
    entradas.forEach(({ target, isIntersecting }) => target.toggleAttribute('data-pausada', !isIntersecting));
  });
  marquesinas.forEach((m) => observador.observe(m));
}
