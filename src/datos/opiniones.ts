// Reseñas reales de clientes (de Instagram o WhatsApp, con su permiso).
// "foto" es opcional: archivo dentro de src/assets/opiniones/; si no hay, se muestran las iniciales.
// Se muestran en dos filas que avanzan en sentidos opuestos; con 8 o más se reparten entre las dos.

export interface Opinion {
  texto: string;
  nombre: string;
  evento: string;
  foto?: string;
}

export const opiniones: Opinion[] = [
  { texto: '[Reseña de un cliente, de Instagram o WhatsApp]', nombre: '[Nombre]', evento: '[Tipo de evento]', foto: 'opiniones/cliente-1' },
  { texto: '[Reseña de un cliente, de Instagram o WhatsApp]', nombre: '[Nombre]', evento: '[Tipo de evento]', foto: 'opiniones/cliente-2' },
  { texto: '[Reseña de un cliente, de Instagram o WhatsApp]', nombre: '[Nombre]', evento: '[Tipo de evento]', foto: 'opiniones/cliente-3' },
];
