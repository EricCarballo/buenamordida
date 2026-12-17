// Formatos para mostrar (zona horaria de Navojoa, sin horario de verano).
const fecha = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Hermosillo' });
const relativa = new Intl.RelativeTimeFormat('es-MX', { numeric: 'auto' });

export function fechaHora(d: Date | null | undefined): string {
  return d ? fecha.format(d) : '—';
}

export function hace(d: Date, ahora = Date.now()): string {
  const s = Math.round((d.getTime() - ahora) / 1000);
  const abs = Math.abs(s);
  if (abs < 60) return relativa.format(s, 'second');
  if (abs < 3600) return relativa.format(Math.round(s / 60), 'minute');
  if (abs < 86400) return relativa.format(Math.round(s / 3600), 'hour');
  return relativa.format(Math.round(s / 86400), 'day');
}

/** "Chrome en Windows" a partir del user-agent; suficiente para reconocer un dispositivo. */
export function dispositivo(ua: string | null | undefined): string {
  if (!ua) return 'Dispositivo desconocido';
  const nav = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox'
    : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Navegador';
  const so = /Windows/.test(ua) ? 'Windows' : /iPhone|iPad/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android'
    : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'otro sistema';
  return `${nav} en ${so}`;
}

export function nombreDe(nombre: string): string {
  const base = nombre.split('@')[0] ?? nombre;
  return base.charAt(0).toUpperCase() + base.slice(1);
}
