// Esquema de la base de datos del panel: acceso, sesiones, bitácora (fase 1), contenido (fase 2) y
// fotos subidas (fase 3).
import { sql } from 'drizzle-orm';
import { bigint, bigserial, boolean, check, index, integer, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const ROLES = ['owner', 'editor'] as const;
export type Rol = (typeof ROLES)[number];

export const usuarios = pgTable('usuarios', {
  id: uuid('id').primaryKey().defaultRandom(),
  nombre: text('nombre').notNull().unique(),
  rol: text('rol').$type<Rol>().notNull(),
  hashContrasena: text('hash_contrasena').notNull(),
  /** Secreto TOTP cifrado con AES-256-GCM (llave derivada de SESSION_SECRET). */
  totpSecreto: text('totp_secreto').notNull(),
  /** Último paso de 30 s aceptado: un mismo código no sirve dos veces. */
  totpUltimoPaso: bigint('totp_ultimo_paso', { mode: 'number' }).notNull().default(0),
  activo: boolean('activo').notNull().default(true),
  creado: timestamp('creado', { withTimezone: true }).notNull().defaultNow(),
  contrasenaCambiada: timestamp('contrasena_cambiada', { withTimezone: true }).notNull().defaultNow(),
  /** Cuenta creada (o restablecida) con una contraseña temporal: al entrar debe elegir una propia. */
  debeCambiarContrasena: boolean('debe_cambiar_contrasena').notNull().default(false),
  ultimoAcceso: timestamp('ultimo_acceso', { withTimezone: true }),
  ultimoAccesoIp: text('ultimo_acceso_ip'),
}, (t) => [check('usuarios_rol_valido', sql`${t.rol} in ('owner', 'editor')`)]);

export const codigosRecuperacion = pgTable('codigos_recuperacion', {
  id: uuid('id').primaryKey().defaultRandom(),
  usuarioId: uuid('usuario_id').notNull().references(() => usuarios.id, { onDelete: 'cascade' }),
  /** HMAC-SHA256 del código; el código en claro solo se muestra una vez. */
  hash: text('hash').notNull(),
  usadoEn: timestamp('usado_en', { withTimezone: true }),
}, (t) => [index('codigos_usuario_idx').on(t.usuarioId)]);

export const ESTADOS_SESION = ['pendiente_2fa', 'activa'] as const;
export type EstadoSesion = (typeof ESTADOS_SESION)[number];

export const sesiones = pgTable('sesiones', {
  /** HMAC-SHA256 del token de la cookie: la base nunca guarda el token. */
  id: text('id').primaryKey(),
  /** Identificador visible en "Sesiones activas" (no sirve para suplantar la sesión). */
  idPublico: uuid('id_publico').notNull().defaultRandom().unique(),
  usuarioId: uuid('usuario_id').notNull().references(() => usuarios.id, { onDelete: 'cascade' }),
  estado: text('estado').$type<EstadoSesion>().notNull(),
  csrf: text('csrf').notNull(),
  creada: timestamp('creada', { withTimezone: true }).notNull().defaultNow(),
  ultimaActividad: timestamp('ultima_actividad', { withTimezone: true }).notNull().defaultNow(),
  expiraEn: timestamp('expira_en', { withTimezone: true }).notNull(),
  ip: text('ip'),
  userAgent: text('user_agent'),
  intentos2fa: integer('intentos_2fa').notNull().default(0),
}, (t) => [
  index('sesiones_usuario_idx').on(t.usuarioId),
  check('sesiones_estado_valido', sql`${t.estado} in ('pendiente_2fa', 'activa')`),
]);

export const intentosLogin = pgTable('intentos_login', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  /** "ip:<dirección>" o "cuenta:<usuario normalizado>" (exista o no la cuenta). */
  clave: text('clave').notNull(),
  exito: boolean('exito').notNull(),
  creado: timestamp('creado', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('intentos_clave_fecha_idx').on(t.clave, t.creado)]);

/** Bitácora inmutable: un trigger impide modificarla o vaciarla (ver migraciones). */
export const bitacora = pgTable('bitacora', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  fecha: timestamp('fecha', { withTimezone: true }).notNull().defaultNow(),
  usuarioId: uuid('usuario_id'),
  nombre: text('nombre'),
  accion: text('accion').notNull(),
  detalle: jsonb('detalle').$type<Record<string, unknown>>(),
  ip: text('ip'),
  userAgent: text('user_agent'),
}, (t) => [index('bitacora_fecha_idx').on(t.fecha), index('bitacora_accion_idx').on(t.accion)]);

// Fase 2: contenido de la landing.

/** Borrador de cada documento (negocio, portada, privacidad…). Uno por clave; se guarda con revisión
 *  para que dos personas editando a la vez no se pisen sin darse cuenta. */
export const contenidoBorradores = pgTable('contenido_borradores', {
  clave: text('clave').primaryKey(),
  datos: jsonb('datos').$type<unknown>().notNull(),
  revision: integer('revision').notNull().default(1),
  actualizado: timestamp('actualizado', { withTimezone: true }).notNull().defaultNow(),
  actualizadoPor: uuid('actualizado_por').references(() => usuarios.id, { onDelete: 'set null' }),
});

/** Cada publicación guarda el sitio completo. Es inmutable (trigger): restaurar crea una nueva.
 *  La landing lee la última al compilar, con un usuario de solo lectura. */
export const publicaciones = pgTable('publicaciones', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  creada: timestamp('creada', { withTimezone: true }).notNull().defaultNow(),
  usuarioId: uuid('usuario_id'),
  nombre: text('nombre'),
  nota: text('nota'),
  datos: jsonb('datos').$type<unknown>().notNull(),
  versionConsentimiento: integer('version_consentimiento').notNull(),
  /** Si salió de "Restaurar", el id de la publicación original. */
  restauradaDe: bigint('restaurada_de', { mode: 'number' }),
}, (t) => [check('publicaciones_version_valida', sql`${t.versionConsentimiento} >= 1`)]);

/** Fotos subidas desde el panel. Los archivos viven en R2 (o en admin/.medios en local); aquí queda
 *  el registro para volver a elegirlas. "archivo" es el valor que se guarda en el contenido. */
export const medios = pgTable('medios', {
  id: uuid('id').primaryKey(),
  archivo: text('archivo').notNull().unique(),
  /** Nombre original, limpio y recortado, solo para reconocerla en la lista. */
  nombre: text('nombre').notNull(),
  ancho: integer('ancho').notNull(),
  alto: integer('alto').notNull(),
  /** Peso del archivo original que se subió. */
  bytes: integer('bytes').notNull(),
  creado: timestamp('creado', { withTimezone: true }).notNull().defaultNow(),
  subidoPor: uuid('subido_por').references(() => usuarios.id, { onDelete: 'set null' }),
}, (t) => [
  index('medios_creado_idx').on(t.creado),
  check('medios_medidas_validas', sql`${t.ancho} between 1 and 1600 and ${t.alto} between 1 and 16000 and ${t.bytes} between 1 and 5242880`),
]);
