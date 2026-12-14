// Tipos de evento. "foto" es el nombre del archivo (sin extensión) dentro de src/assets/eventos/.

export interface TipoEvento {
  nombre: string;
  detalle: string;
  foto: string;
  alt: string;
  /** Cómo se dice en el mensaje de WhatsApp: "quiero cotizar la barra para ___". */
  paraMensaje: string;
}

export const eventos: TipoEvento[] = [
  { nombre: 'Bodas', detalle: 'Para la recepción', foto: 'eventos/boda', alt: 'Barra de snacks de Buena Mordida montada en una boda', paraMensaje: 'mi boda' },
  { nombre: 'XV años', detalle: 'Para la fiesta', foto: 'eventos/xv', alt: 'Barra de snacks de Buena Mordida en una fiesta de XV años', paraMensaje: 'unos XV años' },
  { nombre: 'Cumpleaños', detalle: 'Infantiles y adultos', foto: 'eventos/cumpleanos', alt: 'Barra de snacks de Buena Mordida en un cumpleaños', paraMensaje: 'un cumpleaños' },
  { nombre: 'Bautizos y baby shower', detalle: 'Reuniones familiares', foto: 'eventos/bautizo', alt: 'Barra de snacks de Buena Mordida en un bautizo', paraMensaje: 'un bautizo o baby shower' },
  { nombre: 'Graduaciones', detalle: 'Para celebrar en grande', foto: 'eventos/graduacion', alt: 'Barra de snacks de Buena Mordida en una graduación', paraMensaje: 'una graduación' },
  { nombre: 'Empresas', detalle: 'Eventos y posadas', foto: 'eventos/empresa', alt: 'Barra de snacks de Buena Mordida en un evento de empresa', paraMensaje: 'un evento de empresa' },
];

export const nombresEventos = eventos.map((e) => e.nombre);
