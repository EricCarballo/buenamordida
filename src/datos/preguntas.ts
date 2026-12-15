// Preguntas frecuentes. Mientras una respuesta esté entre [corchetes] no se manda a Google
// como dato estructurado (ver componentes/seo/DatosEstructurados.astro).

export interface Pregunta {
  pregunta: string;
  respuesta: string;
}

export const preguntas: Pregunta[] = [
  { pregunta: '¿Con cuánto tiempo hay que agendar?', respuesta: '1 Día de anticipación.' },
  { pregunta: '¿Para cuántos invitados alcanza la barra?', respuesta: 'Hasta agotar los vasos contratados.' },
  { pregunta: '¿Van a eventos fuera de Navojoa?', respuesta: 'Por el momento solamente en eventos dentro de la ciudad.' },
  { pregunta: '¿Qué incluye el servicio?', respuesta: 'Mesa llena de toppings, vasos exactos contrados en el servicio, cucharas, servilleras, salsas, complementos, etc.' },
  { pregunta: '¿Cómo aparto la fecha?', respuesta: 'Mediante transferencia o efectivo con 300 pesos se pueden apartar fechas' },
  { pregunta: '¿Qué pasa si sobran vasos?', respuesta: 'Si sobran vasos se preparan y se dejan a la persona que contrato el servicio, nosotros no nos quedamos con ningún vaso' },
];

export const esPendiente = (texto: string) => /^\s*\[.*\]\s*$/.test(texto);
