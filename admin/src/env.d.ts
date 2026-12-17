/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    sesion: import('./servidor/sesiones').SesionActual | null;
    ip: string;
    userAgent: string;
    /** Token CSRF de la página de login (antes de tener sesión). */
    csrfLogin: string;
    /** Solo en la vista previa: lo que leen los componentes de la landing. */
    landing: import('../../contenido/landing').DatosLanding;
  }
}
