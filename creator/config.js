import { PRICE_LABEL, WHATSAPP_NUMBER } from './price.js';

export const STORAGE_KEY = 'kip-scene-studio-v1';
export const LOGO_URL_BUDGET = 20000;

export const COLOR_FIELDS = [
  ['accent', 'Titlul evidențiat și chenarele', '#ffd34f'],
  ['text', 'Textul principal', '#f6f3e9'],
  ['muted', 'Textul secundar', '#a6a8a6'],
  ['left', 'Linia din stânga', '#00d9f5'],
  ['right', 'Linia din dreapta', '#ff7a26'],
  ['bg', 'Fundalul', '#080a0b']
];

export const SCENE_ORDER = ['start', 'pause', 'end'];

export const SCENE_DEFAULTS = {
  start: {
    label: 'Starting soon',
    status: 'STREAM STARTING',
    title: 'ÎNCEPEM',
    accent: 'IMEDIAT',
    subtitle: 'Pregătește-te. Intrăm în joc în curând.',
    panelLabelOn: 'LIVE-UL PORNEȘTE ÎN',
    panelLabelOff: 'ÎN CÂT DE CURÂND',
    panel: 'INTRĂM ÎN JOC',
    countdown: true,
    seconds: 180,
    bio: ['LIVE PE TOATE PLATFORMELE', 'LINK ÎN BIO']
  },
  pause: {
    label: 'Pauză',
    status: 'PAUZĂ',
    title: 'PAUZĂ',
    accent: 'REVIN IMEDIAT',
    subtitle: 'Stai pe live. Revin în câteva minute.',
    panelLabelOn: 'PAUZĂ',
    panelLabelOff: 'PAUZĂ',
    panel: 'NU ÎNCHIDE LIVE-UL.',
    countdown: false,
    seconds: 180,
    bio: ['REVIN DUPĂ PAUZĂ', 'LINK ÎN BIO']
  },
  end: {
    label: 'Ending',
    status: 'PE DATA VIITOARE',
    title: 'STREAM',
    accent: 'ÎNCHEIAT',
    subtitle: 'Mulțumesc că ai făcut parte din joc.',
    panelLabelOn: 'MULȚUMESC CĂ AI FOST AICI',
    panelLabelOff: 'MULȚUMESC CĂ AI FOST AICI',
    panel: 'NE VEDEM LA URMĂTORUL LIVE.',
    countdown: false,
    seconds: 180,
    bio: ['NE GĂSEȘTI PE TOATE PLATFORMELE', 'LINK ÎN BIO']
  }
};

const LIMITS = { title: 18, accent: 18, subtitle: 90, panel: 64, handle: 32, name: 40, phone: 24, notes: 400 };

export function clamp(value, min, max) {
  const n = Number(value);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

function clip(value, max) {
  return String(value ?? '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function color(value, fallback) {
  const v = String(value ?? '').trim().toLowerCase();
  return /^#[0-9a-f]{6}$/.test(v) ? v : fallback;
}

function blankText(sceneId) {
  const src = SCENE_DEFAULTS[sceneId];
  return {
    title: src.title,
    accent: src.accent,
    subtitle: src.subtitle,
    panel: src.panel,
    countdown: src.countdown,
    seconds: src.seconds
  };
}

export function defaultColors() {
  return Object.fromEntries(COLOR_FIELDS.map(([key, , fallback]) => [key, fallback]));
}

export function defaultState() {
  return {
    scene: 'start',
    scenes: {
      start: blankText('start'),
      pause: blankText('pause'),
      end: blankText('end')
    },
    socials: { tiktok: '', kick: '', youtube: '' },
    colors: defaultColors(),
    logo: null,
    contact: { name: '', phone: '', notes: '' }
  };
}

function normalizeLogo(input) {
  if (!input || typeof input !== 'object') return null;
  const src = safeDataUrl(input.src);
  if (!src) return null;
  const aspect = Number(input.aspect);
  return {
    src,
    x: clamp(input.x, -400, 1080),
    y: clamp(input.y, -400, 1920),
    w: clamp(input.w, 64, 1000),
    h: clamp(input.h, 64, 1400),
    opacity: clamp(input.opacity, 0, 100),
    aspect: Number.isFinite(aspect) && aspect > 0 ? aspect : 1,
    fits: input.fits === true
  };
}

export function normalizeState(input) {
  const base = defaultState();
  const src = input && typeof input === 'object' ? input : {};
  const scene = SCENE_ORDER.includes(src.scene) ? src.scene : 'start';
  const scenes = {};
  for (const id of SCENE_ORDER) {
    const text = src.scenes && typeof src.scenes === 'object' ? src.scenes[id] : {};
    const row = text && typeof text === 'object' ? text : {};
    const fallback = base.scenes[id];
    scenes[id] = {
      title: row.title == null ? fallback.title : clip(row.title, LIMITS.title),
      accent: row.accent == null ? fallback.accent : clip(row.accent, LIMITS.accent),
      subtitle: row.subtitle == null ? fallback.subtitle : clip(row.subtitle, LIMITS.subtitle),
      panel: row.panel == null ? fallback.panel : clip(row.panel, LIMITS.panel),
      countdown: id === 'start' ? row.countdown !== false : false,
      seconds: clamp(row.seconds ?? fallback.seconds, 0, 90 * 60)
    };
  }
  const socials = src.socials && typeof src.socials === 'object' ? src.socials : {};
  const colorsIn = src.colors && typeof src.colors === 'object' ? src.colors : {};
  const colors = {};
  for (const [key, , fallback] of COLOR_FIELDS) colors[key] = color(colorsIn[key], fallback);
  const contactIn = src.contact && typeof src.contact === 'object' ? src.contact : {};
  return {
    scene,
    scenes,
    socials: {
      tiktok: clip(socials.tiktok, LIMITS.handle),
      kick: clip(socials.kick, LIMITS.handle),
      youtube: clip(socials.youtube, LIMITS.handle)
    },
    colors,
    logo: normalizeLogo(src.logo),
    contact: {
      name: clip(contactIn.name, LIMITS.name),
      phone: clip(contactIn.phone, LIMITS.phone),
      notes: clip(contactIn.notes, LIMITS.notes)
    }
  };
}

export function contactErrors(contact) {
  const errors = {};
  if (clip(contact?.name, LIMITS.name).length < 2) errors.name = 'Scrie numele, cel puțin 2 caractere.';
  const digits = String(contact?.phone || '').replace(/\D/g, '');
  if (digits.length < 8) errors.phone = 'Scrie un număr de telefon valid.';
  return errors;
}

export function viewFromState(state) {
  const clean = normalizeState(state);
  const meta = SCENE_DEFAULTS[clean.scene];
  const text = clean.scenes[clean.scene];
  const countdown = clean.scene === 'start' && text.countdown !== false;
  return {
    scene: clean.scene,
    label: meta.label,
    status: meta.status,
    title: text.title,
    accent: text.accent,
    subtitle: text.subtitle,
    panel: text.panel,
    panelLabel: countdown ? meta.panelLabelOn : meta.panelLabelOff,
    bio: meta.bio,
    countdown,
    seconds: text.seconds,
    socials: clean.socials,
    colors: clean.colors,
    logo: clean.logo
  };
}

export function formatClock(total) {
  const s = Math.max(0, Math.round(Number(total) || 0));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function b64urlEncode(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/g, '');
}

export function b64urlDecode(str) {
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
  const bin = atob(String(str).replaceAll('-', '+').replaceAll('_', '/') + pad);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function tokenPayload(state) {
  const clean = normalizeState(state);
  const text = clean.scenes[clean.scene];
  const payload = {
    v: 1,
    s: clean.scene,
    ti: text.title,
    ta: text.accent,
    su: text.subtitle,
    pn: text.panel,
    tt: clean.socials.tiktok,
    kk: clean.socials.kick,
    yt: clean.socials.youtube,
    cd: clean.scene === 'start' && text.countdown ? 1 : 0,
    sec: text.seconds,
    ac: clean.colors.accent.slice(1),
    tx: clean.colors.text.slice(1),
    mu: clean.colors.muted.slice(1),
    bl: clean.colors.left.slice(1),
    br: clean.colors.right.slice(1),
    bg: clean.colors.bg.slice(1)
  };
  if (clean.logo) {
    payload.lx = Math.round(clean.logo.x);
    payload.ly = Math.round(clean.logo.y);
    payload.lw = Math.round(clean.logo.w);
    payload.lh = Math.round(clean.logo.h);
    payload.op = Math.round(clean.logo.opacity);
  }
  return payload;
}

export function stateToToken(state) {
  return `KIP1.${b64urlEncode(JSON.stringify(tokenPayload(state)))}`;
}

function hexColor(value, fallback) {
  const v = String(value ?? '').replace('#', '').trim().toLowerCase();
  return /^[0-9a-f]{6}$/.test(v) ? `#${v}` : fallback;
}

export function safeDataUrl(value) {
  const v = String(value ?? '');
  if (v.length > 800000) return '';
  return /^data:image\/(webp|png|jpeg);base64,[a-z0-9+/=]+$/i.test(v) ? v : '';
}

export function packLogo(dataUrl) {
  const match = /^data:image\/(webp|png|jpeg);base64,([a-z0-9+/=]+)$/i.exec(String(dataUrl ?? ''));
  if (!match) return '';
  const kind = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
  const body = match[2].replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/g, '');
  const packed = `${kind}.${body}`;
  return packed.length <= LOGO_URL_BUDGET ? packed : '';
}

export function unpackLogo(packed) {
  const match = /^(webp|png|jpg)\.([A-Za-z0-9_-]+)$/.exec(String(packed ?? ''));
  if (!match || match[0].length > LOGO_URL_BUDGET) return '';
  const kind = match[1] === 'jpg' ? 'jpeg' : match[1];
  let body = match[2].replaceAll('-', '+').replaceAll('_', '/');
  while (body.length % 4) body += '=';
  return safeDataUrl(`data:image/${kind};base64,${body}`);
}

function viewFromDict(dict) {
  const scene = SCENE_ORDER.includes(dict.s) ? dict.s : 'start';
  const meta = SCENE_DEFAULTS[scene];
  const countdown = scene === 'start' && String(dict.cd ?? (meta.countdown ? '1' : '0')) !== '0';
  const colors = {
    accent: hexColor(dict.ac, '#ffd34f'),
    text: hexColor(dict.tx, '#f6f3e9'),
    muted: hexColor(dict.mu, '#a6a8a6'),
    left: hexColor(dict.bl, '#00d9f5'),
    right: hexColor(dict.br, '#ff7a26'),
    bg: hexColor(dict.bg, '#080a0b')
  };
  const src = safeDataUrl(dict.src) || unpackLogo(dict.lg);
  const hasPlacement = dict.lx != null || dict.ly != null || dict.lw != null || dict.lh != null || Boolean(src);
  const placement = hasPlacement ? {
    x: clamp(dict.lx ?? 620, -400, 1080),
    y: clamp(dict.ly ?? 620, -400, 1920),
    w: clamp(dict.lw ?? 420, 64, 1000),
    h: clamp(dict.lh ?? 420, 64, 1400),
    opacity: clamp(dict.op ?? 100, 0, 100)
  } : null;
  const logo = src && placement ? { ...placement, src, aspect: placement.w / placement.h, fits: true } : null;
  return {
    view: {
      scene,
      label: meta.label,
      status: meta.status,
      title: dict.ti == null ? meta.title : clip(dict.ti, LIMITS.title),
      accent: dict.ta == null ? meta.accent : clip(dict.ta, LIMITS.accent),
      subtitle: dict.su == null ? meta.subtitle : clip(dict.su, LIMITS.subtitle),
      panel: dict.pn == null ? meta.panel : clip(dict.pn, LIMITS.panel),
      panelLabel: countdown ? meta.panelLabelOn : meta.panelLabelOff,
      bio: meta.bio,
      countdown,
      seconds: clamp(dict.sec ?? meta.seconds, 0, 90 * 60),
      socials: {
        tiktok: clip(dict.tt, LIMITS.handle),
        kick: clip(dict.kk, LIMITS.handle),
        youtube: clip(dict.yt, LIMITS.handle)
      },
      colors,
      logo
    },
    placement,
    expectsLogo: Boolean(placement) && !src
  };
}

export function decodeToken(text) {
  const compact = String(text ?? '');
  const match = compact.match(/KIP1\.([A-Za-z0-9_-]+)/);
  if (!match) return null;
  try {
    const parsed = JSON.parse(b64urlDecode(match[1]));
    if (!parsed || parsed.v !== 1) return null;
    return viewFromDict(parsed);
  } catch {
    return null;
  }
}

export function viewToParams(view, { includeLogo = true } = {}) {
  const params = new URLSearchParams();
  const meta = SCENE_DEFAULTS[view.scene] || SCENE_DEFAULTS.start;
  params.set('s', view.scene);
  if (view.title !== meta.title) params.set('ti', view.title);
  if (view.accent !== meta.accent) params.set('ta', view.accent);
  if (view.subtitle !== meta.subtitle) params.set('su', view.subtitle);
  if (view.panel !== meta.panel) params.set('pn', view.panel);
  if (view.socials.tiktok) params.set('tt', view.socials.tiktok);
  if (view.socials.kick) params.set('kk', view.socials.kick);
  if (view.socials.youtube) params.set('yt', view.socials.youtube);
  if (view.scene === 'start' && !view.countdown) params.set('cd', '0');
  if (view.scene === 'start' && view.seconds !== 180) params.set('sec', String(view.seconds));
  const colorKeys = { accent: 'ac', text: 'tx', muted: 'mu', left: 'bl', right: 'br', bg: 'bg' };
  for (const [key, param] of Object.entries(colorKeys)) {
    const fallback = COLOR_FIELDS.find((row) => row[0] === key)[2];
    if (view.colors[key].toLowerCase() !== fallback) params.set(param, view.colors[key].slice(1));
  }
  if (view.logo) {
    params.set('lx', String(Math.round(view.logo.x)));
    params.set('ly', String(Math.round(view.logo.y)));
    params.set('lw', String(Math.round(view.logo.w)));
    params.set('lh', String(Math.round(view.logo.h)));
    params.set('op', String(Math.round(view.logo.opacity)));
    if (includeLogo) {
      const packed = packLogo(view.logo.src);
      if (packed) params.set('lg', packed);
    }
  }
  return params;
}

export function configFromSearch(params) {
  const dict = {};
  for (const [key, value] of params.entries()) dict[key] = value;
  return viewFromDict(dict).view;
}

export function sceneUrl(view, pageHref) {
  const params = viewToParams(view, { includeLogo: true });
  return new URL(`../scene/?${params.toString()}`, pageHref).href;
}

export function orderMessage(state, contact) {
  const clean = normalizeState({ ...state, contact });
  const view = viewFromState(clean);
  const who = clean.contact;
  const lines = [
    'Salut! Vreau o scenă pentru live.',
    `Scenă: ${view.label}`,
    `Titlu: ${view.title} / ${view.accent}`,
    `Subtitlu: ${view.subtitle}`,
    `Mesaj panou: ${view.panel}`
  ];
  if (view.scene === 'start') {
    lines.push(view.countdown ? `Numărătoare: ${formatClock(view.seconds)}` : 'Numărătoare: oprită');
  }
  lines.push(
    `TikTok: ${view.socials.tiktok || '—'}`,
    `Kick: ${view.socials.kick || '—'}`,
    `YouTube: ${view.socials.youtube || '—'}`,
    `Culori: titlu ${view.colors.accent}, text ${view.colors.text}, secundar ${view.colors.muted}, stânga ${view.colors.left}, dreapta ${view.colors.right}, fundal ${view.colors.bg}`
  );
  if (clean.logo) {
    const logo = clean.logo;
    lines.push(`Logo: ${Math.round(logo.w)}×${Math.round(logo.h)} px, poziție ${Math.round(logo.x)}, ${Math.round(logo.y)}, opacitate ${Math.round(logo.opacity)}%.`);
    lines.push('Atașează logo-ul în acest chat, ca fișier.');
    if (!logo.fits) lines.push('Logo-ul este prea mare pentru link. Poziția rămâne în cod; fișierul vine separat.');
  }
  lines.push(`Nume: ${who.name}`, `Telefon: ${who.phone}`);
  if (who.notes) lines.push(`Note: ${who.notes}`);
  lines.push(`Preț: ${PRICE_LABEL}`, '', stateToToken(clean), '', 'Aștept linkul de Browser Source după confirmarea plății.');
  return lines.join('\n');
}

export function whatsAppHref(text) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    return normalizeState(JSON.parse(raw));
  } catch {
    return defaultState();
  }
}

export function saveState(state) {
  const clean = normalizeState(state);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
    return 'ok';
  } catch {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...clean, logo: null }));
      return 'logo-dropped';
    } catch {
      return 'failed';
    }
  }
}
