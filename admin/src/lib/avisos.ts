// Mensajes de "toast" permitidos tras redirigir (?ok=clave). Nunca se muestra texto del query string.
export const AVISOS = {
  contrasena: '¡Listo! Tu contraseña cambió. Cerramos tus otras sesiones.',
  sesion: 'Sesión cerrada.',
  sesiones: 'Cerramos todas tus otras sesiones.',
  totp: '¡Listo! Tu nueva app de autenticación quedó configurada.',
  bienvenida: '¡Qué gusto verte! Entraste al panel.',
  prueba: '¡Guardado! Así se ve un aviso de éxito.',
} as const;

export function avisoDe(url: URL): string | null {
  const clave = url.searchParams.get('ok');
  return clave && clave in AVISOS ? AVISOS[clave as keyof typeof AVISOS] : null;
}
