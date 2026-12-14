// La cabecera se esconde al bajar y regresa al subir.
import { ScrollTrigger } from './gsap';

export function iniciarCabecera(): void {
  const cabecera = document.querySelector<HTMLElement>('[data-cabecera]');
  if (!cabecera) return;
  ScrollTrigger.create({
    start: 'top -120',
    onUpdate: (st) => cabecera.classList.toggle('oculta', st.direction === 1 && st.scroll() > 400),
  });
  cabecera.addEventListener('focusin', () => cabecera.classList.remove('oculta'));
}

// Fuera de la portada la cabecera lleva fondo crema para no encimarse con el texto.
// Va aparte de GSAP para que también funcione con movimiento reducido.
export function iniciarFondoCabecera(): void {
  const cabecera = document.querySelector<HTMLElement>('[data-cabecera]');
  if (!cabecera) return;
  const revisar = () => cabecera.classList.toggle('con-fondo', window.scrollY > 80);
  window.addEventListener('scroll', revisar, { passive: true });
  revisar();
}
