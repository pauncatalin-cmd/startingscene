import { clamp, formatClock } from './config.js?v=pack-20261207';

const emblemUrl = new URL('../assets/kip-emblem.png', import.meta.url).href;

function iconUrl(name) {
  return new URL(`../assets/${name}`, import.meta.url).href;
}

function titleSize(title, accent, format) {
  const n = Math.max(String(title || '').length, String(accent || '').length, 1);
  const steps = format === 'h' ? [[8, 124], [11, 104], [14, 86], [40, 68]] : [[8, 104], [11, 88], [14, 74], [40, 60]];
  return steps.find(([max]) => n <= max)[1];
}

function platformHref(kind, handle) {
  const clean = String(handle || '').replace(/^@+/, '').trim();
  if (!clean) return 'https://kipzone.ro/';
  const safe = encodeURIComponent(clean);
  if (kind === 'tiktok') return `https://www.tiktok.com/@${safe}`;
  if (kind === 'kick') return `https://kick.com/${safe}`;
  if (kind === 'youtube') return `https://www.youtube.com/@${safe}`;
  return 'https://kipzone.ro/';
}

function socialLink(kind, label, handle, file) {
  const link = document.createElement('a');
  link.className = 'social';
  link.href = platformHref(kind, handle);
  const img = document.createElement('img');
  img.src = iconUrl(file);
  img.alt = '';
  const text = document.createElement('div');
  const small = document.createElement('small');
  small.textContent = label;
  const strong = document.createElement('strong');
  strong.textContent = handle;
  text.append(small, strong);
  link.append(img, text);
  return link;
}

function bioLink(bio) {
  const link = document.createElement('a');
  link.className = 'social is-bio';
  link.href = 'https://kipzone.ro/';
  const text = document.createElement('div');
  const small = document.createElement('small');
  small.textContent = bio[0];
  const strong = document.createElement('strong');
  strong.textContent = bio[1];
  text.append(small, strong);
  link.append(text);
  return link;
}

export function mountScene(host, options = {}) {
  const interactive = Boolean(options.interactive);
  const onLogo = typeof options.onLogo === 'function' ? options.onLogo : () => {};
  host.classList.add('scene-host');
  host.innerHTML = `<main class="scene is-vertical${interactive ? ' is-live' : ''}">
    <div class="grid" aria-hidden="true"></div>
    <div class="edge" aria-hidden="true"></div>
    <div class="beam cyan" aria-hidden="true"></div>
    <div class="beam orange" aria-hidden="true"></div>
    <div class="particles" aria-hidden="true"></div>
    <header>
      <a class="brand" href="https://kipzone.ro/">KIP <span>ZONE</span><small>GAMING &amp; COMMUNITY</small></a>
      <div class="header-meta"><i class="dot"></i><span data-status></span></div>
    </header>
    <section class="copy">
      <div class="eyebrow"><i class="dot"></i>GAMING / LIVE / COMUNITATE</div>
      <h1><span class="line" data-title></span><span class="accent" data-accent></span></h1>
      <p class="description" data-sub></p>
    </section>
    <div class="visual" aria-hidden="true"><div class="halo"></div><img class="portrait" alt=""></div>
    <section class="timer-panel" aria-label="Panou">
      <div class="timer-label" data-panel-label></div>
      <div class="digits" role="timer">03:00</div>
      <div class="end-note" data-panel hidden></div>
      <div class="progress"><div class="bar"></div></div>
    </section>
    <nav class="socials" aria-label="Rețele"></nav>
    <footer>
      <div class="footer-note">GAMING CU PERSONALITATE.<br><b>O COMUNITATE CARE FACE PARTE DIN JOC.</b></div>
      <a class="website" href="https://kipzone.ro/">kipzone.ro <span>↗</span></a>
    </footer>
    <div class="logo-layer" hidden>
      <img alt="Logo" draggable="false">
      ${interactive ? '<button type="button" class="logo-handle" aria-label="Redimensionează logo-ul"></button>' : ''}
    </div>
    ${options.watermark ? '<div class="watermark" data-watermark aria-hidden="true"><span>PREVIEW</span></div>' : ''}
  </main>`;

  const scene = host.querySelector('.scene');
  const visual = host.querySelector('.visual');
  const portrait = host.querySelector('.portrait');
  portrait.src = emblemUrl;
  const outline = typeof window.mountKipOutline === 'function' ? window.mountKipOutline(visual) : null;
  const layer = host.querySelector('.logo-layer');
  const logoImg = layer.querySelector('img');
  const handle = layer.querySelector('.logo-handle');
  let outlineSrc = '';
  let logoOutline = null;
  const particles = host.querySelector('.particles');
  for (let i = 0; i < 26; i += 1) {
    const dot = document.createElement('i');
    dot.className = 'particle';
    dot.style.left = `${5 + Math.random() * 90}%`;
    dot.style.top = `${10 + Math.random() * 85}%`;
    dot.style.animationDelay = `${-Math.random() * 12}s`;
    dot.style.animationDuration = `${10 + Math.random() * 8}s`;
    particles.append(dot);
  }

  let logo = null;
  let sceneW = 1080;
  let sceneH = 1920;
  let selected = false;
  let timerKey = '';
  let timerId = 0;
  const pointers = new Map();
  let drag = null;

  function fit() {
    const rect = host.getBoundingClientRect();
    const scale = Math.min(rect.width / sceneW, rect.height / sceneH) || 1;
    const x = (rect.width - sceneW * scale) / 2;
    const y = (rect.height - sceneH * scale) / 2;
    scene.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    if (handle && scale > 0) {
      const px = Math.max(10, 12 / scale);
      handle.style.width = `${px}px`;
      handle.style.height = `${px}px`;
      handle.style.right = `${-px / 2}px`;
      handle.style.bottom = `${-px / 2}px`;
    }
  }

  function toScene(clientX, clientY) {
    const rect = scene.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: 0, y: 0 };
    return {
      x: ((clientX - rect.left) / rect.width) * sceneW,
      y: ((clientY - rect.top) / rect.height) * sceneH
    };
  }

  function paintSelected() {
    layer.classList.toggle('is-selected', selected && interactive && !layer.hidden);
  }

  function setOutlineHidden(hide) {
    if (!outline) return;
    outline.hidden = hide;
    outline.style.display = hide ? 'none' : '';
  }

  function sampleAlpha(img) {
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    const maxEdge = 180;
    const scale = Math.min(1, maxEdge / Math.max(srcW, srcH, 1));
    const w = Math.max(8, Math.round(srcW * scale));
    const h = Math.max(8, Math.round(srcH * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const pixels = ctx.getImageData(0, 0, w, h).data;
    const alpha = new Uint8Array(w * h);
    let transparent = 0;
    for (let i = 0; i < alpha.length; i += 1) {
      alpha[i] = pixels[i * 4 + 3];
      if (alpha[i] < 250) transparent += 1;
    }
    return { alpha, w, h, transparent: transparent > alpha.length * 0.01 };
  }

  function roundedRectPath(w, h) {
    const pad = Math.max(1.5, Math.min(w, h) * 0.02);
    const x = pad;
    const y = pad;
    const rw = Math.max(2, w - pad * 2);
    const rh = Math.max(2, h - pad * 2);
    const r = Math.min(rw, rh) * 0.12;
    return `M ${x + r} ${y} H ${x + rw - r} A ${r} ${r} 0 0 1 ${x + rw} ${y + r} V ${y + rh - r} A ${r} ${r} 0 0 1 ${x + rw - r} ${y + rh} H ${x + r} A ${r} ${r} 0 0 1 ${x} ${y + rh - r} V ${y + r} A ${r} ${r} 0 0 1 ${x + r} ${y} Z`;
  }

  function marchingContours(alpha, w, h, threshold) {
    const W = w + 2;
    const H = h + 2;
    const grid = new Uint8Array(W * H);
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        grid[(y + 1) * W + (x + 1)] = alpha[y * w + x] > threshold ? 1 : 0;
      }
    }
    const key = (x, y) => `${x.toFixed(2)},${y.toFixed(2)}`;
    const edges = new Map();
    const add = (a, b) => {
      const ka = key(a[0], a[1]);
      if (!edges.has(ka)) edges.set(ka, []);
      edges.get(ka).push(b);
    };
    const mid = {
      t: (x, y) => [x + 0.5, y],
      r: (x, y) => [x + 1, y + 0.5],
      b: (x, y) => [x + 0.5, y + 1],
      l: (x, y) => [x, y + 0.5]
    };
    for (let y = 0; y < H - 1; y += 1) {
      for (let x = 0; x < W - 1; x += 1) {
        const tl = grid[y * W + x];
        const tr = grid[y * W + x + 1];
        const br = grid[(y + 1) * W + x + 1];
        const bl = grid[(y + 1) * W + x];
        const code = (tl << 3) | (tr << 2) | (br << 1) | bl;
        const t = mid.t(x, y);
        const r = mid.r(x, y);
        const b = mid.b(x, y);
        const l = mid.l(x, y);
        const pair = (p, q) => {
          add(p, q);
          add(q, p);
        };
        if (code === 1 || code === 14) pair(l, b);
        else if (code === 2 || code === 13) pair(b, r);
        else if (code === 3 || code === 12) pair(l, r);
        else if (code === 4 || code === 11) pair(t, r);
        else if (code === 6 || code === 9) pair(t, b);
        else if (code === 7 || code === 8) pair(l, t);
        else if (code === 5) {
          pair(l, t);
          pair(b, r);
        } else if (code === 10) {
          pair(t, r);
          pair(l, b);
        }
      }
    }
    const used = new Set();
    const contours = [];
    for (const start of edges.keys()) {
      const [sx, sy] = start.split(',').map(Number);
      const first = [sx, sy];
      const nexts = edges.get(start) || [];
      for (const nxt of nexts) {
        const mark = `${start}>${key(nxt[0], nxt[1])}`;
        if (used.has(mark)) continue;
        const loop = [first];
        let prev = first;
        let cur = nxt;
        used.add(mark);
        used.add(`${key(nxt[0], nxt[1])}>${start}`);
        let guard = 0;
        while (guard < 8000) {
          guard += 1;
          loop.push(cur);
          if (Math.hypot(cur[0] - first[0], cur[1] - first[1]) < 0.01 && loop.length > 3) break;
          const opts = edges.get(key(cur[0], cur[1])) || [];
          let found = null;
          for (const cand of opts) {
            if (Math.hypot(cand[0] - prev[0], cand[1] - prev[1]) < 0.01) continue;
            const step = `${key(cur[0], cur[1])}>${key(cand[0], cand[1])}`;
            if (used.has(step)) continue;
            found = cand;
            used.add(step);
            used.add(`${key(cand[0], cand[1])}>${key(cur[0], cur[1])}`);
            break;
          }
          if (!found) break;
          prev = cur;
          cur = found;
        }
        if (loop.length > 12) {
          contours.push(loop.map((pt) => [pt[0] - 1, pt[1] - 1]));
        }
      }
    }
    contours.sort((a, b) => b.length - a.length);
    return contours;
  }

  function simplifyPath(points, epsilon) {
    if (points.length < 4) return points;
    const sq = epsilon * epsilon;
    const keep = new Uint8Array(points.length);
    keep[0] = 1;
    keep[points.length - 1] = 1;
    const stack = [[0, points.length - 1]];
    while (stack.length) {
      const [start, end] = stack.pop();
      const ax = points[start][0];
      const ay = points[start][1];
      const bx = points[end][0];
      const by = points[end][1];
      const dx = bx - ax;
      const dy = by - ay;
      const len = dx * dx + dy * dy || 1;
      let maxD = 0;
      let idx = -1;
      for (let i = start + 1; i < end; i += 1) {
        const t = Math.max(0, Math.min(1, ((points[i][0] - ax) * dx + (points[i][1] - ay) * dy) / len));
        const px = ax + t * dx;
        const py = ay + t * dy;
        const d = (points[i][0] - px) ** 2 + (points[i][1] - py) ** 2;
        if (d > maxD) {
          maxD = d;
          idx = i;
        }
      }
      if (idx >= 0 && maxD > sq) {
        keep[idx] = 1;
        stack.push([start, idx], [idx, end]);
      }
    }
    return points.filter((_, i) => keep[i]);
  }

  function contourToPath(points) {
    if (!points.length) return '';
    const cmds = [`M ${points[0][0].toFixed(2)} ${points[0][1].toFixed(2)}`];
    for (let i = 1; i < points.length; i += 1) {
      cmds.push(`L ${points[i][0].toFixed(2)} ${points[i][1].toFixed(2)}`);
    }
    cmds.push('Z');
    return cmds.join(' ');
  }

  function traceLogoPath(img) {
    const sample = sampleAlpha(img);
    if (!sample.transparent) {
      return { d: roundedRectPath(sample.w, sample.h), w: sample.w, h: sample.h };
    }
    const contours = marchingContours(sample.alpha, sample.w, sample.h, 28);
    const kept = contours
      .map((loop) => simplifyPath(loop, 1.15))
      .filter((loop) => loop.length >= 8)
      .slice(0, 4);
    if (!kept.length) return { d: roundedRectPath(sample.w, sample.h), w: sample.w, h: sample.h };
    return { d: kept.map(contourToPath).join(' '), w: sample.w, h: sample.h };
  }

  function ensureLogoOutline() {
    if (logoOutline) return logoOutline;
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'kip-outline-svg logo-outline-svg');
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    const defs = document.createElementNS(NS, 'defs');
    const goldId = `logo-gold-glow-${Math.random().toString(36).slice(2, 8)}`;
    const headId = `logo-head-glow-${Math.random().toString(36).slice(2, 8)}`;
    const goldFilter = document.createElementNS(NS, 'filter');
    goldFilter.setAttribute('id', goldId);
    goldFilter.setAttribute('x', '-30%');
    goldFilter.setAttribute('y', '-30%');
    goldFilter.setAttribute('width', '160%');
    goldFilter.setAttribute('height', '160%');
    const goldBlur = document.createElementNS(NS, 'feGaussianBlur');
    goldBlur.setAttribute('stdDeviation', '15');
    goldFilter.appendChild(goldBlur);
    defs.appendChild(goldFilter);
    const headFilter = document.createElementNS(NS, 'filter');
    headFilter.setAttribute('id', headId);
    headFilter.setAttribute('x', '-30%');
    headFilter.setAttribute('y', '-30%');
    headFilter.setAttribute('width', '160%');
    headFilter.setAttribute('height', '160%');
    const headBlur = document.createElementNS(NS, 'feGaussianBlur');
    headBlur.setAttribute('stdDeviation', '5.5');
    headFilter.appendChild(headBlur);
    const merge = document.createElementNS(NS, 'feMerge');
    const n1 = document.createElementNS(NS, 'feMergeNode');
    n1.setAttribute('in', 'blur');
    const n2 = document.createElementNS(NS, 'feMergeNode');
    n2.setAttribute('in', 'SourceGraphic');
    merge.append(n1, n2);
    headFilter.appendChild(merge);
    defs.appendChild(headFilter);
    svg.appendChild(defs);
    const layers = [
      { cls: 'kip-base' },
      { cls: 'kip-comet kip-aura', filter: `url(#${goldId})` },
      { cls: 'kip-comet kip-tail' },
      { cls: 'kip-comet kip-mid' },
      { cls: 'kip-comet kip-head', filter: `url(#${headId})` }
    ];
    for (const layerDef of layers) {
      const path = document.createElementNS(NS, 'path');
      path.setAttribute('class', layerDef.cls);
      path.setAttribute('pathLength', '1000');
      if (layerDef.filter) path.setAttribute('filter', layerDef.filter);
      svg.appendChild(path);
    }
    layer.insertBefore(svg, logoImg);
    logoOutline = svg;
    return svg;
  }

  function refreshOutline() {
    if (!logoImg.naturalWidth) return;
    if (outlineSrc === logoImg.src && logoOutline) {
      scaleOutlineStroke();
      return;
    }
    const traced = traceLogoPath(logoImg);
    const svg = ensureLogoOutline();
    svg.setAttribute('viewBox', `0 0 ${traced.w} ${traced.h}`);
    svg.querySelectorAll('path').forEach((path) => path.setAttribute('d', traced.d));
    outlineSrc = logoImg.src;
    scaleOutlineStroke();
  }

  function scaleOutlineStroke() {
    if (!logoOutline || !logo) return;
    const vb = logoOutline.viewBox.baseVal;
    const span = Math.max(vb.width, vb.height, 1);
    const display = Math.max(logo.w, logo.h, 1);
    const unit = span / display;
    const set = (sel, px) => {
      logoOutline.querySelectorAll(sel).forEach((node) => {
        node.style.strokeWidth = `${Math.max(0.6, px * unit)}`;
      });
    };
    set('.kip-base', 1.4);
    set('.kip-aura', 8);
    set('.kip-tail', 2.6);
    set('.kip-mid', 2.2);
    set('.kip-head', 1.8);
  }

  function paintLogo() {
    const show = Boolean(logo && logo.src);
    layer.hidden = !show;
    portrait.hidden = show;
    setOutlineHidden(show);
    if (!show) {
      selected = false;
      if (logoOutline) logoOutline.hidden = true;
      paintSelected();
      return;
    }
    if (logoImg.dataset.src !== logo.src) {
      logoImg.dataset.src = logo.src;
      logoImg.src = logo.src;
    } else {
      refreshOutline();
    }
    layer.style.left = `${logo.x}px`;
    layer.style.top = `${logo.y}px`;
    layer.style.width = `${logo.w}px`;
    layer.style.height = `${logo.h}px`;
    layer.style.opacity = String(clamp(logo.opacity, 0, 100) / 100);
    if (logoOutline) logoOutline.hidden = false;
    paintSelected();
    scaleOutlineStroke();
  }

  function emit(commit) {
    if (!logo) return;
    onLogo({
      x: logo.x,
      y: logo.y,
      w: logo.w,
      h: logo.h,
      opacity: logo.opacity
    }, commit);
  }

  function moveTo(x, y, base) {
    const w = base.w;
    const h = base.h;
    logo = {
      ...base,
      x: clamp(x, 36 - w, sceneW - 36),
      y: clamp(y, 36 - h, sceneH - 36)
    };
    paintLogo();
    emit(false);
  }

  function resizeWidth(base, width) {
    const aspect = base.aspect > 0 ? base.aspect : (base.w / base.h) || 1;
    let w = clamp(width, 64, Math.min(1000, sceneW));
    let h = w / aspect;
    if (h > sceneH - 48) {
      h = sceneH - 48;
      w = h * aspect;
    }
    if (h < 64) {
      h = 64;
      w = Math.min(sceneW, h * aspect);
    }
    logo = { ...base, w, h, aspect };
    paintLogo();
    emit(false);
  }

  function pointerDistance() {
    const pts = [...pointers.values()];
    if (pts.length < 2) return 0;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }

  if (interactive) {
    layer.addEventListener('pointerdown', (event) => {
      if (layer.hidden || !logo) return;
      layer.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      selected = true;
      paintSelected();
      const point = toScene(event.clientX, event.clientY);
      drag = {
        mode: event.target.closest('.logo-handle') ? 'resize' : 'move',
        logo: { ...logo },
        origin: point,
        dist: pointerDistance()
      };
      if (pointers.size >= 2) {
        drag.mode = 'pinch';
        drag.logo = { ...logo };
        drag.dist = pointerDistance();
      }
      event.preventDefault();
      event.stopPropagation();
    });
    layer.addEventListener('pointermove', (event) => {
      if (!pointers.has(event.pointerId) || !drag || !logo) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size >= 2) {
        const dist = pointerDistance();
        if (drag.mode !== 'pinch') {
          drag.mode = 'pinch';
          drag.logo = { ...logo };
          drag.dist = dist || 1;
          return;
        }
        if (drag.dist > 4) resizeWidth(drag.logo, drag.logo.w * (dist / drag.dist));
        return;
      }
      const point = toScene(event.clientX, event.clientY);
      if (drag.mode === 'resize') {
        resizeWidth(drag.logo, drag.logo.w + (point.x - drag.origin.x));
        return;
      }
      moveTo(drag.logo.x + (point.x - drag.origin.x), drag.logo.y + (point.y - drag.origin.y), drag.logo);
    });
    const endPointer = (event) => {
      pointers.delete(event.pointerId);
      if (pointers.size === 0 && drag) {
        drag = null;
        emit(true);
      }
    };
    layer.addEventListener('pointerup', endPointer);
    layer.addEventListener('pointercancel', endPointer);
    host.addEventListener('pointerdown', (event) => {
      if (event.target.closest('.logo-layer')) return;
      selected = false;
      paintSelected();
    });
    scene.addEventListener('click', (event) => {
      if (event.target.closest('a')) event.preventDefault();
    });
  }

  function applyColors(colors) {
    const accent = colors.accent;
    scene.style.setProperty('--gold', accent);
    scene.style.setProperty('--white', colors.text);
    scene.style.setProperty('--muted', colors.muted);
    scene.style.setProperty('--cyan', colors.left);
    scene.style.setProperty('--orange', colors.right);
    scene.style.setProperty('--bg', colors.bg);
    scene.style.setProperty('--gold-24', `${accent}24`);
    scene.style.setProperty('--gold-30', `${accent}30`);
    scene.style.setProperty('--gold-55', `${accent}55`);
    scene.style.setProperty('--gold-44', `${accent}44`);
    scene.style.setProperty('--gold-0c', `${accent}0c`);
    scene.style.setProperty('--gold-13', `${accent}13`);
    scene.style.setProperty('--gold-88', `${accent}88`);
    scene.style.setProperty('--gold-99', `${accent}99`);
    scene.style.color = colors.text;
    const accentGlow = accent.toLowerCase() === '#ffd34f' ? '#b4751828' : `${accent}28`;
    const leftGlow = colors.left.toLowerCase() === '#00d9f5' ? '#00c5ed10' : `${colors.left}10`;
    scene.style.background = `radial-gradient(ellipse at 80% 52%, ${accentGlow}, transparent 48%), radial-gradient(ellipse at 0% 35%, ${leftGlow}, transparent 48%), ${colors.bg}`;
    host.style.background = colors.bg;
  }

  function applySocials(config) {
    const nav = host.querySelector('.socials');
    nav.replaceChildren();
    const rows = [
      ['tiktok', 'TIKTOK', config.socials.tiktok, 'tiktok.svg'],
      ['kick', 'KICK', config.socials.kick, 'kick.svg'],
      ['youtube', 'YOUTUBE', config.socials.youtube, 'youtube.svg']
    ].filter((row) => row[2]);
    if (!rows.length) {
      nav.append(bioLink(config.bio));
      return;
    }
    for (const row of rows) nav.append(socialLink(...row));
  }

  function applyTimer(config) {
    const digits = host.querySelector('.digits');
    const note = host.querySelector('[data-panel]');
    const progress = host.querySelector('.progress');
    const bar = host.querySelector('.bar');
    host.querySelector('[data-panel-label]').textContent = config.panelLabel;
    note.textContent = config.panel;
    digits.hidden = !config.countdown;
    note.hidden = config.countdown;
    progress.hidden = !config.countdown;
    if (!config.countdown) {
      if (timerId) clearInterval(timerId);
      timerId = 0;
      timerKey = '';
      return;
    }
    const key = String(config.seconds);
    if (key === timerKey) return;
    timerKey = key;
    if (timerId) clearInterval(timerId);
    const total = Math.max(0, Number(config.seconds) || 0);
    const deadline = Date.now() + total * 1000;
    const draw = () => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      digits.textContent = formatClock(left);
      bar.style.transform = `scaleX(${total ? left / total : 0})`;
      if (left === 0 && timerId) {
        clearInterval(timerId);
        timerId = 0;
      }
    };
    draw();
    timerId = total > 0 ? setInterval(draw, 250) : 0;
  }

  function update(config) {
    sceneW = config.width || 1080;
    sceneH = config.height || 1920;
    scene.classList.toggle('is-horizontal', config.format === 'h');
    scene.classList.toggle('is-vertical', config.format !== 'h');
    scene.style.width = `${sceneW}px`;
    scene.style.height = `${sceneH}px`;
    scene.classList.toggle('is-still', config.scene !== 'start');
    host.querySelector('[data-status]').textContent = config.status;
    host.querySelector('[data-title]').textContent = config.title;
    host.querySelector('[data-accent]').textContent = config.accent;
    host.querySelector('h1').style.fontSize = `${titleSize(config.title, config.accent, config.format)}px`;
    host.querySelector('[data-sub]').textContent = config.subtitle;
    applyColors(config.colors);
    applySocials(config);
    applyTimer(config);
    if (!drag) {
      logo = config.logo ? { ...config.logo } : null;
      paintLogo();
    }
    fit();
    requestAnimationFrame(fit);
  }

  logoImg.addEventListener('load', refreshOutline);

  const observer = new ResizeObserver(() => fit());
  observer.observe(host);
  fit();

  return {
    update,
    selectLogo() {
      if (!logo) return;
      selected = true;
      paintSelected();
    },
    destroy() {
      if (timerId) clearInterval(timerId);
      observer.disconnect();
    }
  };
}
