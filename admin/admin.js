import { decodeToken, defaultLogoBox, sceneUrl } from '../creator/config.js?v=formats-20261207';
import { prepareLogo } from '../creator/logo.js?v=formats-20261207';

const $ = (id) => document.getElementById(id);
let file = null;

let frameW = 1080;
let frameH = 1920;

function fit() {
  const wrap = $('frameWrap');
  const scale = wrap.clientWidth / frameW;
  if (!scale) return;
  const frame = $('frame');
  frame.style.width = `${frameW}px`;
  frame.style.height = `${frameH}px`;
  frame.style.transform = `scale(${scale})`;
  wrap.style.aspectRatio = `${frameW} / ${frameH}`;
}

function boxFrom(view, placement, aspect) {
  if (placement) return placement;
  return { ...defaultLogoBox(view.format, aspect || 1), opacity: 100 };
}

function showSize(view) {
  frameW = view.width;
  frameH = view.height;
  $('obsSize').hidden = false;
  $('obsSize').textContent = `Browser Source ${view.width} × ${view.height}`;
}

$('pick').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', () => {
  file = ($('file').files && $('file').files[0]) || null;
  $('fileNote').textContent = file ? 'Logo încărcat pentru link.' : '';
});

$('build').addEventListener('click', async () => {
  const decoded = decodeToken($('paste').value);
  $('copy').hidden = true;
  $('url').hidden = true;
  $('previewPanel').hidden = true;
  $('placement').textContent = '';
  if (!decoded) {
    $('notice').textContent = 'Nu găsesc codul KIP1 în mesaj.';
    return;
  }
  let view = decoded.view;
  showSize(view);
  if (file) {
    $('notice').textContent = 'Se pregătește logo-ul…';
    try {
      const prepared = await prepareLogo(file);
      const box = boxFrom(view, decoded.placement, prepared.aspect);
      if (prepared.fits && prepared.forUrl) {
        view = { ...view, logo: { ...box, src: prepared.forUrl, aspect: prepared.aspect, fits: true } };
        $('placement').textContent = 'Logo-ul este în link.';
      } else {
        view = { ...view, logo: null };
        $('placement').textContent = `Logo-ul nu încape în link. Browser Source ${view.width} × ${view.height}. În OBS adaugă o sursă Image deasupra, la X ${Math.round(box.x)}, Y ${Math.round(box.y)}, lățime ${Math.round(box.w)}, înălțime ${Math.round(box.h)}, opacitate ${Math.round(box.opacity)}%.`;
      }
    } catch {
      $('notice').textContent = 'Nu am putut citi logo-ul. Încearcă PNG, JPG sau WebP.';
      return;
    }
  } else if (decoded.expectsLogo && decoded.placement) {
    const box = decoded.placement;
    $('placement').textContent = `Comanda are un logo, dar fișierul nu e în mesaj. Browser Source ${view.width} × ${view.height}. Încarcă logo-ul primit pe WhatsApp, apoi generează din nou. Poziție: X ${Math.round(box.x)}, Y ${Math.round(box.y)}, lățime ${Math.round(box.w)}, înălțime ${Math.round(box.h)}, opacitate ${Math.round(box.opacity)}%.`;
  }

  const url = sceneUrl(view, location.href);
  $('url').value = url;
  $('url').hidden = false;
  $('copy').hidden = false;
  $('notice').textContent = `Linkul curat este gata, fără watermark. În OBS setează Browser Source la ${view.width} × ${view.height}.`;
  $('previewPanel').hidden = false;
  $('frame').src = url;
  requestAnimationFrame(fit);
});

$('copy').addEventListener('click', async () => {
  const url = $('url').value;
  try {
    await navigator.clipboard.writeText(url);
    $('notice').textContent = 'Linkul a fost copiat.';
  } catch {
    $('url').focus();
    $('url').select();
    $('notice').textContent = 'Selectează linkul și copiază-l manual.';
  }
});

window.addEventListener('resize', fit);
