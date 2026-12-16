// Datos legales que usan el aviso de privacidad, los términos, la política de cookies y la
// declaración de accesibilidad. Lo que está entre [CORCHETES] es un marcador que hay que llenar
// antes de publicar; mientras quede alguno, `astro dev` y `astro build` lo avisan en la consola.
// Estos textos son una base: deben revisarse con un abogado.
import { negocio } from './negocio';

export const legal = {
  /** Nombre de la persona física o razón social de la empresa responsable de los datos. */
  responsable: '[NOMBRE_O_RAZON_SOCIAL]',
  rfc: '[RFC]',
  /** Domicilio para oír y recibir notificaciones: calle, número, colonia, CP, ciudad y estado. */
  domicilio: '[DOMICILIO]',
  /** Correo para solicitudes ARCO, dudas de privacidad y reportes de accesibilidad. */
  emailPrivacidad: '[EMAIL_PRIVACIDAD]',
  /** [TELEFONO]: el mismo número que ya se publica en el sitio. */
  telefono: negocio.telefono,
  /** [CIUDAD] cuyos tribunales resuelven controversias de los términos. */
  ciudad: `${negocio.ciudad}, ${negocio.estado}`,
  fechaActualizacion: '[FECHA_ULTIMA_ACTUALIZACION]',
  /** Qué datos se piden al cotizar. El sitio no tiene formularios: el contacto es por WhatsApp. */
  datosContacto: '[DATOS_QUE_RECOLECTA_EL_FORMULARIO]',
  finalidadesPrimarias: [
    'Responder tus mensajes y preparar la cotización que nos pides.',
    'Apartar la fecha, organizar y prestar el servicio de barra de snacks en tu evento.',
    '[FINALIDADES] Agrega o ajusta otras necesarias (por ejemplo: cobro o facturación).',
  ],
  finalidadesSecundarias: [
    'Medir de forma estadística cómo se usa este sitio con Google Analytics, solo si lo aceptas en el aviso de cookies.',
    '[FINALIDADES] Agrega otras opcionales (por ejemplo: enviarte promociones) o borra esta línea.',
  ],
  /** Otros proveedores que reciban datos (por ejemplo: un sistema de facturación). */
  proveedoresTerceros: '[PROVEEDORES_TERCEROS]',
  /** [VENDE_PRODUCTOS_O_SERVICIOS]: sí. Se contrata la barra de snacks para eventos. */
  vendeServicios: true,
  comercial: {
    /** Lo de transferencia o efectivo viene de las preguntas frecuentes (apartado de $300). */
    formasPago: 'transferencia bancaria o efectivo. [FORMAS_DE_PAGO: confirma si hay otras y cuándo se liquida el resto]',
    cancelaciones: '[POLITICA_DE_CANCELACION_Y_REEMBOLSO]',
    reclamaciones: '[PLAZO_Y_FORMA_PARA_RECLAMACIONES]',
  },
} as const;

/** Marcadores que siguen sin llenar, para avisar en la consola. */
export function marcadoresPendientes(): string[] {
  const nombres = new Set(JSON.stringify(legal).match(/\[[A-Z][A-Z0-9_]+/g)?.map((m) => `${m}]`) ?? []);
  if (!import.meta.env.PUBLIC_GA_ID) nombres.add('[GA4_MEASUREMENT_ID] (variable de entorno PUBLIC_GA_ID)');
  return [...nombres];
}
