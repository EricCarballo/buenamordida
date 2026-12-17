// Contenido inicial: lo que mostraba la landing antes del panel. Sirve para sembrar la base de datos
// y para `astro dev` cuando no hay base. Los datos personales del responsable van como [MARCADORES]:
// los valores reales se escriben en el panel y viven solo en la base de datos.
import type { Sitio } from './esquema';

export const predeterminado: Sitio = {
  negocio: {
    nombre: 'Buena Mordida',
    lema: 'Ponle sabor a tu fiesta, mordida a mordida.',
    descripcion: 'Barra de snacks para eventos en Navojoa, Sonora: bodas, XV años, cumpleaños, bautizos, graduaciones y eventos de empresa.',
    ciudad: 'Navojoa',
    estado: 'Sonora',
    telefono: '642 107 6638',
    whatsapp: '526421076638',
    instagram: 'https://www.instagram.com/snack.buenamordida',
    instagramUsuario: '@snack.buenamordida',
    mensajeWhatsApp: 'Hola Buena Mordida, quiero cotizar la barra de snacks para mi evento.',
    mensajeEvento: 'Hola Buena Mordida, quiero cotizar la barra de snacks para {evento}.',
    mensajePaquete: 'Hola Buena Mordida, me interesa el {paquete} para mi evento.',
    firma: 'Hecho con antojo en {ciudad}.',
  },
  inicio: {
    tituloSeo: 'Buena Mordida · Barra de snacks para eventos en Navojoa, Sonora',
    descripcionSeo: 'Barra de snacks y vasitos preparados para bodas, XV años, cumpleaños, bautizos, graduaciones y eventos de empresa en Navojoa, Sonora. Agenda por WhatsApp.',
  },
  cabecera: {
    enlaceEventos: 'Eventos',
    enlaceMenu: 'Menú',
    enlacePrecios: 'Precios',
    lugar: 'Navojoa, Sonora\nTodo tipo de eventos',
    boton: 'Agendar',
  },
  portada: {
    titulo1: 'Ponle sabor',
    titulo2: 'a tu fiesta',
    paraLectores: 'barra de snacks para eventos en Navojoa, Sonora',
    pildoras: ['Barra de snacks', 'Navojoa, Sonora', 'Todo tipo de eventos'],
    altMascota: 'Mascota de Buena Mordida caminando con un vasito preparado',
    vasitoIzquierdo: { foto: 'vasitos/vasito-portada-1', alt: 'Vasito preparado de Buena Mordida' },
    vasitoDerecho: { foto: 'vasitos/vasito-portada-2', alt: 'Otro vasito preparado de Buena Mordida' },
  },
  porque: {
    etiqueta: 'Por qué agendar con nosotros',
    frase: 'Llevamos la barra a tu evento y preparamos cada vasito con producto de calidad y buena actitud. Tú nada más disfruta tu fiesta.',
    pildoras: ['Buena actitud', 'Vasitos de calidad'],
  },
  galeria: {
    pista: 'Desliza para ver más',
    elementos: [
      { tipo: 'foto', archivo: 'barra/barra-1', alt: 'Barra de snacks de Buena Mordida montada en un evento' },
      { tipo: 'foto', archivo: 'vasitos/vasito-cerca', alt: 'Vasito preparado de Buena Mordida visto de cerca' },
      { tipo: 'video', archivo: 'videos/montaje', alt: 'Preparando vasitos en la barra de Buena Mordida durante un evento' },
      { tipo: 'foto', archivo: 'galeria/invitados', alt: 'Invitados disfrutando sus vasitos' },
      { tipo: 'video', archivo: 'barra/barra-2', alt: 'Detalle de la barra de snacks con los vasitos listos' },
    ],
  },
  eventos: {
    etiqueta: 'Tipos de eventos',
    titulo: '¿Para qué\nevento?',
    elementos: [
      { nombre: 'Bodas', detalle: 'Para la recepción', foto: 'eventos/boda', alt: 'Ilustración de la mascota de Buena Mordida de traje, con un vasito, en la barra de snacks de una boda', paraMensaje: 'mi boda' },
      { nombre: 'XV años', detalle: 'Para la fiesta', foto: 'eventos/xv', alt: 'Ilustración de la mascota de Buena Mordida con vestido y corona de XV años, junto a la barra de snacks', paraMensaje: 'unos XV años' },
      { nombre: 'Cumpleaños', detalle: 'Infantiles y adultos', foto: 'eventos/cumpleanos', alt: 'Ilustración de la mascota de Buena Mordida con gorro de fiesta frente a su barra de snacks de cumpleaños', paraMensaje: 'un cumpleaños' },
      { nombre: 'Bautizos y baby shower', detalle: 'Reuniones familiares', foto: 'eventos/bautizo', alt: 'Ilustración de la mascota de Buena Mordida con moño, en la mesa de dulces de un bautizo o baby shower', paraMensaje: 'un bautizo o baby shower' },
      { nombre: 'Graduaciones', detalle: 'Para celebrar en grande', foto: 'eventos/graduacion', alt: 'Ilustración de la mascota de Buena Mordida con toga y birrete, junto a la barra de snacks de una graduación', paraMensaje: 'una graduación' },
      { nombre: 'Empresas', detalle: 'Eventos y posadas', foto: 'eventos/empresa', alt: 'Ilustración de la mascota de Buena Mordida de traje y corbata, en la barra de snacks de un evento de empresa', paraMensaje: 'un evento de empresa' },
    ],
    frase: '¿Tu evento no está en la lista? También vamos.',
    detalle: 'Fiestas en casa.\nSalones y jardines.\nGrandes o chiquitas.',
    boton: 'Pregúntanos',
  },
  menu: {
    etiqueta: 'El menú',
    titulo: 'Vasitos\npreparados',
    elementos: [
      { nombre: '[Vasito uno]', lleva: '[Qué lleva el vasito 1]', foto: 'vasitos/vasito-1' },
      { nombre: '[Vasito dos]', lleva: '[Qué lleva el vasito 2]', foto: 'vasitos/vasito-2' },
      { nombre: '[Vasito tres]', lleva: '[Qué lleva el vasito 3]', foto: 'vasitos/vasito-3' },
      { nombre: '[Vasito cuatro]', lleva: '[Qué lleva el vasito 4]', foto: 'vasitos/vasito-4' },
    ],
  },
  opiniones: {
    etiqueta: 'Lo que dicen',
    titulo: 'Se lo acabaron\ntodo',
    elementos: [
      { texto: 'Muy amables y muy rico todo', nombre: 'Yosselin', evento: 'Cumpleaños', foto: 'opiniones/cliente-1' },
      { texto: '[Reseña de un cliente, de Instagram o WhatsApp]', nombre: '[Nombre]', evento: '[Tipo de evento]', foto: 'opiniones/cliente-2' },
      { texto: '[Reseña de un cliente, de Instagram o WhatsApp]', nombre: '[Nombre]', evento: '[Tipo de evento]', foto: 'opiniones/cliente-3' },
    ],
  },
  paquetes: {
    etiqueta: 'Precios',
    titulo: 'Paquetes',
    boton: 'Quiero este paquete',
    elementos: [
      { nombre: 'Paquete Tímido', precio: '$1,500', invitados: '50 vasos', incluye: '3 Tipos de sabritas, toppings, complementos', destacado: false },
      { nombre: 'Paquete Abrazador', precio: '$2600', invitados: '100 vasos', incluye: '3 Tipos de sabritas, toppings, complementos', destacado: true },
      { nombre: 'Paquete Completo', precio: '$3,800', invitados: '150 vasos', incluye: '3 Tipos de sabritas, toppings, complementos', destacado: false },
    ],
  },
  preguntas: {
    etiqueta: 'Preguntas',
    titulo: 'Lo que nos preguntan',
    elementos: [
      { pregunta: '¿Con cuánto tiempo hay que agendar?', respuesta: '1 Día de anticipación.' },
      { pregunta: '¿Para cuántos invitados alcanza la barra?', respuesta: 'Hasta agotar los vasos contratados.' },
      { pregunta: '¿Van a eventos fuera de Navojoa?', respuesta: 'Por el momento solamente en eventos dentro de la ciudad.' },
      { pregunta: '¿Qué incluye el servicio?', respuesta: 'Mesa llena de toppings, vasos exactos contrados en el servicio, cucharas, servilleras, salsas, complementos, etc.' },
      { pregunta: '¿Cómo aparto la fecha?', respuesta: 'Mediante transferencia o efectivo con 300 pesos se pueden apartar fechas' },
      { pregunta: '¿Qué pasa si sobran vasos?', respuesta: 'Si sobran vasos se preparan y se dejan a la persona que contrato el servicio, nosotros no nos quedamos con ningún vaso' },
    ],
  },
  cierre: {
    titulo: '¿Ya sabes dónde va la barra?',
    texto: 'Escríbenos por WhatsApp con la fecha y el tipo de evento.',
    boton: 'Agendar por WhatsApp',
  },
  legal: {
    responsable: '[NOMBRE_O_RAZON_SOCIAL]',
    domicilio: '[DOMICILIO]',
    correo: 'privacidad@ejemplo.com',
    telefono: '642 107 6638',
    jurisdiccion: 'Navojoa, Sonora',
    fechaActualizacion: '15/12/2026',
    avisoSimplificado: '**Aviso de privacidad:** {responsable} ({negocio}) usa los datos que nos compartes por WhatsApp para cotizar, apartar la fecha y atender tu evento. La analítica del sitio es opcional: puedes negarte en “Configurar cookies”. Más detalles en el [Aviso de privacidad integral](/aviso-de-privacidad).',
  },
  privacidad: {
    titulo: 'Aviso de privacidad',
    descripcion: 'Qué datos personales recaba Buena Mordida, para qué los usa, con quién los comparte y cómo ejercer tus derechos ARCO.',
    introduccion: 'En {negocio} cuidamos tus datos personales. Este aviso explica qué datos recabamos, para qué los usamos, con quién los compartimos y cómo puedes ejercer tus derechos, conforme a la Ley Federal de Protección de Datos Personales en Posesión de los Particulares, publicada en el Diario Oficial de la Federación el 20 de marzo de 2025.',
    apartados: [
      { id: 'responsable', titulo: 'Quién es responsable de tus datos', cuerpo: `**{responsable}**, con nombre comercial {negocio}, con domicilio en {domicilio}, es responsable del uso y la protección de tus datos personales.

- Correo para temas de privacidad: {correo}
- Teléfono y WhatsApp: {telefono}
- Sitio web: {sitio}` },
      { id: 'datos', titulo: 'Datos personales que recabamos', cuerpo: `### Cuando nos pides una cotización o contratas el servicio
Este sitio no tiene formularios. Si nos escribes por WhatsApp o nos llamas, nos das directamente estos datos: [DATOS_QUE_RECOLECTA_EL_FORMULARIO].

### Cuando navegas en este sitio
- **Registros técnicos del servidor (siempre).** Nuestro proveedor de alojamiento registra de forma automática la dirección IP, la fecha y hora, la página solicitada, el navegador y el sistema operativo, para entregarte la página y protegerla de abusos.
- **Google Analytics (solo si lo aceptas).** Identificadores en línea aleatorios guardados en cookies (\`_ga\` y \`_ga_<ID>\`); tipo de dispositivo, sistema operativo, navegador, idioma y tamaño de pantalla; páginas visitadas, tiempo en ellas, sitio del que llegas y botones que usas (por ejemplo, “Agendar por WhatsApp”); y tu ubicación aproximada (país, estado y ciudad), que Google calcula a partir de tu dirección IP. Google Analytics 4 no registra ni guarda la dirección IP completa. No usamos estos datos para saber tu nombre ni para mostrarte publicidad.` },
      { id: 'sensibles', titulo: 'Datos personales sensibles', cuerpo: 'No te pedimos datos sensibles, como información de salud, origen étnico, creencias religiosas, opiniones políticas o preferencia sexual. Te pedimos no compartírnoslos. Si tienes dudas sobre los ingredientes por alguna alergia, pregúntanos qué lleva cada producto y te lo diremos.' },
      { id: 'finalidades', titulo: 'Para qué usamos tus datos', cuerpo: `### Finalidades primarias (necesarias para darte el servicio)
- Responder tus mensajes y preparar la cotización que nos pides.
- Apartar la fecha, organizar y prestar el servicio de barra de snacks en tu evento.
- [FINALIDADES] Agrega o ajusta otras necesarias (por ejemplo: cobro o facturación).

### Finalidades secundarias (opcionales)
- Medir de forma estadística cómo se usa este sitio con Google Analytics, solo si lo aceptas en el aviso de cookies.
- [FINALIDADES] Agrega otras opcionales (por ejemplo: enviarte promociones) o borra esta línea.

**Cómo negarte a las finalidades secundarias.** Para la analítica, elige “Rechazar todas” en el aviso de cookies o apágala cuando quieras en [Configurar cookies](#configurar-cookies). Para las demás, escríbenos a {correo} con el asunto “Finalidades secundarias”. Negarte no afecta el servicio que contrates con nosotros.` },
      { id: 'remisiones', titulo: 'Con quién compartimos tus datos', cuerpo: `Compartimos datos con proveedores que los tratan solo por nuestra cuenta y siguiendo nuestras instrucciones (encargados). A esta comunicación la ley la llama remisión, y algunos de estos proveedores están fuera de México:

- **Google LLC (Estados Unidos)**, como encargado del servicio Google Analytics, solo si aceptas las cookies analíticas. Recibe los datos de navegación descritos arriba, lo que implica una transferencia internacional de datos a Estados Unidos.
- **Vercel Inc. (Estados Unidos)**, como encargado del alojamiento del sitio. Procesa los registros técnicos del servidor.
- [PROVEEDORES_TERCEROS]

Si nos escribes por WhatsApp, la conversación pasa por un servicio de WhatsApp LLC (Meta), que trata tus datos conforme a su propio aviso de privacidad.

No vendemos tus datos ni los transferimos a terceros para sus propios fines. Solo los entregaríamos sin tu consentimiento en los casos que permite la ley; por ejemplo, cuando una autoridad competente los requiera.` },
      { id: 'arco', titulo: 'Tus derechos ARCO y cómo revocar tu consentimiento', cuerpo: `Tienes derecho a conocer qué datos tenemos de ti y cómo los usamos (**Acceso**), a corregirlos si están mal o incompletos (**Rectificación**), a pedir que los eliminemos (**Cancelación**) y a oponerte a que los usemos para ciertos fines (**Oposición**). También puedes revocar el consentimiento que nos diste.

### Cómo presentar tu solicitud
Escríbenos a {correo} con el asunto “Solicitud ARCO”. Ejercer estos derechos es gratuito.

### Qué debe incluir tu solicitud
- Tu nombre y un correo u otro medio para enviarte la respuesta.
- Una identificación oficial (por ejemplo, credencial para votar o pasaporte). Si lo haces por medio de un representante, también su identificación y el documento que acredite la representación.
- Qué derecho quieres ejercer y sobre qué datos, explicado de forma clara.
- Cualquier dato que nos ayude a encontrarlos, como la fecha de tu evento o el número desde el que nos escribiste.
- Si pides una rectificación, las correcciones y, en su caso, los documentos que las respalden.

### Plazos de respuesta
Te responderemos en un plazo máximo de 20 días contados desde que recibamos tu solicitud. Si procede, la haremos efectiva dentro de los 15 días siguientes a la respuesta.

### Revocar tu consentimiento
Puedes revocarlo por el mismo correo. Para la analítica no necesitas escribirnos: basta con apagarla en [Configurar cookies](#configurar-cookies). La revocación no tiene efectos hacia atrás, y es posible que debamos conservar algunos datos cuando una ley nos obligue a hacerlo.

### Si no estás de acuerdo con nuestra respuesta
Puedes iniciar el procedimiento de protección de derechos ante la Secretaría Anticorrupción y Buen Gobierno, la autoridad encargada de vigilar el cumplimiento de esta ley.` },
      { id: 'limitar', titulo: 'Cómo limitar el uso de tus datos', cuerpo: `- Escríbenos a {correo} y dinos qué uso quieres limitar.
- Apaga las cookies analíticas en [Configurar cookies](#configurar-cookies) o bloquéalas desde tu navegador.
- Si no quieres recibir llamadas ni mensajes publicitarios de empresas, puedes inscribirte en el Registro Público para Evitar Publicidad (REPEP) de la Procuraduría Federal del Consumidor.` },
      { id: 'cookies', titulo: 'Cookies y tecnologías de rastreo', cuerpo: 'Usamos almacenamiento local del navegador, que es necesario para recordar tu elección de cookies, y solo con tu permiso cookies analíticas de Google Analytics. No usamos cookies de publicidad. Los nombres, la duración y cómo borrarlas están en la [Política de cookies](/politica-de-cookies).' },
      { id: 'cambios', titulo: 'Cambios a este aviso', cuerpo: 'Podemos actualizar este aviso por cambios en la ley, en nuestros servicios o en las herramientas del sitio. Publicaremos la versión vigente en esta misma página, con su fecha de última actualización al inicio. Si el cambio afecta las cookies analíticas, te volveremos a pedir tu consentimiento en el aviso de cookies.' },
    ],
  },
  terminos: {
    titulo: 'Términos y condiciones',
    descripcion: 'Condiciones de uso del sitio de Buena Mordida y de contratación de la barra de snacks para eventos en Navojoa, Sonora.',
    introduccion: '',
    apartados: [
      { id: 'objeto', titulo: 'Objeto del sitio', cuerpo: '{sitio} es el sitio de {negocio}, nombre comercial de {responsable}, que ofrece una barra de snacks para eventos en {ciudad}, {estado}. En el sitio puedes conocer el servicio, ver fotos, consultar paquetes y pedir una cotización por WhatsApp.' },
      { id: 'aceptacion', titulo: 'Aceptación', cuerpo: 'Al usar este sitio aceptas estos términos. Si no estás de acuerdo con ellos, te pedimos no usarlo. La contratación del servicio se confirma por WhatsApp; al apartar la fecha aceptas también las condiciones de contratación de este documento.' },
      { id: 'uso', titulo: 'Uso permitido y prohibido', cuerpo: `Puedes navegar el sitio, compartir sus enlaces y usar su información para contratar nuestro servicio. No está permitido:

- Copiar, vender o reutilizar las fotos, los textos, el logotipo o la mascota con fines comerciales.
- Intentar dañar el sitio, saturarlo, acceder a partes que no son públicas o extraer su contenido de forma automatizada.
- Hacerte pasar por {negocio} o usar su nombre para engañar a otras personas.` },
      { id: 'propiedad', titulo: 'Propiedad intelectual', cuerpo: 'El nombre {negocio}, el logotipo, la mascota, las fotos, los videos y los textos de este sitio son propiedad de {responsable} o se usan con permiso de sus titulares. Están protegidos por la Ley Federal del Derecho de Autor y la Ley Federal de Protección a la Propiedad Industrial. Usar el sitio no te da ningún derecho sobre ellos.' },
      { id: 'contratacion', titulo: 'Contratación del servicio', cuerpo: `### Precios
Los precios están en pesos mexicanos (MXN) y son el total a pagar, con IVA incluido. Los que aparecen en el sitio son informativos: el precio final es el de la cotización que te confirmemos por WhatsApp antes de apartar la fecha. Un cambio de precio posterior no afecta las fechas ya apartadas.

### Cómo apartar la fecha y formas de pago
La fecha se aparta con un anticipo de $300 MXN. Formas de pago: transferencia bancaria o efectivo. [FORMAS_DE_PAGO: confirma si hay otras y cuándo se liquida el resto]

### Prestación del servicio
- Por ahora damos servicio solo en eventos dentro de {ciudad}.
- Hay que agendar con al menos un día de anticipación.
- Montamos la barra en el lugar, la fecha y la hora acordados por WhatsApp.
- Si sobran vasos, los preparamos y se los dejamos a la persona que contrató; no nos quedamos con ninguno.

### Cancelaciones y reembolsos
[POLITICA_DE_CANCELACION_Y_REEMBOLSO]

### Ingredientes y alergias
Nuestros productos pueden contener o estar en contacto con alérgenos comunes. Si alguno de tus invitados tiene alergias, pregúntanos qué lleva cada producto antes de contratar.

### Garantía y reclamaciones
Si algo no salió como lo acordamos, avísanos para resolverlo. [PLAZO_Y_FORMA_PARA_RECLAMACIONES]

### Tus derechos como consumidor
Nada de lo que dicen estos términos limita los derechos que te da la Ley Federal de Protección al Consumidor. Si tienes una queja que no pudimos resolver, puedes acudir a la Procuraduría Federal del Consumidor (PROFECO).` },
      { id: 'responsabilidad', titulo: 'Limitación de responsabilidad', cuerpo: 'Procuramos que la información del sitio sea correcta y esté al día, pero puede tener errores o cambiar sin aviso; lo que vale es lo que te confirmemos por WhatsApp. No respondemos por interrupciones o fallas del sitio, de tu conexión a internet ni de servicios de terceros como WhatsApp o Instagram. Esta limitación no aplica a los derechos que te da la ley como consumidor.' },
      { id: 'terceros', titulo: 'Enlaces a sitios de terceros', cuerpo: 'El sitio tiene enlaces a WhatsApp e Instagram. Esos servicios tienen sus propios términos y avisos de privacidad, y no somos responsables de su contenido ni de cómo funcionan.' },
      { id: 'modificaciones', titulo: 'Modificaciones', cuerpo: 'Podemos cambiar estos términos en cualquier momento. La versión vigente es la publicada en esta página, con su fecha de última actualización al inicio. Los cambios no afectan los servicios que ya apartaste.' },
      { id: 'legislacion', titulo: 'Legislación aplicable y jurisdicción', cuerpo: 'Estos términos se rigen por las leyes federales de los Estados Unidos Mexicanos. Para resolver cualquier controversia, las partes se someten a los tribunales competentes de {jurisdiccion}, sin perjuicio de tu derecho a acudir a la PROFECO.' },
      { id: 'contacto', titulo: 'Contacto', cuerpo: `- Correo: {correo}
- Teléfono y WhatsApp: {telefono}
- Domicilio: {domicilio}` },
    ],
  },
  cookies: {
    titulo: 'Política de cookies',
    descripcion: 'Qué cookies usa el sitio de Buena Mordida, para qué sirven, cuánto duran y cómo aceptarlas, rechazarlas o borrarlas.',
    introduccion: '',
    apartados: [
      { id: 'que-son', titulo: 'Qué son las cookies', cuerpo: 'Las cookies son pequeños archivos de texto que un sitio guarda en tu navegador para recordar algo de tu visita. Una tecnología parecida, el almacenamiento local, guarda datos en tu navegador sin enviarlos con cada visita. En esta política llamamos “cookies” a las dos.' },
      { id: 'categorias', titulo: 'Qué categorías usamos', cuerpo: `- **Necesarias (siempre activas).** Recuerdan tu elección de cookies y tus preferencias del sitio. Sin ellas tendríamos que preguntarte en cada página. No sirven para identificarte.
- **Analíticas (solo con tu consentimiento).** Google Analytics 4 nos dice cuántas personas visitan el sitio, desde dónde llegan y qué botones usan. Están apagadas hasta que las aceptas: antes de eso no cargamos ningún código de Google.

No usamos cookies de publicidad ni de redes sociales.` },
      { id: 'lista', titulo: 'Lista de cookies y almacenamiento', cuerpo: '[[tabla-cookies]]' },
      { id: 'cambiar', titulo: 'Cómo cambiar o retirar tu consentimiento', cuerpo: `Puedes cambiar tu elección cuando quieras en [Configurar cookies](#configurar-cookies); el mismo botón está al pie de todas las páginas. Si retiras tu consentimiento, dejamos de cargar Google Analytics y borramos sus cookies (\`_ga\` y \`{cookie_sesion_ga}\`) de tu navegador.

Te volvemos a preguntar si pasan 12 meses desde tu elección o si cambia esta política.` },
      { id: 'borrar', titulo: 'Cómo borrar las cookies desde tu navegador', cuerpo: `También puedes borrar o bloquear las cookies desde la configuración de tu navegador:

- **Chrome:** Configuración → Privacidad y seguridad → Cookies y otros datos de sitios → Ver todos los datos y permisos de sitios.
- **Safari en iPhone:** Ajustes → Apps → Safari → Avanzado → Datos de sitios web.
- **Safari en Mac:** Safari → Ajustes → Privacidad → Gestionar datos de sitios web.
- **Firefox:** Ajustes → Privacidad y seguridad → Cookies y datos del sitio → Administrar datos.
- **Edge:** Configuración → Cookies y permisos del sitio → Administrar y eliminar cookies y datos del sitio.

> Los nombres de los menús cambian un poco entre versiones. Si bloqueas todas las cookies, el sitio sigue funcionando, pero te pediremos tu elección en cada visita.

Más información sobre tus datos en el [Aviso de privacidad](/aviso-de-privacidad).` },
    ],
    cookies: [
      { nombre: 'consent_v1', tipo: 'Almacenamiento local', proveedor: '{negocio}', finalidad: 'Recuerda si aceptaste o rechazaste las cookies analíticas, con la fecha y la versión de esta política.', duracion: '12 meses; después te volvemos a preguntar', categoria: 'Necesaria' },
      { nombre: 'bm_movimiento', tipo: 'Almacenamiento local', proveedor: '{negocio}', finalidad: 'Recuerda si pausaste el movimiento de la página. Solo se guarda si usas el botón “Pausar movimiento”.', duracion: 'Hasta que reanudes el movimiento o borres los datos del sitio', categoria: 'Necesaria' },
      { nombre: '_ga', tipo: 'Cookie', proveedor: 'Google LLC (Google Analytics)', finalidad: 'Distingue a cada visitante con un identificador aleatorio para contar visitas sin saber quién eres.', duracion: '2 años', categoria: 'Analítica' },
      { nombre: '{cookie_sesion_ga}', tipo: 'Cookie', proveedor: 'Google LLC (Google Analytics)', finalidad: 'Guarda el estado de tu visita (sesión) para medir cuántas páginas ves y cuánto tiempo.', duracion: '2 años', categoria: 'Analítica' },
    ],
  },
  accesibilidad: {
    titulo: 'Accesibilidad',
    descripcion: 'Declaración de accesibilidad del sitio de Buena Mordida: objetivo WCAG 2.2 nivel AA, limitaciones conocidas y cómo reportar barreras.',
    introduccion: '',
    apartados: [
      { id: 'compromiso', titulo: 'Nuestro compromiso', cuerpo: 'Queremos que cualquier persona pueda conocer y contratar {negocio}, también quien usa lector de pantalla, navega solo con el teclado, amplía el texto o prefiere menos movimiento. Nuestro objetivo es cumplir las Pautas de Accesibilidad para el Contenido Web (WCAG) 2.2 en el nivel AA.' },
      { id: 'medidas', titulo: 'Qué hicimos', cuerpo: `- Estructura con encabezados en orden, regiones (cabecera, navegación, contenido y pie) y un enlace “Saltar al contenido” al inicio.
- Textos alternativos en fotos y videos; las imágenes decorativas se ocultan a los lectores de pantalla.
- Todo se puede usar con el teclado, con un indicador de foco visible.
- Contraste de texto de al menos 4.5:1 (3:1 en textos grandes) y botones de al menos 44 × 44 píxeles en celular.
- Si activas “reducir movimiento” en tu sistema, las animaciones se detienen. Además, el botón “Pausar movimiento” de la galería y de las reseñas detiene todo lo que se mueve solo.
- Los videos no tienen sonido y no hay nada que parpadee.
- Los enlaces que se abren en otra pestaña o en la app de WhatsApp lo avisan a los lectores de pantalla.
- El aviso de cookies se puede usar con teclado y lector de pantalla, y anuncia cuando guardas tus preferencias.
- Revisamos las páginas con herramientas automáticas (axe-core) en celular y computadora.` },
      { id: 'limitaciones', titulo: 'Limitaciones conocidas', cuerpo: `- La cotización se hace por WhatsApp, un servicio externo cuya accesibilidad no controlamos. Si te resulta difícil, también puedes llamarnos al {telefono}.
- Los videos de la galería son ambientales y no tienen audio ni descripción de audio; lo importante de cada uno está en su texto alternativo.
- Aún no hemos hecho pruebas con personas usuarias de tecnologías de apoyo. Si encuentras un problema, nos ayuda mucho saberlo.` },
      { id: 'reportar', titulo: 'Reporta una barrera', cuerpo: `Si algo del sitio no te funciona, cuéntanos qué pasó, en qué página y con qué navegador o tecnología de apoyo. Te responderemos lo antes posible.

- Correo: {correo} (asunto “Accesibilidad”)
- WhatsApp: [{telefono}](whatsapp:Hola Buena Mordida, quiero reportar un problema de accesibilidad en el sitio.)` },
    ],
  },
};
