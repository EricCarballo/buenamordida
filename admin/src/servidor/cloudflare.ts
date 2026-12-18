// Datos del dominio y de los pagos en Cloudflare para la página de Configuración.
// Solo lectura: el token del panel (CLOUDFLARE_LECTURA_TOKEN) no puede cambiar nada en Cloudflare.
// Se guarda en memoria unos minutos para no consultar Cloudflare en cada visita.
import { entorno } from './entorno';

export const DOMINIO = 'buenamordida.com';
const API = 'https://api.cloudflare.com/client/v4';
const VIGENCIA_MS = 10 * 60_000;
const REINTENTO_MS = 60_000;

export interface Monto { cantidad: number; moneda: string }
export interface Dominio {
  nombre: string;
  compra: Date | null;
  vence: Date | null;
  renovacionAutomatica: boolean | null;
  bloqueado: boolean | null;
  /** Datos del dueño ocultos en el WHOIS público. */
  privado: boolean | null;
  /** Costo de renovar, si Cloudflare lo informa. */
  renovacion: Monto | null;
}
export interface Cargo { fecha: Date; concepto: string; monto: Monto; tipo: string; dominio: string | null; /** Lo que falta pagar de esta factura. */ pendiente: number }
export type Parte = 'zona' | 'dominio' | 'pagos';
export interface DatosCloudflare {
  /** Plan de la zona de Cloudflare (p. ej. "Free Website"). */
  plan: { nombre: string; precio: Monto | null } | null;
  dominio: Dominio | null;
  /** Cargos de la cuenta, del más reciente al más antiguo. */
  cargos: Cargo[] | null;
  /** Lo que no se pudo leer (permiso faltante o Cloudflare sin responder), para decirlo en la página. */
  faltan: Parte[];
  consultado: Date;
}

let cache: { datos: DatosCloudflare; hasta: number } | null = null;

async function pedir<T>(token: string, ruta: string): Promise<T | null> {
  try {
    const r = await fetch(`${API}${ruta}`, { headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(5000) });
    const j = (await r.json()) as { success?: boolean; result?: T };
    return r.ok && j.success ? (j.result ?? null) : null;
  } catch {
    return null;
  }
}

const fecha = (x: unknown): Date | null => {
  if (typeof x !== 'string') return null;
  const d = new Date(x);
  return Number.isNaN(d.getTime()) ? null : d;
};
const siNo = (x: unknown): boolean | null => (typeof x === 'boolean' ? x : null);
const numero = (x: unknown): number | null => {
  const n = typeof x === 'string' ? Number(x) : x;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
};

/** El costo de renovar viene en `fees` (según la versión de la API, como número o como objeto con monto y moneda). */
function costoRenovacion(d: Record<string, unknown>): Monto | null {
  const fees = (d.fees ?? {}) as Record<string, unknown>;
  for (const c of [fees.renewal_fee, fees.renewal, d.renewal_fee]) {
    const n = numero(c);
    if (n && n > 0) return { cantidad: n, moneda: 'USD' };
    if (c && typeof c === 'object') {
      const o = c as Record<string, unknown>;
      const m = numero(o.amount ?? o.price ?? o.value);
      if (m && m > 0) return { cantidad: m, moneda: String(o.currency ?? 'USD') };
    }
  }
  return null;
}

/** Consulta Cloudflare. Devuelve null si el panel no tiene token (en local, normalmente). */
export async function datosCloudflare(): Promise<DatosCloudflare | null> {
  const token = entorno().cloudflareLectura;
  if (!token) return null;
  if (cache && cache.hasta > Date.now()) return cache.datos;

  const faltan: Parte[] = [];
  const zonas = await pedir<{ account?: { id?: string }; plan?: { name?: string; price?: number; currency?: string } }[]>(token, `/zones?name=${DOMINIO}`);
  const zona = zonas?.[0] ?? null;
  if (!zona) faltan.push('zona');
  const cuenta = zona?.account?.id;
  const [registro, historial] = await Promise.all([
    cuenta ? pedir<Record<string, unknown>>(token, `/accounts/${cuenta}/registrar/domains/${DOMINIO}`) : Promise.resolve(null),
    pedir<Record<string, unknown>[]>(token, '/user/billing/history?per_page=50'),
  ]);
  if (!registro) faltan.push('dominio');
  if (!historial) faltan.push('pagos');

  const precioPlan = numero(zona?.plan?.price);
  const compra = registro ? (fecha(registro.registered_at) ?? fecha(registro.created_at)) : null;
  const datos: DatosCloudflare = {
    plan: zona?.plan?.name ? { nombre: zona.plan.name, precio: precioPlan === null ? null : { cantidad: precioPlan, moneda: zona.plan.currency ?? 'USD' } } : null,
    dominio: registro
      ? {
          nombre: DOMINIO,
          compra: fecha(registro.registered_at) ?? fecha(registro.created_at),
          // Cuándo hay que pagar: Cloudflare lo da aparte de la fecha de vencimiento del registro.
          vence: fecha(registro.payment_expires_at) ?? fecha(registro.expires_at),
          renovacionAutomatica: siNo(registro.auto_renew),
          bloqueado: siNo(registro.locked) ?? (typeof registro.registry_statuses === 'string' ? /clienttransferprohibited/i.test(registro.registry_statuses) : null),
          privado: siNo(registro.privacy),
          renovacion: costoRenovacion(registro),
        }
      : null,
    cargos: historial
      ? historial
          .map((h) => ({
            fecha: fecha(h.occurred_at),
            concepto: typeof h.description === 'string' && h.description ? h.description : h.type === 'invoice' ? 'Factura de Cloudflare' : 'Cargo de Cloudflare',
            monto: { cantidad: numero(h.amount) ?? 0, moneda: String(h.currency ?? 'USD').toUpperCase() },
            tipo: String(h.type ?? ''),
            dominio: typeof (h.zone as { name?: unknown } | undefined)?.name === 'string' ? (h.zone as { name: string }).name : null,
            pendiente: numero(h.amount_remaining) ?? 0,
          }))
          .filter((c): c is Cargo => c.fecha !== null)
          .map((c) => (compra && !c.dominio && Math.abs(c.fecha.getTime() - compra.getTime()) < 2 * 86_400_000 ? { ...c, dominio: DOMINIO, concepto: `Compra del dominio ${DOMINIO}` } : c))
          .sort((a, b) => b.fecha.getTime() - a.fecha.getTime())
      : null,
    faltan,
    consultado: new Date(),
  };
  // Si algo faltó, se vuelve a intentar pronto (puede ser un tropiezo de la red).
  cache = { datos, hasta: Date.now() + (faltan.length ? REINTENTO_MS : VIGENCIA_MS) };
  return datos;
}

/** Lo último que se pagó por el dominio (registro o renovación), para cuando Cloudflare no da el costo. */
export function ultimoPagoDelDominio(cargos: Cargo[] | null): Cargo | null {
  return cargos?.find((c) => c.monto.cantidad > 0 && (c.dominio === DOMINIO || c.concepto.toLowerCase().includes(DOMINIO))) ?? null;
}

/** Días completos que faltan para una fecha (negativo si ya pasó). */
export function diasHasta(d: Date, ahora = Date.now()): number {
  return Math.floor((d.getTime() - ahora) / 86_400_000);
}

/** Para las pruebas: olvida lo guardado en memoria. */
export function olvidarCloudflare(): void {
  cache = null;
}
