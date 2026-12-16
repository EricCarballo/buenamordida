// Límite de intentos de inicio de sesión por IP y por cuenta, con bloqueo progresivo.
// Se cuenta por usuario escrito (exista o no la cuenta) para no revelar qué usuarios existen.
import { and, eq, gt, lt, sql } from 'drizzle-orm';
import { bd } from './bd';
import { intentosLogin } from './esquema';

const MIN = 60_000;
export const LIMITES = {
  cuenta15: 5, // 5 fallos en 15 min → espera 15 min
  cuenta24hHora: 10, // 10 fallos en 24 h → espera 1 h desde el último
  cuenta24hDia: 20, // 20 fallos en 24 h → espera 24 h desde el último
  ip15: 20, // 20 fallos desde una IP en 15 min → espera 15 min
} as const;

export type Bloqueo = { bloqueado: false } | { bloqueado: true; minutos: number };

async function fallosDesde(clave: string, desde: Date): Promise<Date[]> {
  // Solo cuentan los fallos posteriores al último acceso correcto con esa clave.
  const filas = await bd()
    .select({ creado: intentosLogin.creado })
    .from(intentosLogin)
    .where(and(
      eq(intentosLogin.clave, clave),
      eq(intentosLogin.exito, false),
      gt(intentosLogin.creado, desde),
      sql`${intentosLogin.creado} > coalesce((select max(i2.creado) from intentos_login i2 where i2.clave = ${clave} and i2.exito), 'epoch')`,
    ))
    .orderBy(intentosLogin.creado);
  return filas.map((f) => f.creado);
}

function hasta(fecha: Date, ms: number, ahora: number): number {
  return fecha.getTime() + ms - ahora;
}

export async function revisarBloqueo(ip: string, nombre: string, ahora = Date.now()): Promise<Bloqueo> {
  const [cuenta24, ip15] = await Promise.all([
    fallosDesde(`cuenta:${nombre}`, new Date(ahora - 24 * 60 * MIN)),
    fallosDesde(`ip:${ip}`, new Date(ahora - 15 * MIN)),
  ]);
  const esperas: number[] = [];
  const ultimo = cuenta24.at(-1);
  if (ultimo && cuenta24.length >= LIMITES.cuenta24hDia) esperas.push(hasta(ultimo, 24 * 60 * MIN, ahora));
  else if (ultimo && cuenta24.length >= LIMITES.cuenta24hHora) esperas.push(hasta(ultimo, 60 * MIN, ahora));
  const cuenta15 = cuenta24.filter((f) => f.getTime() > ahora - 15 * MIN);
  if (cuenta15.length >= LIMITES.cuenta15) esperas.push(hasta(cuenta15.at(-LIMITES.cuenta15)!, 15 * MIN, ahora));
  if (ip15.length >= LIMITES.ip15) esperas.push(hasta(ip15.at(-LIMITES.ip15)!, 15 * MIN, ahora));
  const espera = Math.max(0, ...esperas);
  return espera > 0 ? { bloqueado: true, minutos: Math.ceil(espera / MIN) } : { bloqueado: false };
}

export async function anotarIntento(ip: string, nombre: string, exito: boolean): Promise<void> {
  await bd().insert(intentosLogin).values([
    { clave: `ip:${ip}`, exito },
    { clave: `cuenta:${nombre}`, exito },
  ]);
  // Limpieza ocasional: los intentos de más de 2 días ya no cuentan para nada.
  if (Math.random() < 0.05) {
    await bd().delete(intentosLogin).where(lt(intentosLogin.creado, new Date(Date.now() - 48 * 60 * MIN)));
  }
}
