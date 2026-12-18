// Lectura de Cloudflare para Configuración, con respuestas simuladas (no se conecta a Cloudflare).
import 'dotenv/config';
import { afterEach, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';

process.env.CLOUDFLARE_LECTURA_TOKEN = 'token-de-prueba-que-no-existe-0000';
const cf = await import('../src/servidor/cloudflare');

type Respuesta = { ok: boolean; cuerpo: unknown };
let respuestas: Record<string, Respuesta> = {};
const pedidas: string[] = [];
const original = globalThis.fetch;

before(() => {
  globalThis.fetch = (async (url: string | URL) => {
    const ruta = String(url).replace('https://api.cloudflare.com/client/v4', '');
    pedidas.push(ruta);
    const r = Object.entries(respuestas).find(([k]) => ruta.startsWith(k))?.[1] ?? { ok: false, cuerpo: { success: false } };
    return new Response(JSON.stringify(r.cuerpo), { status: r.ok ? 200 : 403 });
  }) as typeof fetch;
});
afterEach(() => { cf.olvidarCloudflare(); pedidas.length = 0; });

const ZONA = { ok: true, cuerpo: { success: true, result: [{ account: { id: 'cuenta-ejemplo' }, plan: { name: 'Free Website', price: 0, currency: 'USD' } }] } };
const PAGOS = {
  ok: true,
  cuerpo: {
    success: true,
    result: [
      // Como las da Cloudflare: facturas sin descripción.
      { occurred_at: '2026-01-02T10:00:00Z', amount: 5, amount_remaining: 5, currency: 'usd', type: 'invoice', status: 'OPEN' },
      { occurred_at: '2026-12-14T20:09:13Z', amount: 11.17, amount_remaining: 0, currency: 'usd', type: 'invoice', status: 'CLOSED' },
    ],
  },
};

describe('Cloudflare en Configuración', () => {
  test('lee el dominio, el plan y los pagos (del más reciente al más antiguo)', async () => {
    respuestas = {
      '/zones?name=buenamordida.com': ZONA,
      '/accounts/cuenta-ejemplo/registrar/domains/buenamordida.com': { ok: true, cuerpo: { success: true, result: { registered_at: '2026-12-14T20:09:20Z', created_at: '2026-12-14T20:09:20Z', expires_at: '2027-12-14T20:09:20Z', payment_expires_at: '2027-12-14T20:09:20Z', auto_renew: true, privacy: true, registry_statuses: 'clienttransferprohibited,addperiod' } } },
      '/user/billing/history': PAGOS,
    };
    const d = await cf.datosCloudflare();
    assert.ok(d);
    assert.deepEqual(d.faltan, []);
    assert.equal(d.plan?.nombre, 'Free Website');
    assert.equal(d.plan?.precio?.cantidad, 0);
    assert.equal(d.dominio?.vence?.toISOString(), '2027-12-14T20:09:20.000Z');
    assert.equal(d.dominio?.compra?.toISOString(), '2026-12-14T20:09:20.000Z');
    assert.equal(d.dominio?.renovacionAutomatica, true);
    assert.equal(d.dominio?.bloqueado, true);
    assert.equal(d.dominio?.privado, true);
    // Cloudflare no da el precio de renovación: se usa lo que se pagó al comprarlo.
    assert.equal(d.dominio?.renovacion, null);
    assert.deepEqual(d.cargos?.map((c) => c.concepto), ['Compra del dominio buenamordida.com', 'Factura de Cloudflare']);
    assert.equal(d.cargos?.[0]?.monto.moneda, 'USD');
    assert.equal(d.cargos?.[1]?.pendiente, 5);
    assert.equal(cf.ultimoPagoDelDominio(d.cargos)?.monto.cantidad, 11.17);
    // La segunda visita no vuelve a consultar Cloudflare.
    const antes = pedidas.length;
    await cf.datosCloudflare();
    assert.equal(pedidas.length, antes);
  });

  test('sin permiso para el registro del dominio, lo dice y sigue mostrando los pagos', async () => {
    respuestas = { '/zones?name=buenamordida.com': ZONA, '/user/billing/history': PAGOS };
    const d = await cf.datosCloudflare();
    assert.ok(d);
    assert.deepEqual(d.faltan, ['dominio']);
    assert.equal(d.dominio, null);
    assert.equal(d.cargos?.length, 2);
    // Sin la fecha de compra no se puede saber qué factura fue la del dominio.
    assert.equal(cf.ultimoPagoDelDominio(d.cargos), null);
  });

  test('si Cloudflare no responde, no truena: marca todo como faltante', async () => {
    respuestas = {};
    const d = await cf.datosCloudflare();
    assert.deepEqual(d?.faltan, ['zona', 'dominio', 'pagos']);
    assert.equal(d?.cargos, null);
  });

  test('días que faltan para la renovación', () => {
    const ahora = Date.parse('2027-12-01T12:00:00Z');
    assert.equal(cf.diasHasta(new Date('2027-12-14T20:00:00Z'), ahora), 13);
    assert.equal(cf.diasHasta(new Date('2027-11-30T12:00:00Z'), ahora), -1);
  });
});

process.on('exit', () => { globalThis.fetch = original; });
