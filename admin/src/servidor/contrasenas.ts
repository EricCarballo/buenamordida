// Reglas para contraseñas nuevas: 12+ caracteres y que no aparezca en filtraciones conocidas
// (Have I Been Pwned, k-anonymity: solo viajan los primeros 5 caracteres del SHA-1).
import { createHash } from 'node:crypto';
import { LONGITUD_MAXIMA_CONTRASENA, LONGITUD_MINIMA_CONTRASENA } from './cripto';

export type ResultadoFiltrada = 'filtrada' | 'limpia' | 'sin-verificar';

export async function estaFiltrada(contrasena: string): Promise<ResultadoFiltrada> {
  const sha1 = createHash('sha1').update(contrasena.normalize('NFKC')).digest('hex').toUpperCase();
  const prefijo = sha1.slice(0, 5);
  const sufijo = sha1.slice(5);
  try {
    const r = await fetch(`https://api.pwnedpasswords.com/range/${prefijo}`, {
      headers: { 'Add-Padding': 'true', 'User-Agent': 'buena-mordida-admin' },
      signal: AbortSignal.timeout(5_000),
    });
    if (!r.ok) return 'sin-verificar';
    const texto = await r.text();
    for (const linea of texto.split('\n')) {
      const [suf, veces] = linea.trim().split(':');
      if (suf === sufijo && Number(veces) > 0) return 'filtrada';
    }
    return 'limpia';
  } catch {
    return 'sin-verificar';
  }
}

/** Devuelve el mensaje de error para el usuario, o null si la contraseña es aceptable. */
export async function problemaConContrasena(contrasena: string, nombre?: string): Promise<string | null> {
  const largo = [...contrasena.normalize('NFKC')].length;
  if (largo < LONGITUD_MINIMA_CONTRASENA) return `Usa al menos ${LONGITUD_MINIMA_CONTRASENA} caracteres.`;
  if (largo > LONGITUD_MAXIMA_CONTRASENA) return `Usa como máximo ${LONGITUD_MAXIMA_CONTRASENA} caracteres.`;
  if (nombre && contrasena.toLowerCase().includes(nombre.split('@')[0]!.toLowerCase())) {
    return 'No incluyas tu nombre de usuario en la contraseña.';
  }
  const filtrada = await estaFiltrada(contrasena);
  if (filtrada === 'filtrada') return 'Esa contraseña aparece en filtraciones públicas. Elige otra.';
  // Si el servicio no responde, no se acepta a ciegas: mejor reintentar.
  if (filtrada === 'sin-verificar') return 'No pudimos comprobar si la contraseña está filtrada. Intenta de nuevo en un momento.';
  return null;
}
