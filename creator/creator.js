import { PRICE_LABEL } from './price.js?v=marks-20261207';
import {
  clamp,
  contactErrors,
  defaultLogoBox,
  defaultState,
  formatById,
  formatClock,
  loadState,
  normalizeState,
  orderMessage,
  saveState,
  viewFromState,
  whatsAppHref
} from './config.js?v=marks-20261207';
import { prepareLogo } from './logo.js?v=marks-20261207';
import { mountScene } from './render.js?v=marks-20261207';

const $ = (id) => document.getElementById(id);
const state = loadState();
let silent = false;
let showErrors = false;
let resetArmed = false;

document.querySelectorAll('[data-price]').forEach((node) => {
  node.textContent = PRICE_LABEL;
});

const view = mountScene($('stage'), {
  watermark: true,
  interactive: true,
  onLogo(next, commit) {
    if (!state.logo) return;
    const id = state.format === 'h' ? 'h' : 'v';
    state.logo.opacity = next.opacity;
    state.logo.box[id] = { x: next.x, y: next.y, w: next.w, h: next.h };
    syncLogoControls();
    if (commit) persist(false);
  }
});

function text() {
  return state.scenes[state.scene];
}

function readDuration() {
  const minutes = clamp($('minutes').value, 0, 90);
  const seconds = clamp($('seconds').value, 0, 59);
  return Math.round(minutes) * 60 + Math.round(seconds);
}

function syncDurationFields(total) {
  silent = true;
  $('minutes').value = String(Math.floor(total / 60));
  $('seconds').value = String(total % 60);
  $('clock').textContent = formatClock(total);
  silent = false;
}

function currentBox() {
  if (!state.logo) return null;
  return state.logo.box[state.format === 'h' ? 'h' : 'v'];
}

function applyFormatChrome() {
  const frame = formatById(state.format);
  const wrap = document.querySelector('.preview-wrap');
  wrap.dataset.format = frame.id;
  $('stage').dataset.format = frame.id;
  $('hint').textContent = `${frame.w} × ${frame.h}. Trage logo-ul după ce îl încarci.`;
}

function syncLogoControls() {
  const logo = state.logo;
  const box = currentBox();
  silent = true;
  $('opacity').value = logo ? String(Math.round(logo.opacity)) : '100';
  $('size').value = box ? String(Math.round(box.w)) : '420';
  $('opacity').disabled = !logo;
  $('size').disabled = !logo;
  $('removeLogo').hidden = !logo;
  silent = false;
  const note = $('logoNote');
  if (!logo) {
    note.textContent = '';
    return;
  }
  note.innerHTML = logo.fits
    ? 'Logo pregătit. Trimite fișierul pe WhatsApp odată cu comanda. Poziția intră în mesaj.'
    : 'Logo-ul este prea mare pentru link. <strong>Trimite fișierul pe WhatsApp.</strong> Poziția rămâne în mesaj.';
}

function paintForm() {
  const row = text();
  silent = true;
  document.querySelectorAll('input[name="scene"]').forEach((input) => {
    input.checked = input.value === state.scene;
  });
  document.querySelectorAll('input[name="format"]').forEach((input) => {
    input.checked = input.value === (state.format === 'h' ? 'h' : 'v');
  });
  applyFormatChrome();
  $('title').value = row.title;
  $('accent').value = row.accent;
  $('subtitle').value = row.subtitle;
  $('panel').value = row.panel;
  $('countdown').checked = row.countdown !== false;
  $('tiktok').value = state.socials.tiktok;
  $('kick').value = state.socials.kick;
  $('youtube').value = state.socials.youtube;
  const marks = state.marks;
  $('brand').value = marks.brand;
  $('tag').value = marks.tag;
  $('eyebrow').value = marks.eyebrow;
  $('foot1').value = marks.foot1;
  $('foot2').value = marks.foot2;
  $('corner').value = marks.corner;
  $('socialLabel').value = marks.socialLabel;
  $('socialText').value = marks.socialText;
  $('name').value = state.contact.name;
  $('phone').value = state.contact.phone;
  $('notes').value = state.contact.notes;
  document.querySelectorAll('[data-color]').forEach((input) => {
    input.value = state.colors[input.dataset.color];
  });
  silent = false;
  syncDurationFields(row.seconds);
  const start = state.scene === 'start';
  $('countBlock').hidden = !start;
  $('durationBlock').hidden = !start || !$('countdown').checked;
  $('panelField').hidden = start && $('countdown').checked;
  syncLogoControls();
  paintErrors();
}

function paintErrors() {
  const errors = showErrors ? contactErrors(state.contact) : {};
  for (const key of ['name', 'phone']) {
    const node = $(`${key}Error`);
    node.hidden = !errors[key];
    node.textContent = errors[key] || '';
  }
}

function refresh() {
  view.update(viewFromState(state));
}

function persist(repaint = true) {
  const result = saveState(state);
  $('status').textContent = result === 'logo-dropped'
    ? 'Textul e salvat. Logo-ul nu a încăput în memoria browserului.'
    : 'Salvat automat pe acest dispozitiv.';
  if (repaint) refresh();
}

function readTexts() {
  const row = text();
  row.title = $('title').value;
  row.accent = $('accent').value;
  row.subtitle = $('subtitle').value;
  row.panel = $('panel').value;
  if (state.scene === 'start') {
    row.countdown = $('countdown').checked;
    row.seconds = readDuration();
    $('clock').textContent = formatClock(row.seconds);
    $('durationBlock').hidden = !row.countdown;
    $('panelField').hidden = row.countdown;
  }
}

document.querySelector('.editor').addEventListener('input', (event) => {
  if (silent) return;
  const target = event.target;
  if (target.name === 'scene') {
    state.scene = target.value;
    paintForm();
    persist();
    return;
  }
  if (target.name === 'format') {
    state.format = target.value === 'h' ? 'h' : 'v';
    paintForm();
    persist();
    return;
  }
  if (target.dataset.color) {
    state.colors[target.dataset.color] = target.value;
    persist();
    return;
  }
  if (target.id === 'opacity' && state.logo) {
    state.logo.opacity = clamp(target.value, 0, 100);
    persist();
    return;
  }
  if (target.id === 'size' && state.logo) {
    const id = state.format === 'h' ? 'h' : 'v';
    const frame = formatById(id);
    const aspect = state.logo.aspect > 0 ? state.logo.aspect : 1;
    let w = clamp(target.value, 64, Math.min(1000, frame.w));
    let h = w / aspect;
    if (h > frame.h - 48) {
      h = frame.h - 48;
      w = h * aspect;
    }
    if (h < 64) {
      h = 64;
      w = Math.min(frame.w, h * aspect);
    }
    state.logo.box[id] = { ...state.logo.box[id], w, h };
    persist();
    return;
  }
  if (target.id === 'tiktok' || target.id === 'kick' || target.id === 'youtube') {
    state.socials[target.id] = target.value;
    persist();
    return;
  }
  if (target.id === 'brand' || target.id === 'tag' || target.id === 'eyebrow' || target.id === 'foot1' || target.id === 'foot2' || target.id === 'corner' || target.id === 'socialLabel' || target.id === 'socialText') {
    state.marks[target.id] = target.value;
    persist();
    return;
  }
  if (target.id === 'name' || target.id === 'phone' || target.id === 'notes') {
    state.contact[target.id] = target.value;
    paintErrors();
    persist();
    return;
  }
  readTexts();
  persist();
});

$('logoPick').addEventListener('click', () => $('logoFile').click());
$('logoFile').addEventListener('change', async () => {
  const file = $('logoFile').files && $('logoFile').files[0];
  $('logoFile').value = '';
  if (!file) return;
  $('logoNote').textContent = 'Se pregătește logo-ul…';
  try {
    const prepared = await prepareLogo(file);
    const aspect = prepared.aspect || 1;
    state.logo = {
      src: prepared.src,
      opacity: state.logo ? state.logo.opacity : 100,
      aspect,
      fits: prepared.fits,
      box: {
        v: defaultLogoBox('v', aspect),
        h: defaultLogoBox('h', aspect)
      }
    };
    syncLogoControls();
    persist();
    view.selectLogo();
  } catch (error) {
    $('logoNote').textContent = error.code === 'size'
      ? 'Fișierul este prea mare. Folosește o imagine sub 8 MB.'
      : error.code === 'type'
        ? 'Folosește PNG, JPG, WebP sau GIF.'
        : 'Nu am putut citi imaginea.';
  }
});

$('removeLogo').addEventListener('click', () => {
  state.logo = null;
  syncLogoControls();
  persist();
});

$('order').addEventListener('click', () => {
  showErrors = true;
  const clean = normalizeState(state);
  state.contact = clean.contact;
  const errors = contactErrors(state.contact);
  paintErrors();
  if (errors.name || errors.phone) {
    $(errors.name ? 'name' : 'phone').focus();
    $('status').textContent = 'Completează numele și telefonul ca să trimiți comanda.';
    return;
  }
  const message = orderMessage(state, state.contact);
  const popup = window.open(whatsAppHref(message), '_blank', 'noopener');
  $('fallbackText').value = message;
  $('fallback').hidden = false;
  $('status').textContent = popup
    ? 'Mesajul s-a deschis în WhatsApp. Linkul fără watermark îl primești după plată.'
    : 'Copiază mesajul de mai jos și trimite-l pe WhatsApp.';
});

$('reset').addEventListener('click', () => {
  if (!resetArmed) {
    resetArmed = true;
    $('reset').textContent = 'Sigur? Șterge tot';
    return;
  }
  resetArmed = false;
  $('reset').textContent = 'Resetează';
  const fresh = defaultState();
  Object.assign(state, fresh);
  state.scenes = fresh.scenes;
  state.socials = fresh.socials;
  state.marks = fresh.marks;
  state.colors = fresh.colors;
  state.logo = null;
  state.contact = fresh.contact;
  showErrors = false;
  $('fallback').hidden = true;
  paintForm();
  persist();
  $('status').textContent = 'Configurația a fost resetată.';
});

paintForm();
refresh();
