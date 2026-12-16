// Utilidades de las pruebas: cliente HTTP con cookies, cuentas de prueba y flujo de login.
// Requieren el panel corriendo (npm run build && npm start) y la base local (npm run db:levantar).
import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { like, sql } from 'drizzle-orm';
import { TOTP, Secret } from 'otpauth';
import { bd, cerrarBd } from '../src/servidor/bd';
import { intentosLogin, usuarios } from '../src/servidor/esquema';
import { crearUsuario } from '../src/servidor/usuarios';
import { nuevoSecretoTotp } from '../src/servidor/totp';

export const URL_BASE = process.env.PRUEBAS_URL ?? 'http://localhost:4331';
export const TOKEN_TURNSTILE = 'XXXX.DUMMY.TOKEN.XXXX'; // la llave secreta de prueba de Cloudflare lo aprueba

export class Cliente {
  cookies = new Map<string, string>();
  constructor(public origen = URL_BASE) {}

  async pedir(ruta: string, init: RequestInit = {}): Promise<Response> {
    const h = new Headers(init.headers);
    if (this.cookies.size) h.set('cookie', [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; '));
    if (init.method && init.method !== 'GET' && !h.has('origin')) h.set('origin', this.origen);
    const r = await fetch(`${URL_BASE}${ruta}`, { ...init, headers: h, redirect: 'manual' });
    for (const c of r.headers.getSetCookie()) {
      const [par] = c.split(';');
      const [k, ...v] = par!.split('=');
      const valor = v.join('=');
      if (/max-age=0|expires=thu, 01 jan 1970/i.test(c) || valor === '') this.cookies.delete(k!.trim());
      else this.cookies.set(k!.trim(), valor);
    }
    return r;
  }

  async html(ruta: string): Promise<string> {
    return (await this.pedir(ruta)).text();
  }

  async csrf(ruta: string): Promise<string> {
    const m = (await this.html(ruta)).match(/name="_csrf" value="([^"]+)"/);
    if (!m) throw new Error(`Sin token CSRF en ${ruta}`);
    return m[1]!;
  }

  enviar(ruta: string, datos: Record<string, string>, extra: HeadersInit = {}): Promise<Response> {
    return this.pedir(ruta, { method: 'POST', body: new URLSearchParams(datos), headers: { 'content-type': 'application/x-www-form-urlencoded', ...extra } });
  }
}

export interface Cuenta { nombre: string; contrasena: string; secreto: string; codigos: string[] }

export function codigoTotp(c: Cuenta, desplazamiento = 0): string {
  return new TOTP({ issuer: 'Buena Mordida Admin', label: c.nombre, algorithm: 'SHA1', digits: 6, period: 30, secret: Secret.fromBase32(c.secreto) })
    .generate({ timestamp: Date.now() + desplazamiento * 30_000 });
}

/** Borra y vuelve a crear las cuentas de prueba (prueba-*) y limpia los intentos de login. */
export async function prepararCuentas(): Promise<{ owner: Cuenta; editor: Cuenta; fuera: Cuenta }> {
  await bd().delete(usuarios).where(like(usuarios.nombre, 'prueba-%'));
  await bd().delete(intentosLogin);
  const crear = async (nombre: string, rol: 'owner' | 'editor'): Promise<Cuenta> => {
    const contrasena = randomBytes(18).toString('base64url');
    const secreto = nuevoSecretoTotp();
    const { codigos } = await crearUsuario({ nombre, rol, contrasena, secretoTotp: secreto });
    return { nombre, contrasena, secreto, codigos };
  };
  return {
    owner: await crear('prueba-dueno', 'owner'),
    editor: await crear('prueba-editor', 'editor'),
    // Existe en la base pero NO está en ADMIN_USUARIOS: nunca debe poder entrar.
    fuera: await crear('prueba-fuera', 'owner'),
  };
}

/** Permite reutilizar la cuenta en la misma ventana de 30 s (el anti-repetición del TOTP). */
export async function olvidarPasoTotp(nombre: string): Promise<void> {
  await bd().execute(sql`update usuarios set totp_ultimo_paso = 0 where nombre = ${nombre}`);
}

export async function pasoContrasena(c: Cliente, nombre: string, contrasena: string): Promise<Response> {
  const csrf = await c.csrf('/admin/login');
  return c.enviar('/admin/login', { _csrf: csrf, usuario: nombre, contrasena, 'cf-turnstile-response': TOKEN_TURNSTILE });
}

export async function entrar(cuenta: Cuenta): Promise<Cliente> {
  await olvidarPasoTotp(cuenta.nombre);
  const c = new Cliente();
  const r1 = await pasoContrasena(c, cuenta.nombre, cuenta.contrasena);
  if (r1.status !== 303) throw new Error(`Contraseña rechazada (${r1.status})`);
  const csrf = await c.csrf('/admin/login/verificar');
  const r2 = await c.enviar('/admin/login/verificar', { _csrf: csrf, metodo: 'totp', codigo: codigoTotp(cuenta) });
  if (r2.status !== 303 || !r2.headers.get('location')?.startsWith('/admin?')) throw new Error(`2FA rechazado (${r2.status})`);
  return c;
}

export { bd, cerrarBd, sql };
