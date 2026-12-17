// Avisos ("toasts"). Tras redirigir llegan como ?ok=clave y solo se muestran los textos de esta
// lista: nunca se pinta texto que venga en la URL. Los de error los pasa la página que falló.
export type TipoAviso = 'exito' | 'error' | 'info';
export interface Aviso { tipo: TipoAviso; texto: string }

export const AVISOS = {
  contrasena: '¡Listo! Tu contraseña cambió. Cerramos tus otras sesiones.',
  contrasena_nueva: '¡Listo! Tu contraseña quedó guardada. Ya puedes usar el panel.',
  sesion: 'Sesión cerrada.',
  sesiones: 'Cerramos todas tus otras sesiones.',
  totp: '¡Listo! Tu nueva app de autenticación quedó configurada.',
  bienvenida: '¡Qué gusto verte! Entraste al panel.',
  prueba: '¡Guardado! Así se ve un aviso de éxito.',
  guardado: '¡Guardado! Quedó en el borrador; publícalo para que salga en la página.',
  descartado: 'Listo: esta sección quedó igual que lo publicado.',
  publicado: '¡Publicado! La página se actualiza en unos minutos.',
  restaurado: 'Listo: volvimos a publicar esa versión. La página se actualiza en unos minutos.',
} as const;

export function avisoDe(url: URL): Aviso | null {
  const clave = url.searchParams.get('ok');
  if (!clave || !(clave in AVISOS)) return null;
  if (url.searchParams.get('despliegue') === 'fallo') {
    return { tipo: 'error', texto: 'Se publicó, pero Vercel no respondió para actualizar la página. Inténtalo de nuevo en unos minutos.' };
  }
  return { tipo: 'exito', texto: AVISOS[clave as keyof typeof AVISOS] };
}
