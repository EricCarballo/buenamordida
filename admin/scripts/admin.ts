// CLI de cuentas del panel. Es la ÚNICA forma de crear cuentas (no existe registro) y sustituye la
// recuperación por correo (no se envían correos): el dueño restablece contraseñas o 2FA desde aquí.
//
//   npm run admin:create -- --usuario tu-usuario --rol owner
//   npm run admin:listar
//   npm run admin:reset-contrasena -- --usuario tu-usuario
//   (con --temporal en create o reset-contrasena: contraseña sencilla que la persona cambia al entrar)
//   npm run admin:reset-2fa -- --usuario tu-usuario
//   npm run admin:desactivar -- --usuario tu-usuario
//
// Usa DATABASE_URL y SESSION_SECRET de .env (o del entorno). Para producción, apunta DATABASE_URL a
// Neon y usa el MISMO SESSION_SECRET que tiene Vercel, o el 2FA no se podrá descifrar.
import 'dotenv/config';
import { parseArgs } from 'node:util';
import { createInterface } from 'node:readline/promises';
import QRCode from 'qrcode';
import { eq } from 'drizzle-orm';

import { bd, cerrarBd } from '../src/servidor/bd';
import { usuarios, sesiones, ROLES, type Rol } from '../src/servidor/esquema';
import { buscarPorNombre, crearUsuario, cambiarContrasena, cambiarSecretoTotp, regenerarCodigos } from '../src/servidor/usuarios';
import { problemaConContrasena } from '../src/servidor/contrasenas';
import { nuevoSecretoTotp, uriTotp, secretoLegible, verificarTotp } from '../src/servidor/totp';
import { registrar } from '../src/servidor/bitacora';
import { entorno, normalizarNombre, PATRON_NOMBRE } from '../src/servidor/entorno';

// La CLI no usa Turnstile; entorno() se evalúa hasta su primera llamada, después de esto.
process.env.TURNSTILE_SITE_KEY ||= 'sin-uso-en-cli';
process.env.TURNSTILE_SECRET_KEY ||= 'sin-uso-en-cli';

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    usuario: { type: 'string' },
    rol: { type: 'string', default: 'owner' },
    'contrasena-stdin': { type: 'boolean', default: false },
    'sin-verificar-filtradas': { type: 'boolean', default: false },
    // Contraseña temporal (8+ caracteres, sin más reglas): al entrar, la persona debe elegir una propia.
    temporal: { type: 'boolean', default: false },
  },
});
const comando = positionals[0];
const interactivo = Boolean(process.stdin.isTTY);
const quien = { nombre: 'cli', ip: 'cli', userAgent: 'scripts/admin.ts' };

function salir(mensaje: string, codigo = 1): never {
  console.error(mensaje);
  process.exit(codigo);
}

async function leerOculto(pregunta: string): Promise<string> {
  if (!interactivo) {
    const rl = createInterface({ input: process.stdin });
    for await (const linea of rl) { rl.close(); return linea; }
    return '';
  }
  process.stdout.write(pregunta);
  return new Promise((resolve) => {
    let valor = '';
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.setEncoding('utf8');
    const alTeclear = (c: string) => {
      for (const ch of c) {
        if (ch === '\r' || ch === '\n') {
          process.stdin.setRawMode(false);
          process.stdin.pause();
          process.stdin.off('data', alTeclear);
          process.stdout.write('\n');
          return resolve(valor);
        }
        if (ch === '\u0003') salir('\nCancelado.');
        if (ch === '\u007f' || ch === '\b') valor = valor.slice(0, -1);
        else valor += ch;
      }
    };
    process.stdin.on('data', alTeclear);
  });
}

async function preguntar(pregunta: string): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const r = await rl.question(pregunta);
  rl.close();
  return r.trim();
}

async function pedirContrasena(nombre: string): Promise<string> {
  for (let intento = 0; intento < 3; intento++) {
    const c1 = await leerOculto(values.temporal ? 'Contraseña temporal (8+ caracteres): ' : 'Contraseña nueva (12+ caracteres): ');
    if (values.temporal) {
      if ([...c1].length < 8) { if (values['contrasena-stdin'] || !interactivo) salir('La contraseña temporal necesita al menos 8 caracteres.'); console.log('Al menos 8 caracteres.'); continue; }
      if (!values['contrasena-stdin'] && interactivo && (await leerOculto('Repítela: ')) !== c1) { console.log('No coinciden.'); continue; }
      return c1;
    }
    if (values['contrasena-stdin'] || !interactivo) {
      const p = values['sin-verificar-filtradas'] ? null : await problemaConContrasena(c1, nombre);
      if (p) salir(p);
      return c1;
    }
    const c2 = await leerOculto('Repítela: ');
    if (c1 !== c2) { console.log('No coinciden.'); continue; }
    if (values['sin-verificar-filtradas'] && c1.length >= 12) return c1;
    const p = await problemaConContrasena(c1, nombre);
    if (!p) return c1;
    console.log(p);
  }
  salir('Demasiados intentos.');
}

async function configurarTotp(nombre: string): Promise<string> {
  const secreto = nuevoSecretoTotp();
  console.log('\nEscanea este código con tu app de autenticación (Google Authenticator, 1Password…):\n');
  console.log(await QRCode.toString(uriTotp(secreto, nombre), { type: 'terminal', small: true }));
  console.log(`O escribe la clave a mano: ${secretoLegible(secreto)}\n`);
  if (!interactivo) return secreto;
  for (let intento = 0; intento < 5; intento++) {
    const codigo = await preguntar('Escribe el código de 6 dígitos que muestra la app: ');
    if (verificarTotp(secreto, nombre, codigo, 0) !== null) return secreto;
    console.log('No coincide. Revisa que la hora de tu teléfono sea automática.');
  }
  salir('No se pudo confirmar el 2FA; no se guardó nada.');
}

function mostrarCodigos(codigos: string[]): void {
  console.log('\nCódigos de recuperación (cada uno sirve UNA vez si pierdes el teléfono).');
  console.log('Guárdalos en un lugar seguro: no se vuelven a mostrar.\n');
  for (const c of codigos) console.log(`  ${c}`);
  console.log('');
}

function exigirNombre(): string {
  const nombre = values.usuario ? normalizarNombre(values.usuario) : '';
  if (!PATRON_NOMBRE.test(nombre)) salir('Indica --usuario: de 3 a 32 caracteres, letras minúsculas, números, punto, guion o guion bajo.');
  return nombre;
}

async function cerrarSesionesDe(usuarioId: string) {
  await bd().delete(sesiones).where(eq(sesiones.usuarioId, usuarioId));
}

try {
  entorno();
  switch (comando) {
    case 'crear': {
      const nombre = exigirNombre();
      const rol = values.rol as Rol;
      if (!(ROLES as readonly string[]).includes(rol)) salir('--rol debe ser owner o editor.');
      if (await buscarPorNombre(nombre)) salir('Ya existe una cuenta con ese usuario.');
      if (!entorno().adminUsuarios.has(nombre)) console.log(`Aviso: ${nombre} no está en ADMIN_USUARIOS; no podrá entrar hasta que lo agregues.`);
      const contrasena = await pedirContrasena(nombre);
      const secreto = await configurarTotp(nombre);
      const { usuario, codigos } = await crearUsuario({ nombre, rol, contrasena, secretoTotp: secreto, temporal: values.temporal });
      await registrar({ accion: 'usuario_creado', usuarioId: usuario.id, ...quien, detalle: { nombre, rol, temporal: values.temporal } });
      mostrarCodigos(codigos);
      console.log(`Cuenta ${rol} creada para ${nombre}.${values.temporal ? ' La contraseña es temporal: al entrar tendrá que elegir una propia.' : ''}`);
      break;
    }
    case 'listar': {
      const filas = await bd().select({ nombre: usuarios.nombre, rol: usuarios.rol, activo: usuarios.activo, ultimoAcceso: usuarios.ultimoAcceso }).from(usuarios).orderBy(usuarios.creado);
      if (!filas.length) console.log('No hay cuentas. Crea una con npm run admin:create.');
      for (const f of filas) console.log(`${f.nombre}\t${f.rol}\t${f.activo ? 'activa' : 'desactivada'}\túltimo acceso: ${f.ultimoAcceso?.toISOString() ?? 'nunca'}`);
      break;
    }
    case 'reset-contrasena': {
      const nombre = exigirNombre();
      const u = (await buscarPorNombre(nombre)) ?? salir('No existe esa cuenta.');
      await cambiarContrasena(u.id, await pedirContrasena(nombre), values.temporal);
      await cerrarSesionesDe(u.id);
      await registrar({ accion: 'usuario_restablecido', usuarioId: u.id, ...quien, detalle: { nombre, que: 'contrasena' } });
      console.log('Contraseña cambiada y sesiones cerradas.');
      break;
    }
    case 'reset-2fa': {
      const nombre = exigirNombre();
      const u = (await buscarPorNombre(nombre)) ?? salir('No existe esa cuenta.');
      const secreto = await configurarTotp(nombre);
      await cambiarSecretoTotp(u.id, secreto, 0);
      const codigos = await regenerarCodigos(u.id);
      await cerrarSesionesDe(u.id);
      await registrar({ accion: 'usuario_restablecido', usuarioId: u.id, ...quien, detalle: { nombre, que: '2fa' } });
      mostrarCodigos(codigos);
      console.log('2FA reconfigurado y sesiones cerradas.');
      break;
    }
    case 'desactivar':
    case 'activar': {
      const nombre = exigirNombre();
      const u = (await buscarPorNombre(nombre)) ?? salir('No existe esa cuenta.');
      await bd().update(usuarios).set({ activo: comando === 'activar' }).where(eq(usuarios.id, u.id));
      if (comando === 'desactivar') await cerrarSesionesDe(u.id);
      await registrar({ accion: comando === 'desactivar' ? 'usuario_desactivado' : 'usuario_restablecido', usuarioId: u.id, ...quien, detalle: { nombre, que: comando } });
      console.log(comando === 'desactivar' ? 'Cuenta desactivada y sesiones cerradas.' : 'Cuenta activada.');
      break;
    }
    default:
      salir('Comandos: crear, listar, reset-contrasena, reset-2fa, desactivar, activar.');
  }
} catch (e) {
  salir(`Error: ${(e as Error).message}`);
} finally {
  await cerrarBd();
}
