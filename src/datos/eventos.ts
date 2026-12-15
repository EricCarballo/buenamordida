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
  { nombre: 'Bodas', detalle: 'Para la recepción', foto: 'eventos/boda', alt: 'Ilustración de la mascota de Buena Mordida de traje, con un vasito, en la barra de snacks de una boda', paraMensaje: 'mi boda' },
  { nombre: 'XV años', detalle: 'Para la fiesta', foto: 'eventos/xv', alt: 'Ilustración de la mascota de Buena Mordida con vestido y corona de XV años, junto a la barra de snacks', paraMensaje: 'unos XV años' },
  { nombre: 'Cumpleaños', detalle: 'Infantiles y adultos', foto: 'eventos/cumpleanos', alt: 'Ilustración de la mascota de Buena Mordida con gorro de fiesta frente a su barra de snacks de cumpleaños', paraMensaje: 'un cumpleaños' },
  { nombre: 'Bautizos y baby shower', detalle: 'Reuniones familiares', foto: 'eventos/bautizo', alt: 'Ilustración de la mascota de Buena Mordida con moño, en la mesa de dulces de un bautizo o baby shower', paraMensaje: 'un bautizo o baby shower' },
  { nombre: 'Graduaciones', detalle: 'Para celebrar en grande', foto: 'eventos/graduacion', alt: 'Ilustración de la mascota de Buena Mordida con toga y birrete, junto a la barra de snacks de una graduación', paraMensaje: 'una graduación' },
  { nombre: 'Empresas', detalle: 'Eventos y posadas', foto: 'eventos/empresa', alt: 'Ilustración de la mascota de Buena Mordida de traje y corbata, en la barra de snacks de un evento de empresa', paraMensaje: 'un evento de empresa' },
];

export const nombresEventos = eventos.map((e) => e.nombre);
