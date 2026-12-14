// Datos del negocio. Se usan en la página, en los metadatos y en los datos estructurados para Google.

export const negocio = {
  nombre: 'Buena Mordida',
  lema: 'Ponle sabor a tu fiesta, mordida a mordida.',
  descripcion: 'Barra de snacks para eventos en Navojoa, Sonora: bodas, XV años, cumpleaños, bautizos, graduaciones y eventos de empresa.',
  ciudad: 'Navojoa',
  estado: 'Sonora',
  pais: 'MX',
  telefono: '642 107 6638',
  telefonoInternacional: '+526421076638',
  whatsapp: '526421076638',
  instagram: 'https://www.instagram.com/snack.buenamordida',
  instagramUsuario: '@snack.buenamordida',
} as const;

const mensajeBase = 'Hola Buena Mordida, quiero cotizar la barra de snacks para mi evento.';

/** Enlace a WhatsApp con un mensaje ya escrito. */
export function enlaceWhatsApp(mensaje: string = mensajeBase): string {
  return `https://wa.me/${negocio.whatsapp}?text=${encodeURIComponent(mensaje)}`;
}

/** Mensaje para cotizar un tipo de evento concreto. */
export function mensajeEvento(evento: string): string {
  return `Hola Buena Mordida, quiero cotizar la barra de snacks para ${evento}.`;
}
