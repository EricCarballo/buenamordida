// Preguntas frecuentes. Mientras una respuesta esté entre [corchetes] no se manda a Google
// como dato estructurado (ver componentes/seo/DatosEstructurados.astro).

export interface Pregunta {
  pregunta: string;
  respuesta: string;
}

export const preguntas: Pregunta[] = [
  { pregunta: '¿Con cuánto tiempo hay que agendar?', respuesta: '[Respuesta]' },
  { pregunta: '¿Para cuántos invitados alcanza la barra?', respuesta: '[Respuesta]' },
  { pregunta: '¿Van a eventos fuera de Navojoa?', respuesta: '[Respuesta]' },
  { pregunta: '¿Qué incluye el servicio?', respuesta: '[Respuesta]' },
  { pregunta: '¿Cómo aparto la fecha?', respuesta: '[Respuesta]' },
];

export const esPendiente = (texto: string) => /^\s*\[.*\]\s*$/.test(texto);
