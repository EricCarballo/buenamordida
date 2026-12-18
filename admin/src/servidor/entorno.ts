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
  // Deploy Hook de Vercel del proyecto de la landing: publicar lo llama para recompilar el sitio.
  // Fotos subidas (Cloudflare R2, API compatible con S3). Todas o ninguna.
  R2_ACCOUNT_ID: z.string().regex(/^[0-9a-f]{32}$/, 'R2_ACCOUNT_ID debe ser el ID de cuenta de Cloudflare (32 caracteres hex)').optional(),
  R2_BUCKET: z.string().regex(/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/, 'R2_BUCKET no es un nombre de bucket válido').optional(),
  R2_ACCESS_KEY_ID: z.string().min(16).optional(),
  R2_SECRET_ACCESS_KEY: z.string().min(32).optional(),
  R2_PUBLIC_URL: z.string().regex(/^https:\/\/[a-z0-9.-]+$/, 'R2_PUBLIC_URL debe ser https://dominio, sin "/" al final').optional(),
  // Token de Cloudflare de SOLO LECTURA para la página de Configuración (dominio, plan y pagos).
  CLOUDFLARE_LECTURA_TOKEN: z.string().min(20, 'CLOUDFLARE_LECTURA_TOKEN no parece un token de Cloudflare').optional(),
  VERCEL_DEPLOY_HOOK_URL: z.string().regex(/^https:\/\/api\.vercel\.com\/v1\/integrations\/deploy\/[A-Za-z0-9_\/-]+$/, 'VERCEL_DEPLOY_HOOK_URL debe ser un Deploy Hook de Vercel (https://api.vercel.com/v1/integrations/deploy/…)').optional(),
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
  /** Sin hook (local), publicar guarda la publicación pero no recompila la landing. */
  deployHook: string | null;
  /** Token de solo lectura de Cloudflare. Sin él, Configuración explica cómo conectarlo. */
  cloudflareLectura: string | null;
  /** Bucket de R2 para las fotos subidas. Sin él (local), se guardan en admin/.medios. */
  r2: { cuenta: string; bucket: string; llave: string; secreto: string; urlPublica: string } | null;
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
  const r2Vars = [v.R2_ACCOUNT_ID, v.R2_BUCKET, v.R2_ACCESS_KEY_ID, v.R2_SECRET_ACCESS_KEY, v.R2_PUBLIC_URL];
  if (r2Vars.some(Boolean) && !r2Vars.every(Boolean)) {
    throw new Error('Configuración incompleta del panel: R2 necesita R2_ACCOUNT_ID, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY y R2_PUBLIC_URL juntas');
  }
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
    deployHook: v.VERCEL_DEPLOY_HOOK_URL ?? null,
    cloudflareLectura: v.CLOUDFLARE_LECTURA_TOKEN ?? null,
    r2: v.R2_ACCOUNT_ID && v.R2_BUCKET && v.R2_ACCESS_KEY_ID && v.R2_SECRET_ACCESS_KEY && v.R2_PUBLIC_URL
      ? { cuenta: v.R2_ACCOUNT_ID, bucket: v.R2_BUCKET, llave: v.R2_ACCESS_KEY_ID, secreto: v.R2_SECRET_ACCESS_KEY, urlPublica: v.R2_PUBLIC_URL }
      : null,
  };
  return cache;
}
