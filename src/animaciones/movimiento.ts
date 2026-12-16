// Botón "Pausar movimiento" (WCAG 2.2.2): detiene todo lo que se mueve solo más de 5 segundos
// (la cinta curva, la galería, las reseñas y los videos). La elección se guarda en el navegador
// y PlantillaBase la aplica antes de pintar, para que no haya ni un instante de movimiento.
const CLAVE = 'bm_movimiento';

export const movimientoPausado = (): boolean => document.documentElement.dataset.movimiento === 'pausado';

export function iniciarBotonesMovimiento(): void {
  const botones = document.querySelectorAll<HTMLButtonElement>('[data-movimiento-boton]');
  if (!botones.length) return;

  const pintar = (): void => {
    const pausado = movimientoPausado();
    botones.forEach((b) => {
      b.dataset.estado = pausado ? 'pausado' : 'activo';
      const texto = b.querySelector('[data-texto]');
      if (texto) texto.textContent = pausado ? 'Reanudar movimiento' : 'Pausar movimiento';
    });
  };

  botones.forEach((b) =>
    b.addEventListener('click', () => {
      const pausar = !movimientoPausado();
      if (pausar) document.documentElement.dataset.movimiento = 'pausado';
      else delete document.documentElement.dataset.movimiento;
      try {
        if (pausar) localStorage.setItem(CLAVE, 'pausado');
        else localStorage.removeItem(CLAVE);
      } catch {
        // Sin almacenamiento: la pausa vale solo para esta visita.
      }
      pintar();
      document.dispatchEvent(new CustomEvent('bm:movimiento', { detail: { pausado: pausar } }));
    }),
  );
  pintar();
}
