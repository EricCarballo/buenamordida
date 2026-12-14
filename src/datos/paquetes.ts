// Paquetes y precios. Reemplaza los textos entre [corchetes] antes de publicar.

export interface Paquete {
  nombre: string;
  precio: string;
  invitados: string;
  incluye: string;
  destacado?: boolean;
}

export const paquetes: Paquete[] = [
  { nombre: '[Paquete 1]', precio: '[$ Precio]', invitados: '[Número de invitados]', incluye: '[Qué incluye]' },
  { nombre: '[Paquete 2]', precio: '[$ Precio]', invitados: '[Número de invitados]', incluye: '[Qué incluye]', destacado: true },
  { nombre: '[Paquete 3]', precio: '[$ Precio]', invitados: '[Número de invitados]', incluye: '[Qué incluye]' },
];
