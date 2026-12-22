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
      <div class="logo-trace" aria-hidden="true"></div>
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
  const trace = layer.querySelector('.logo-trace');
  const handle = layer.querySelector('.logo-handle');
  let traceSrc = '';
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
      const px = Math.max(22, 30 / scale);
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

  function outlineMaskFromImage(img) {
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    if (!w || !h) return '';
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    const pixels = ctx.getImageData(0, 0, w, h).data;
    const alpha = new Uint8Array(w * h);
    for (let i = 0; i < alpha.length; i += 1) alpha[i] = pixels[i * 4 + 3];
    const radius = Math.max(2, Math.round(Math.min(w, h) * 0.035));
    const ring = ctx.createImageData(w, h);
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const i = y * w + x;
        if (alpha[i] > 28) continue;
        let near = false;
        for (let dy = -radius; dy <= radius && !near; dy += 1) {
          const yy = y + dy;
          if (yy < 0 || yy >= h) continue;
          for (let dx = -radius; dx <= radius; dx += 1) {
            const xx = x + dx;
            if (xx < 0 || xx >= w) continue;
            if (alpha[yy * w + xx] > 28) {
              near = true;
              break;
            }
          }
        }
        if (!near) continue;
        const p = i * 4;
        ring.data[p] = 255;
        ring.data[p + 1] = 211;
        ring.data[p + 2] = 79;
        ring.data[p + 3] = 255;
      }
    }
    ctx.putImageData(ring, 0, 0);
    return canvas.toDataURL('image/png');
  }

  function refreshTrace() {
    if (!trace || !logoImg.naturalWidth) return;
    if (traceSrc === logoImg.src && trace.style.maskImage) return;
    const mask = outlineMaskFromImage(logoImg);
    traceSrc = logoImg.src;
    if (!mask) {
      trace.style.maskImage = '';
      trace.style.webkitMaskImage = '';
      return;
    }
    const value = `url("${mask}")`;
    trace.style.maskImage = value;
    trace.style.webkitMaskImage = value;
  }

  function paintLogo() {
    const show = Boolean(logo && logo.src);
    layer.hidden = !show;
    portrait.hidden = show;
    setOutlineHidden(show);
    if (!show) {
      selected = false;
      paintSelected();
      return;
    }
    if (logoImg.dataset.src !== logo.src) {
      logoImg.dataset.src = logo.src;
      logoImg.src = logo.src;
    } else {
      refreshTrace();
    }
    layer.style.left = `${logo.x}px`;
    layer.style.top = `${logo.y}px`;
    layer.style.width = `${logo.w}px`;
    layer.style.height = `${logo.h}px`;
    layer.style.opacity = String(clamp(logo.opacity, 0, 100) / 100);
    paintSelected();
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

  logoImg.addEventListener('load', refreshTrace);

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
