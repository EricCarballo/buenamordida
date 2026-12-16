// Esquema de la base de datos del panel (fase 1: acceso, sesiones y bitácora).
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
