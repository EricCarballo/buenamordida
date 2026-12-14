// El menú de vasitos. Reemplaza los textos entre [corchetes] antes de publicar.
// "foto" es el archivo dentro de src/assets/vasitos/ (de preferencia PNG sin fondo).

export interface Vasito {
  nombre: string;
  lleva: string;
  foto: string;
}

export const vasitos: Vasito[] = [
  { nombre: '[Vasito uno]', lleva: '[Qué lleva el vasito 1]', foto: 'vasitos/vasito-1' },
  { nombre: '[Vasito dos]', lleva: '[Qué lleva el vasito 2]', foto: 'vasitos/vasito-2' },
  { nombre: '[Vasito tres]', lleva: '[Qué lleva el vasito 3]', foto: 'vasitos/vasito-3' },
  { nombre: '[Vasito cuatro]', lleva: '[Qué lleva el vasito 4]', foto: 'vasitos/vasito-4' },
];
