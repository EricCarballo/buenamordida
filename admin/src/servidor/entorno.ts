// Lectura y validación de variables de entorno. Falla al arrancar si falta algo esencial,
// en vez de fallar a medias en una petición. Nunca se imprime un valor secreto.
import { z } from 'astro/zod';

const esquema = z.object({
  DATABASE_URL: z.string().min(1, 'DATABASE_URL es obligatoria'),
  ADMIN_USUARIOS: z.string().min(3, 'ADMIN_USUARIOS es obligatoria'),
  SESSION_SECRET: z.string().min(32, 'SESSION_SECRET debe tener al menos 32 caracteres'),
  TURNSTILE_SITE_KEY: z.string().min(1, 'TURNSTILE_SITE_KEY es obligatoria'),
  TURNSTILE_SECRET_KEY: z.string().min(1, 'TURNSTILE_SECRET_KEY es obligatoria'),
  CF_ACCESS_TEAM_DOMAIN: z.string().optional(),
  CF_ACCESS_AUD: z.string().optional(),
  ACCESS_EMAILS: z.string().optional(),
  SESION_INACTIVIDAD_MIN: z.coerce.number().positive().optional(),
  SESION_MAXIMA_HORAS: z.coerce.number().positive().optional(),
  VERCEL: z.string().optional(),
});

export interface Entorno {
  databaseUrl: string;
  /** Nombres de usuario que pueden entrar al panel. */
  adminUsuarios: Set<string>;
  /** Correos que Cloudflare Access deja pasar (segunda revisión, además de la política de Access). */
  accessEmails: Set<string>;
  sessionSecret: string;
  turnstileSiteKey: string;
  turnstileSecretKey: string;
  access: { equipo: string; aud: string } | null;
  /** En Vercel, Cloudflare Access es obligatorio. */
  exigeAccess: boolean;
  inactividadMs: number;
  maximaMs: number;
}

let cache: Entorno | null = null;

export function normalizarEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Nombre de usuario: minúsculas, sin espacios alrededor y en forma Unicode NFKC. */
export function normalizarNombre(nombre: string): string {
  return nombre.normalize('NFKC').trim().toLowerCase();
}

/** 3 a 32 caracteres: letras, números, punto, guion o guion bajo; empieza con letra o número. */
export const PATRON_NOMBRE = /^[a-z0-9][a-z0-9._-]{2,31}$/;

const lista = (s: string | undefined, normalizar: (x: string) => string) =>
  new Set((s ?? '').split(',').map(normalizar).filter(Boolean));

export function entorno(): Entorno {
  if (cache) return cache;
  const r = esquema.safeParse(process.env);
  if (!r.success) {
    const faltan = r.error.issues.map((i) => i.message).join('; ');
    throw new Error(`Configuración incompleta del panel: ${faltan}`);
  }
  const v = r.data;
  if (v.VERCEL && !v.ACCESS_EMAILS) throw new Error('Configuración incompleta del panel: ACCESS_EMAILS es obligatoria en Vercel');
  const access = v.CF_ACCESS_TEAM_DOMAIN && v.CF_ACCESS_AUD
    ? { equipo: v.CF_ACCESS_TEAM_DOMAIN.replace(/^https?:\/\//, '').replace(/\/$/, ''), aud: v.CF_ACCESS_AUD }
    : null;
  // Los límites solo se pueden acortar: 30 min de inactividad y 12 h absolutas como máximo.
  const inactividadMin = Math.min(v.SESION_INACTIVIDAD_MIN ?? 30, 30);
  const maximaHoras = Math.min(v.SESION_MAXIMA_HORAS ?? 12, 12);
  cache = {
    databaseUrl: v.DATABASE_URL,
    adminUsuarios: lista(v.ADMIN_USUARIOS, normalizarNombre),
    accessEmails: lista(v.ACCESS_EMAILS, normalizarEmail),
    sessionSecret: v.SESSION_SECRET,
    turnstileSiteKey: v.TURNSTILE_SITE_KEY,
    turnstileSecretKey: v.TURNSTILE_SECRET_KEY,
    access,
    exigeAccess: Boolean(v.VERCEL),
    inactividadMs: inactividadMin * 60_000,
    maximaMs: maximaHoras * 3_600_000,
  };
  return cache;
}
