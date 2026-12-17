// Consentimiento de cookies y Google Analytics 4 con Consent Mode v2 en modo básico:
// gtag.js no se descarga hasta que la persona acepta las cookies analíticas. Los permisos de
// anuncios (ad_storage, ad_user_data, ad_personalization) se quedan siempre en "denied".
// Interfaz (componentes/layout/Consentimiento.astro): un aviso no modal al llegar y un panel
// modal "Configurar cookies", que también abre el botón del pie de página.

const CLAVE = 'consent_v1';
/** Sube sola al publicar un cambio de la política de cookies desde el panel: el aviso vuelve a aparecer. */
const VERSION_POLITICA = Number(document.documentElement.dataset.versionConsentimiento) || 1;
const VIGENCIA_MS = 365 * 24 * 60 * 60 * 1000;

interface Eleccion {
  version: number;
  fecha: string;
  analiticas: boolean;
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let enMemoria: Eleccion | null = null;
let gaCargado = false;
let gaActivo = false;

function leer(): Eleccion | null {
  try {
    const crudo = localStorage.getItem(CLAVE);
    if (!crudo) return enMemoria;
    const e = JSON.parse(crudo) as Partial<Eleccion>;
    const fecha = Date.parse(String(e.fecha));
    const vigente = Number.isFinite(fecha) && Date.now() - fecha < VIGENCIA_MS;
    return e.version === VERSION_POLITICA && typeof e.analiticas === 'boolean' && vigente ? (e as Eleccion) : null;
  } catch {
    return enMemoria;
  }
}

function guardar(analiticas: boolean): void {
  enMemoria = { version: VERSION_POLITICA, fecha: new Date().toISOString(), analiticas };
  try {
    localStorage.setItem(CLAVE, JSON.stringify(enMemoria));
  } catch {
    // Sin almacenamiento (modo privado estricto): la elección vale solo para esta visita.
  }
}

// ——— Google Analytics ———

function prepararGtag(): (...args: unknown[]) => void {
  window.dataLayer = window.dataLayer ?? [];
  if (!window.gtag) {
    // gtag necesita recibir el objeto `arguments`, no un arreglo.
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer!.push(arguments);
    };
    window.gtag('consent', 'default', {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'denied',
    });
  }
  return window.gtag;
}

const bloquearGa = (id: string, bloquear: boolean): void => {
  (window as unknown as Record<string, boolean>)[`ga-disable-${id}`] = bloquear;
};

function activarAnalitica(id: string): void {
  if (!id) return;
  const gtag = prepararGtag();
  bloquearGa(id, false);
  gtag('consent', 'update', { analytics_storage: 'granted' });
  gaActivo = true;
  if (gaCargado) return;
  gaCargado = true;
  gtag('js', new Date());
  gtag('config', id, { allow_google_signals: false, allow_ad_personalization_signals: false });
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.append(script);
}

function retirarAnalitica(id: string): void {
  gaActivo = false;
  window.gtag?.('consent', 'update', { analytics_storage: 'denied' });
  if (id) bloquearGa(id, true);
  borrarCookiesGa();
}

/** Borra _ga, _ga_<ID> (y las antiguas _gid/_gat) en el dominio actual y sus dominios padre. */
function borrarCookiesGa(): void {
  const nombres = document.cookie
    .split(';')
    .map((c) => c.split('=')[0]?.trim() ?? '')
    .filter((n) => /^_ga($|_)|^_gid$|^_gat/.test(n));
  if (!nombres.length) return;
  const partes = location.hostname.split('.');
  const dominios = [''];
  for (let i = 0; i < partes.length - 1; i++) {
    const d = partes.slice(i).join('.');
    dominios.push(`; domain=${d}`, `; domain=.${d}`);
  }
  nombres.forEach((n) => dominios.forEach((d) => (document.cookie = `${n}=; Max-Age=0; path=/${d}`)));
}

/** Clics a WhatsApp (conversión) e Instagram, solo con las analíticas aceptadas. */
function medirClics(): void {
  document.addEventListener(
    'click',
    (e) => {
      if (!gaActivo || !window.gtag) return;
      const a = (e.target as Element | null)?.closest<HTMLAnchorElement>('a[href]');
      if (!a) return;
      const seccion = a.closest('section');
      const ubicacion = a.closest('header')
        ? 'cabecera'
        : a.closest('footer')
          ? 'pie'
          : seccion?.id || seccion?.getAttribute('aria-labelledby')?.replace(/^titulo-/, '') || 'otro';
      if (/wa\.me|whatsapp\.com/.test(a.href)) window.gtag('event', 'generate_lead', { metodo: 'whatsapp', ubicacion });
      else if (/instagram\.com/.test(a.href)) window.gtag('event', 'click_instagram', { ubicacion });
    },
    { capture: true },
  );
}

// ——— Interfaz ———

function alTerminarCarga(fn: () => void): void {
  const raiz = document.documentElement;
  if (!raiz.classList.contains('cargando')) return fn();
  const observador = new MutationObserver(() => {
    if (raiz.classList.contains('cargando')) return;
    observador.disconnect();
    fn();
  });
  observador.observe(raiz, { attributes: true, attributeFilter: ['class'] });
}

export function iniciarConsentimiento(): void {
  const banner = document.querySelector<HTMLElement>('[data-consentimiento-banner]');
  const panel = document.querySelector<HTMLDialogElement>('[data-consentimiento-panel]');
  const aviso = document.querySelector<HTMLElement>('[data-consentimiento-aviso]');
  if (!banner || !panel) return;

  const raiz = document.documentElement;
  const idGa = panel.dataset.gaId ?? '';
  const interruptor = panel.querySelector<HTMLButtonElement>('[data-interruptor="analiticas"]');
  const tituloBanner = banner.querySelector<HTMLElement>('[data-consentimiento-titulo]');
  const tituloPanel = panel.querySelector<HTMLElement>('[data-consentimiento-titulo]');
  let abridor: HTMLElement | null = null;
  let ocultarAviso = 0;

  medirClics();

  const aplicar = (analiticas: boolean): void => (analiticas ? activarAnalitica(idGa) : retirarAnalitica(idGa));
  const enfocarInicio = (): void => document.querySelector<HTMLElement>('.saltar')?.focus({ preventScroll: true });

  const anunciar = (texto: string): void => {
    if (!aviso) return;
    window.clearTimeout(ocultarAviso);
    aviso.textContent = '';
    // Pausa corta: el lector de pantalla anuncia el cambio aunque el texto se repita, y para
    // entonces el panel modal ya se cerró (mientras está abierto, el resto de la página es inerte).
    window.setTimeout(() => {
      aviso.textContent = texto;
      aviso.classList.add('visible');
    }, 150);
    ocultarAviso = window.setTimeout(() => aviso.classList.remove('visible'), 4500);
  };

  // Mientras se ve el aviso, la página guarda abajo su alto: nada queda tapado sin remedio.
  const medirEspacio = (): void => {
    const alto = banner.hidden ? 0 : Math.ceil(banner.getBoundingClientRect().height) + 16;
    raiz.style.setProperty('--alto-consentimiento', `${alto}px`);
    document.dispatchEvent(new CustomEvent('bm:diseno'));
  };
  const observadorAlto = new ResizeObserver(medirEspacio);

  const mostrarBanner = (): void => {
    banner.hidden = false;
    raiz.classList.add('con-consentimiento');
    observadorAlto.observe(banner);
    tituloBanner?.focus({ preventScroll: true });
  };

  const ocultarBanner = (): void => {
    if (banner.hidden) return;
    const teniaFoco = banner.contains(document.activeElement);
    banner.hidden = true;
    raiz.classList.remove('con-consentimiento');
    observadorAlto.unobserve(banner);
    medirEspacio();
    if (teniaFoco) enfocarInicio();
  };

  const decidir = (analiticas: boolean): void => {
    guardar(analiticas);
    aplicar(analiticas);
    ocultarBanner();
    anunciar(
      analiticas
        ? 'Preferencias guardadas. Aceptaste las cookies analíticas.'
        : 'Preferencias guardadas. Solo usamos lo necesario, sin cookies analíticas.',
    );
  };

  const pintarInterruptor = (activo: boolean): void => {
    if (!interruptor) return;
    interruptor.setAttribute('aria-checked', String(activo));
    const estado = interruptor.querySelector('[data-estado]');
    if (estado) estado.textContent = activo ? 'Activadas' : 'Desactivadas';
  };

  const abrirPanel = (desde: HTMLElement | null): void => {
    if (panel.open) return;
    abridor = desde;
    pintarInterruptor(leer()?.analiticas ?? false);
    panel.showModal();
    document.dispatchEvent(new CustomEvent('bm:dialogo', { detail: { abierto: true } }));
    tituloPanel?.focus();
  };

  // Esc (evento cancel nativo) y los botones cierran el panel; el foco vuelve a quien lo abrió.
  panel.addEventListener('close', () => {
    document.dispatchEvent(new CustomEvent('bm:dialogo', { detail: { abierto: false } }));
    const visible = abridor?.isConnected && abridor.getClientRects().length > 0;
    if (visible) abridor!.focus();
    else enfocarInicio();
    abridor = null;
  });

  // El foco no sale del panel mientras está abierto.
  panel.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const enfocables = [...panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter(
      (el) => el.getClientRects().length > 0,
    );
    const primero = enfocables[0];
    const ultimo = enfocables[enfocables.length - 1];
    if (!primero || !ultimo) return;
    const activo = document.activeElement;
    if (e.shiftKey && (activo === primero || activo === tituloPanel)) {
      e.preventDefault();
      ultimo.focus();
    } else if (!e.shiftKey && activo === ultimo) {
      e.preventDefault();
      primero.focus();
    }
  });

  interruptor?.addEventListener('click', () => pintarInterruptor(interruptor.getAttribute('aria-checked') !== 'true'));

  document.addEventListener('click', (e) => {
    const el = (e.target as Element | null)?.closest<HTMLElement>('[data-consentimiento], [data-abrir-consentimiento]');
    if (!el) return;
    if (el.hasAttribute('data-abrir-consentimiento')) return abrirPanel(el);
    switch (el.dataset.consentimiento) {
      case 'aceptar':
        return decidir(true);
      case 'rechazar':
        return decidir(false);
      case 'configurar':
        return abrirPanel(el);
      case 'guardar':
        decidir(interruptor?.getAttribute('aria-checked') === 'true');
        return panel.close();
      case 'cancelar':
        return panel.close();
    }
  });

  const actual = leer();
  if (actual) aplicar(actual.analiticas);
  // Sin elección guardada, el aviso sale en cada visita poco después de la pantalla de carga.
  // (Si aún no hay ID de Google Analytics, aceptar se guarda pero no carga nada.)
  else alTerminarCarga(() => window.setTimeout(mostrarBanner, 700));
}
