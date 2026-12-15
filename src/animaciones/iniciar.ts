// Punto de entrada de todas las animaciones. Cada efecto vive en su propio archivo.
import { ScrollTrigger, movimientoReducido } from './gsap';
import { iniciarScrollSuave } from './scroll-suave';
import { correrCarga } from './carga';
import { prepararPortada } from './portada';
import { iniciarCintaCurva } from './cinta-curva';
import { iniciarFraseColor } from './frase-color';
import { iniciarGaleria } from './galeria';
import { iniciarVentanas } from './ventanas';
import { iniciarLineaMenu } from './linea-menu';
import { iniciarCabecera, iniciarFondoCabecera } from './cabecera';
import { iniciarCierre } from './cierre';
import { iniciarVideosDiferidos } from './videos';
import { iniciarOpiniones } from './opiniones';
import { iniciarBotonesMovimiento } from './movimiento';

function iniciar(): void {
  iniciarBotonesMovimiento();
  iniciarVideosDiferidos();
  iniciarFondoCabecera();
  // La galería se arrastra y las reseñas se pausan fuera de pantalla: van también con movimiento reducido.
  iniciarGaleria();
  iniciarOpiniones();

  // Con movimiento reducido: sin pantalla de carga, sin scroll suave y sin animaciones.
  if (movimientoReducido()) {
    document.documentElement.classList.remove('cargando');
    return;
  }

  const lenis = iniciarScrollSuave();
  const entrarPortada = prepararPortada();
  iniciarCintaCurva();
  iniciarFraseColor();
  iniciarVentanas();
  iniciarLineaMenu();
  iniciarCabecera();
  iniciarCierre();

  let entro = false;
  const revelar = () => {
    if (entro) return;
    entro = true;
    entrarPortada();
  };
  document.addEventListener('bm:revelar', revelar, { once: true });

  lenis.stop();
  correrCarga().then(() => {
    revelar();
    lenis.start();
    ScrollTrigger.refresh();
  });

  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar, { once: true });
else iniciar();
