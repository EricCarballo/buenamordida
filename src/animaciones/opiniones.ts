// Las tiras de reseñas (Marquee de Magic UI, MIT) se pausan mientras están fuera de la pantalla,
// como en el componente original. La animación misma es CSS (componentes/secciones/Opiniones.astro).
// Quietas (con "reducir movimiento" o "Pausar movimiento") cada fila se desliza a mano: entonces
// recibe foco con el teclado para moverla con las flechas (WCAG 2.1.1).
import { movimientoPausado } from './movimiento';

export function iniciarOpiniones(): void {
  const marquesinas = document.querySelectorAll<HTMLElement>('[data-marquesina]');
  if (!marquesinas.length) return;
  const observador = new IntersectionObserver((entradas) => {
    entradas.forEach(({ target, isIntersecting }) => target.toggleAttribute('data-pausada', !isIntersecting));
  });
  marquesinas.forEach((m) => observador.observe(m));

  const reducido = window.matchMedia('(prefers-reduced-motion: reduce)');
  const actualizar = (): void => {
    const quietas = reducido.matches || movimientoPausado();
    marquesinas.forEach((m, i) => {
      if (quietas) {
        m.tabIndex = 0;
        m.setAttribute('role', 'region');
        m.setAttribute('aria-label', `Reseñas, fila ${i + 1} de ${marquesinas.length}. Desliza o usa las flechas para ver más.`);
      } else {
        m.removeAttribute('tabindex');
        m.removeAttribute('role');
        m.removeAttribute('aria-label');
      }
    });
  };
  actualizar();
  reducido.addEventListener('change', actualizar);
  document.addEventListener('bm:movimiento', actualizar);
}
