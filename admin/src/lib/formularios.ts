// Formularios del contenido: qué campos tiene cada documento, cómo se llaman y cómo se leen del
// envío. Los nombres de los campos son rutas ("elementos.2.nombre"), así el formulario funciona
// sin JavaScript: agregar, quitar y mover elementos son botones de envío normales.
// La validación de verdad la hace el esquema compartido (contenido/esquema.ts) al guardar.
import { idDe, type ClaveDocumento } from '../../../contenido/esquema';

export type Campo =
  | { tipo: 'linea'; clave: string; etiqueta: string; ayuda?: string; max: number; teclado?: 'text' | 'numeric' | 'email' | 'tel' | 'url' }
  | { tipo: 'texto'; clave: string; etiqueta: string; ayuda?: string; max: number; filas?: number }
  /** Texto con renglones: cada salto de línea se ve como un salto en la página. */
  | { tipo: 'renglones'; clave: string; etiqueta: string; ayuda?: string; max: number; renglones: number }
  /** Texto con formato sencillo (negritas, listas, enlaces). */
  | { tipo: 'rico'; clave: string; etiqueta: string; ayuda?: string; max: number; filas?: number; enLinea?: boolean }
  | { tipo: 'casilla'; clave: string; etiqueta: string; ayuda?: string }
  | { tipo: 'foto'; clave: string; etiqueta: string; ayuda?: string; opcional?: boolean }
  /** Foto o video: guarda también el tipo ("foto" | "video") en `claveTipo`. */
  | { tipo: 'medio'; clave: string; claveTipo: string; etiqueta: string; ayuda?: string }
  | { tipo: 'grupo'; clave: string; etiqueta: string; campos: Campo[] }
  /** Varios textos cortos de cantidad fija (las píldoras). */
  | { tipo: 'textos'; clave: string; etiqueta: string; ayuda?: string; cantidad: number; max: number }
  | { tipo: 'lista'; clave: string; etiqueta: string; ayuda?: string; singular: string; resumen: string; min: number; max: number; campos: Campo[]; nuevo: Record<string, unknown> };

export type CampoLista = Extract<Campo, { tipo: 'lista' }>;

export interface Formulario {
  titulo: string;
  descripcion: string;
  grupo: (typeof GRUPOS)[number];
  /** Página de la landing donde se ve (para la vista previa). */
  pagina: string;
  campos: Campo[];
}

export const GRUPOS = ['Negocio', 'Página de inicio', 'Legal'] as const;

const etiqueta: Campo = { tipo: 'linea', clave: 'etiqueta', etiqueta: 'Etiqueta (texto chico arriba del título)', max: 60 };
const tituloSeccion = (max = 40): Campo => ({ tipo: 'renglones', clave: 'titulo', etiqueta: 'Título de la sección', ayuda: 'Cada renglón se ve en su propia línea.', max, renglones: 2 });
const alt: Campo = { tipo: 'linea', clave: 'alt', etiqueta: 'Descripción de la imagen', ayuda: 'Para quien no puede verla (lectores de pantalla y Google). Di qué se ve, sin empezar con "foto de".', max: 250 };

/** Guía del formato de los textos largos (se muestra junto a esos campos). */
export const AYUDA_FORMATO: readonly (readonly [string, string])[] = [
  ['**negritas**', 'negritas'],
  ['`codigo`', 'texto en clave, como el nombre de una cookie'],
  ['[texto](https://…)', 'enlace; también sirve /aviso-de-privacidad, mailto:correo o tel:número'],
  ['[texto](whatsapp)', 'enlace a WhatsApp con el mensaje general'],
  ['[texto](#configurar-cookies)', 'botón que abre la configuración de cookies'],
  ['{negocio} {responsable} {correo} {domicilio} {telefono} {ciudad} {estado} {jurisdiccion} {sitio}', 'se cambian por los datos de "Negocio" y "Datos legales"'],
  ['### Subtítulo', 'subtítulo dentro del apartado'],
  ['- elemento', 'lista con viñetas (1. para numerada)'],
  ['> texto', 'nota resaltada'],
  ['[[tabla-cookies]]', 'la tabla de cookies (solo en la Política de cookies)'],
];

const paginaLegal = (titulo: string, descripcion: string, pagina: string, extra: Campo[] = []): Formulario => ({
  titulo,
  descripcion,
  grupo: 'Legal',
  pagina,
  campos: [
    { tipo: 'linea', clave: 'titulo', etiqueta: 'Título de la página', max: 60 },
    { tipo: 'linea', clave: 'descripcion', etiqueta: 'Descripción para Google', ayuda: 'Una o dos frases, hasta 170 caracteres.', max: 170 },
    { tipo: 'rico', clave: 'introduccion', etiqueta: 'Introducción (opcional)', ayuda: 'Texto antes del primer apartado.', max: 4000, filas: 4 },
    {
      tipo: 'lista', clave: 'apartados', etiqueta: 'Apartados', singular: 'apartado', resumen: 'titulo', min: 1, max: 30,
      ayuda: 'Cada apartado sale en el índice de la página.',
      nuevo: { id: '', titulo: '', cuerpo: '' },
      campos: [
        { tipo: 'linea', clave: 'titulo', etiqueta: 'Título del apartado', max: 120 },
        { tipo: 'linea', clave: 'id', etiqueta: 'Ancla del enlace', ayuda: 'Minúsculas, números y guiones (p. ej. derechos-arco). Vacía, se arma con el título. Si la cambias, los enlaces que ya apunten aquí dejan de funcionar.', max: 40 },
        { tipo: 'rico', clave: 'cuerpo', etiqueta: 'Texto', ayuda: 'Separa los párrafos con una línea en blanco.', max: 12000, filas: 10 },
      ],
    },
    ...extra,
  ],
});

export const FORMULARIOS: Record<ClaveDocumento, Formulario> = {
  negocio: {
    titulo: 'Negocio',
    descripcion: 'Nombre, ciudad, WhatsApp, Instagram y los mensajes que llegan por WhatsApp.',
    grupo: 'Negocio',
    pagina: '/',
    campos: [
      { tipo: 'linea', clave: 'nombre', etiqueta: 'Nombre del negocio', max: 60 },
      { tipo: 'linea', clave: 'lema', etiqueta: 'Lema', max: 140 },
      { tipo: 'linea', clave: 'descripcion', etiqueta: 'Descripción corta', ayuda: 'La usa Google para describir el negocio.', max: 300 },
      { tipo: 'linea', clave: 'ciudad', etiqueta: 'Ciudad', max: 60 },
      { tipo: 'linea', clave: 'estado', etiqueta: 'Estado', max: 60 },
      { tipo: 'linea', clave: 'telefono', etiqueta: 'Teléfono (como se muestra)', ayuda: 'P. ej. 642 107 6638.', max: 30, teclado: 'tel' },
      { tipo: 'linea', clave: 'whatsapp', etiqueta: 'Número de WhatsApp', ayuda: 'Con clave de país y sin espacios: 52 y los 10 dígitos, p. ej. 526421076638.', max: 15, teclado: 'numeric' },
      { tipo: 'linea', clave: 'instagram', etiqueta: 'Enlace de Instagram', ayuda: 'https://www.instagram.com/tu-cuenta', max: 200, teclado: 'url' },
      { tipo: 'linea', clave: 'instagramUsuario', etiqueta: 'Usuario de Instagram', ayuda: 'Con @ al principio.', max: 60 },
      { tipo: 'linea', clave: 'mensajeWhatsApp', etiqueta: 'Mensaje general de WhatsApp', ayuda: 'Lo que ya viene escrito cuando alguien toca "Agenda tu fecha".', max: 300 },
      { tipo: 'linea', clave: 'mensajeEvento', etiqueta: 'Mensaje al elegir un evento', ayuda: '{evento} se cambia por el evento elegido, p. ej. "una boda".', max: 300 },
      { tipo: 'linea', clave: 'mensajePaquete', etiqueta: 'Mensaje al elegir un paquete', ayuda: '{paquete} se cambia por el nombre del paquete.', max: 300 },
      { tipo: 'linea', clave: 'firma', etiqueta: 'Firma del pie de página', max: 140 },
    ],
  },
  inicio: {
    titulo: 'Google y redes',
    descripcion: 'Título y descripción de la página de inicio en Google y al compartirla.',
    grupo: 'Negocio',
    pagina: '/',
    campos: [
      { tipo: 'linea', clave: 'tituloSeo', etiqueta: 'Título en Google', ayuda: 'Hasta 70 caracteres, con lo más importante al principio.', max: 70 },
      { tipo: 'linea', clave: 'descripcionSeo', etiqueta: 'Descripción en Google', ayuda: 'Hasta 170 caracteres.', max: 170 },
    ],
  },
  cabecera: {
    titulo: 'Barra de arriba',
    descripcion: 'Los botones de la barra fija y el texto del lugar.',
    grupo: 'Negocio',
    pagina: '/',
    campos: [
      { tipo: 'linea', clave: 'enlaceEventos', etiqueta: 'Botón de eventos', max: 20 },
      { tipo: 'linea', clave: 'enlaceMenu', etiqueta: 'Botón del menú', max: 20 },
      { tipo: 'linea', clave: 'enlacePrecios', etiqueta: 'Botón de precios', max: 20 },
      { tipo: 'renglones', clave: 'lugar', etiqueta: 'Lugar', ayuda: 'Dos renglones como máximo.', max: 80, renglones: 2 },
      { tipo: 'linea', clave: 'boton', etiqueta: 'Botón de WhatsApp', max: 24 },
    ],
  },
  portada: {
    titulo: 'Portada',
    descripcion: 'El título grande, las píldoras y los dos vasitos de la primera pantalla.',
    grupo: 'Página de inicio',
    pagina: '/',
    campos: [
      { tipo: 'linea', clave: 'titulo1', etiqueta: 'Título, primera línea', max: 30 },
      { tipo: 'linea', clave: 'titulo2', etiqueta: 'Título, segunda línea', max: 30 },
      { tipo: 'linea', clave: 'paraLectores', etiqueta: 'Frase para lectores de pantalla', ayuda: 'No se ve: la oyen quienes usan lector de pantalla, en lugar del título con imágenes.', max: 160 },
      { tipo: 'textos', clave: 'pildoras', etiqueta: 'Píldoras', cantidad: 3, max: 40 },
      { tipo: 'linea', clave: 'altMascota', etiqueta: 'Descripción de la mascota', max: 250 },
      { tipo: 'grupo', clave: 'vasitoIzquierdo', etiqueta: 'Vasito de la izquierda', campos: [{ tipo: 'foto', clave: 'foto', etiqueta: 'Foto' }, alt] },
      { tipo: 'grupo', clave: 'vasitoDerecho', etiqueta: 'Vasito de la derecha', campos: [{ tipo: 'foto', clave: 'foto', etiqueta: 'Foto' }, alt] },
    ],
  },
  porque: {
    titulo: 'Por qué nosotros',
    descripcion: 'La frase grande con la línea dibujada.',
    grupo: 'Página de inicio',
    pagina: '/',
    campos: [
      etiqueta,
      { tipo: 'linea', clave: 'frase', etiqueta: 'Frase', max: 240 },
      { tipo: 'textos', clave: 'pildoras', etiqueta: 'Píldoras', cantidad: 2, max: 30 },
    ],
  },
  galeria: {
    titulo: 'Galería',
    descripcion: 'Las fotos y los videos de la banda que se mueve.',
    grupo: 'Página de inicio',
    pagina: '/',
    campos: [
      { tipo: 'linea', clave: 'pista', etiqueta: 'Texto de la pista', max: 40 },
      {
        tipo: 'lista', clave: 'elementos', etiqueta: 'Fotos y videos', singular: 'foto o video', resumen: 'alt', min: 2, max: 24,
        nuevo: { tipo: 'foto', archivo: '', alt: '' },
        campos: [{ tipo: 'medio', clave: 'archivo', claveTipo: 'tipo', etiqueta: 'Archivo' }, alt],
      },
    ],
  },
  eventos: {
    titulo: 'Eventos',
    descripcion: 'Las tarjetas de bodas, XV años, cumpleaños y demás.',
    grupo: 'Página de inicio',
    pagina: '/',
    campos: [
      etiqueta,
      tituloSeccion(),
      {
        tipo: 'lista', clave: 'elementos', etiqueta: 'Eventos', singular: 'evento', resumen: 'nombre', min: 1, max: 12,
        nuevo: { nombre: '', detalle: '', foto: '', alt: '', paraMensaje: '' },
        campos: [
          { tipo: 'linea', clave: 'nombre', etiqueta: 'Nombre', max: 40 },
          { tipo: 'linea', clave: 'detalle', etiqueta: 'Detalle', max: 60 },
          { tipo: 'foto', clave: 'foto', etiqueta: 'Ilustración' },
          alt,
          { tipo: 'linea', clave: 'paraMensaje', etiqueta: 'Cómo se dice en el mensaje', ayuda: 'Va en el mensaje de WhatsApp, p. ej. "una boda".', max: 60 },
        ],
      },
      { tipo: 'linea', clave: 'frase', etiqueta: 'Frase de abajo', max: 120 },
      { tipo: 'renglones', clave: 'detalle', etiqueta: 'Detalle de abajo', max: 120, renglones: 4 },
      { tipo: 'linea', clave: 'boton', etiqueta: 'Botón', max: 30 },
    ],
  },
  menu: {
    titulo: 'Menú',
    descripcion: 'Los vasitos preparados y lo que lleva cada uno.',
    grupo: 'Página de inicio',
    pagina: '/',
    campos: [
      etiqueta,
      tituloSeccion(),
      {
        tipo: 'lista', clave: 'elementos', etiqueta: 'Vasitos', singular: 'vasito', resumen: 'nombre', min: 1, max: 8,
        nuevo: { nombre: '', lleva: '', foto: '' },
        campos: [
          { tipo: 'linea', clave: 'nombre', etiqueta: 'Nombre', max: 40 },
          { tipo: 'linea', clave: 'lleva', etiqueta: 'Qué lleva', max: 200 },
          { tipo: 'foto', clave: 'foto', etiqueta: 'Foto' },
        ],
      },
    ],
  },
  opiniones: {
    titulo: 'Opiniones',
    descripcion: 'Lo que dicen los clientes. Solo opiniones reales y con su permiso.',
    grupo: 'Página de inicio',
    pagina: '/',
    campos: [
      etiqueta,
      tituloSeccion(),
      {
        tipo: 'lista', clave: 'elementos', etiqueta: 'Opiniones', singular: 'opinión', resumen: 'nombre', min: 0, max: 30,
        ayuda: 'Sin opiniones, la sección no se muestra.',
        nuevo: { texto: '', nombre: '', evento: '', foto: '' },
        campos: [
          { tipo: 'texto', clave: 'texto', etiqueta: 'Opinión', max: 400, filas: 3 },
          { tipo: 'linea', clave: 'nombre', etiqueta: 'Nombre', max: 60 },
          { tipo: 'linea', clave: 'evento', etiqueta: 'Evento', max: 60 },
          { tipo: 'foto', clave: 'foto', etiqueta: 'Foto (opcional)', opcional: true },
        ],
      },
    ],
  },
  paquetes: {
    titulo: 'Paquetes',
    descripcion: 'Precios, número de invitados y qué incluye cada paquete.',
    grupo: 'Página de inicio',
    pagina: '/',
    campos: [
      etiqueta,
      tituloSeccion(),
      { tipo: 'linea', clave: 'boton', etiqueta: 'Botón de cada paquete', max: 30 },
      {
        tipo: 'lista', clave: 'elementos', etiqueta: 'Paquetes', singular: 'paquete', resumen: 'nombre', min: 1, max: 6,
        nuevo: { nombre: '', precio: '', invitados: '', incluye: '', destacado: false },
        campos: [
          { tipo: 'linea', clave: 'nombre', etiqueta: 'Nombre', max: 60 },
          { tipo: 'linea', clave: 'precio', etiqueta: 'Precio', ayuda: 'Como se muestra, p. ej. $1,500.', max: 30 },
          { tipo: 'linea', clave: 'invitados', etiqueta: 'Invitados', max: 60 },
          { tipo: 'linea', clave: 'incluye', etiqueta: 'Qué incluye', max: 200 },
          { tipo: 'casilla', clave: 'destacado', etiqueta: 'Destacar este paquete' },
        ],
      },
    ],
  },
  preguntas: {
    titulo: 'Preguntas frecuentes',
    descripcion: 'Preguntas y respuestas. Google también las lee.',
    grupo: 'Página de inicio',
    pagina: '/',
    campos: [
      etiqueta,
      tituloSeccion(60),
      {
        tipo: 'lista', clave: 'elementos', etiqueta: 'Preguntas', singular: 'pregunta', resumen: 'pregunta', min: 1, max: 20,
        nuevo: { pregunta: '', respuesta: '' },
        campos: [
          { tipo: 'linea', clave: 'pregunta', etiqueta: 'Pregunta', max: 160 },
          { tipo: 'texto', clave: 'respuesta', etiqueta: 'Respuesta', ayuda: 'Una respuesta entre corchetes, como [Pendiente], no se muestra.', max: 800, filas: 4 },
        ],
      },
    ],
  },
  cierre: {
    titulo: 'Cierre',
    descripcion: 'La invitación final antes del pie de página.',
    grupo: 'Página de inicio',
    pagina: '/',
    campos: [
      { tipo: 'linea', clave: 'titulo', etiqueta: 'Título', max: 80 },
      { tipo: 'linea', clave: 'texto', etiqueta: 'Texto', max: 200 },
      { tipo: 'linea', clave: 'boton', etiqueta: 'Botón', max: 40 },
    ],
  },
  legal: {
    titulo: 'Datos legales',
    descripcion: 'Responsable, domicilio y contacto que usan los textos legales y el aviso de cookies.',
    grupo: 'Legal',
    pagina: '/aviso-de-privacidad',
    campos: [
      { tipo: 'linea', clave: 'responsable', etiqueta: 'Responsable (nombre o razón social)', max: 160 },
      { tipo: 'linea', clave: 'domicilio', etiqueta: 'Domicilio', max: 240 },
      { tipo: 'linea', clave: 'correo', etiqueta: 'Correo para privacidad', max: 120, teclado: 'email' },
      { tipo: 'linea', clave: 'telefono', etiqueta: 'Teléfono de contacto', max: 30, teclado: 'tel' },
      { tipo: 'linea', clave: 'jurisdiccion', etiqueta: 'Tribunales competentes', ayuda: 'P. ej. Navojoa, Sonora.', max: 120 },
      { tipo: 'linea', clave: 'fechaActualizacion', etiqueta: 'Fecha de última actualización', ayuda: 'Cámbiala cada vez que cambie un texto legal. Formato DD/MM/AAAA.', max: 30 },
      { tipo: 'rico', clave: 'avisoSimplificado', etiqueta: 'Aviso de privacidad simplificado', ayuda: 'Sale al pie de la página de inicio, en un solo párrafo.', max: 600, filas: 4, enLinea: true },
    ],
  },
  privacidad: paginaLegal('Aviso de privacidad', 'El aviso de privacidad integral: datos, finalidades y derechos ARCO.', '/aviso-de-privacidad'),
  terminos: paginaLegal('Términos y condiciones', 'Uso del sitio y condiciones de contratación.', '/terminos-y-condiciones'),
  cookies: paginaLegal('Política de cookies', 'Las categorías y la tabla de cookies. Si publicas un cambio aquí, el aviso de cookies vuelve a preguntar a todos.', '/politica-de-cookies', [
    {
      tipo: 'lista', clave: 'cookies', etiqueta: 'Tabla de cookies', singular: 'cookie', resumen: 'nombre', min: 1, max: 30,
      ayuda: 'Se muestra donde el texto diga [[tabla-cookies]]. {cookie_sesion_ga} se cambia por el nombre real de la cookie de Google Analytics.',
      nuevo: { nombre: '', tipo: 'Cookie', proveedor: '', finalidad: '', duracion: '', categoria: 'Necesaria' },
      campos: [
        { tipo: 'linea', clave: 'nombre', etiqueta: 'Nombre', max: 60 },
        { tipo: 'linea', clave: 'tipo', etiqueta: 'Tipo', ayuda: 'Cookie o Almacenamiento local.', max: 40 },
        { tipo: 'linea', clave: 'proveedor', etiqueta: 'Proveedor', max: 80 },
        { tipo: 'texto', clave: 'finalidad', etiqueta: 'Para qué sirve', max: 300, filas: 2 },
        { tipo: 'linea', clave: 'duracion', etiqueta: 'Duración', max: 120 },
        { tipo: 'linea', clave: 'categoria', etiqueta: 'Categoría', ayuda: 'Necesaria o Analítica.', max: 40 },
      ],
    },
  ]),
  accesibilidad: paginaLegal('Accesibilidad', 'El compromiso de accesibilidad y cómo reportar un problema.', '/accesibilidad'),
};

// ——— Leer el envío ———

type Datos = Record<string, unknown>;

const cadena = (f: FormData, nombre: string) => {
  const v = f.get(nombre);
  return typeof v === 'string' ? v : '';
};

/** Convierte el envío del formulario en el objeto del documento, siguiendo los campos. */
export function leerFormulario(campos: Campo[], f: FormData, prefijo = ''): Datos {
  const salida: Datos = {};
  for (const c of campos) {
    const nombre = prefijo + c.clave;
    switch (c.tipo) {
      case 'casilla':
        salida[c.clave] = f.get(nombre) === 'si';
        break;
      case 'medio': {
        // El valor viene como "foto:galeria/invitados" o "video:videos/montaje".
        const [tipo, ...resto] = cadena(f, nombre).split(':');
        salida[c.claveTipo] = tipo === 'video' ? 'video' : 'foto';
        salida[c.clave] = resto.join(':');
        break;
      }
      case 'grupo':
        salida[c.clave] = leerFormulario(c.campos, f, `${nombre}.`);
        break;
      case 'textos':
        salida[c.clave] = Array.from({ length: c.cantidad }, (_, i) => cadena(f, `${nombre}.${i}`));
        break;
      case 'lista': {
        // Nunca más elementos que el máximo (+1 para que el esquema avise), venga lo que venga.
        const n = Math.min(Math.max(Number.parseInt(cadena(f, `${nombre}.__n`), 10) || 0, 0), c.max + 1);
        salida[c.clave] = Array.from({ length: n }, (_, i) => leerFormulario(c.campos, f, `${nombre}.${i}.`));
        break;
      }
      default:
        salida[c.clave] = cadena(f, nombre);
    }
  }
  return salida;
}

/** Completa lo que se arma solo: el ancla vacía de un apartado sale de su título. */
export function completar(datos: Datos): Datos {
  const apartados = datos.apartados;
  if (Array.isArray(apartados)) {
    const usados = new Set<string>();
    for (const a of apartados as Datos[]) {
      let id = typeof a.id === 'string' && a.id.trim() ? a.id.trim() : idDe(String(a.titulo ?? ''));
      if (!a.id || !String(a.id).trim()) {
        // Sin repetir anclas dentro de la misma página.
        let n = 2;
        const base = id;
        while (usados.has(id)) id = `${base.slice(0, 37)}-${n++}`;
      }
      a.id = id;
      usados.add(id);
    }
  }
  return datos;
}

/** Botón de lista pulsado: "agregar:elementos", "quitar:elementos.2", "subir:apartados.4", "bajar:…". */
export type Operacion = { accion: 'agregar' | 'quitar' | 'subir' | 'bajar'; ruta: string[] };

export function leerOperacion(valor: string): Operacion | null {
  const m = /^(agregar|quitar|subir|bajar):([A-Za-z]+(?:\.[A-Za-z0-9]+)*)$/.exec(valor);
  return m?.[1] && m[2] ? { accion: m[1] as Operacion['accion'], ruta: m[2].split('.') } : null;
}

/** Encuentra la lista a la que apunta la ruta (sus campos y el arreglo dentro de los datos). */
function buscarLista(campos: Campo[], datos: Datos, ruta: string[]): { campo: CampoLista; lista: unknown[] } | null {
  const [clave, ...resto] = ruta;
  const c = campos.find((x) => x.clave === clave);
  if (!c || clave === undefined) return null;
  if (c.tipo === 'lista') {
    const lista = datos[clave];
    if (!Array.isArray(lista)) return null;
    if (resto.length === 0) return { campo: c, lista };
    const elemento = lista[Number(resto[0])];
    return elemento && typeof elemento === 'object' && resto.length > 1 ? buscarLista(c.campos, elemento as Datos, resto.slice(1)) : null;
  }
  if (c.tipo === 'grupo') {
    const sub = datos[clave];
    return sub && typeof sub === 'object' ? buscarLista(c.campos, sub as Datos, resto) : null;
  }
  return null;
}

/** Aplica la operación sobre los datos (sin guardar). Devuelve la ruta del elemento a enfocar. */
export function aplicarOperacion(campos: Campo[], datos: Datos, op: Operacion): string | null {
  const rutaLista = op.accion === 'agregar' ? op.ruta : op.ruta.slice(0, -1);
  const encontrada = buscarLista(campos, datos, rutaLista);
  if (!encontrada) return null;
  const { campo, lista } = encontrada;
  const base = rutaLista.join('.');
  if (op.accion === 'agregar') {
    if (lista.length >= campo.max) return null;
    lista.push(structuredClone(campo.nuevo));
    return `${base}.${lista.length - 1}`;
  }
  const i = Number(op.ruta.at(-1));
  if (!Number.isInteger(i) || i < 0 || i >= lista.length) return null;
  if (op.accion === 'quitar') {
    if (lista.length <= campo.min) return null;
    lista.splice(i, 1);
    return lista.length ? `${base}.${Math.min(i, lista.length - 1)}` : base;
  }
  const j = op.accion === 'subir' ? i - 1 : i + 1;
  if (j < 0 || j >= lista.length) return null;
  [lista[i], lista[j]] = [lista[j], lista[i]];
  return `${base}.${j}`;
}

/** Id de HTML para una ruta ("elementos.2.nombre" → "c-elementos-2-nombre"). */
export const idCampo = (ruta: string) => `c-${ruta.replace(/\./g, '-')}`;
