import { decodeToken, sceneUrl } from '../creator/config.js';
import { prepareLogo } from '../creator/logo.js';

const $ = (id) => document.getElementById(id);
let file = null;

function fit() {
  const wrap = $('frameWrap');
  const scale = wrap.clientWidth / 1080;
  if (!scale) return;
  $('frame').style.transform = `scale(${scale})`;
}

function boxFrom(placement, aspect) {
  if (placement) return placement;
  let w = 420;
  let h = w / (aspect || 1);
  if (h > 640) {
    h = 640;
    w = h * (aspect || 1);
  }
  return { x: 1080 - 48 - w, y: 620, w, h, opacity: 100 };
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
  const aspect = 1;
  if (file) {
    $('notice').textContent = 'Se pregătește logo-ul…';
    try {
      const prepared = await prepareLogo(file);
      const box = boxFrom(decoded.placement, prepared.aspect || aspect);
      if (prepared.fits && prepared.forUrl) {
        view = { ...view, logo: { ...box, src: prepared.forUrl, aspect: prepared.aspect, fits: true } };
        $('placement').textContent = 'Logo-ul este în link.';
      } else {
        view = { ...view, logo: null };
        $('placement').textContent = `Logo-ul nu încape în link. În OBS adaugă o sursă Image deasupra, la X ${Math.round(box.x)}, Y ${Math.round(box.y)}, lățime ${Math.round(box.w)}, înălțime ${Math.round(box.h)}, opacitate ${Math.round(box.opacity)}%.`;
      }
    } catch {
      $('notice').textContent = 'Nu am putut citi logo-ul. Încearcă PNG, JPG sau WebP.';
      return;
    }
  } else if (decoded.expectsLogo && decoded.placement) {
    const box = decoded.placement;
    $('placement').textContent = `Comanda are un logo, dar fișierul nu e în mesaj. Încarcă logo-ul primit pe WhatsApp, apoi generează din nou. Poziție: X ${Math.round(box.x)}, Y ${Math.round(box.y)}, lățime ${Math.round(box.w)}, înălțime ${Math.round(box.h)}, opacitate ${Math.round(box.opacity)}%.`;
  }

  const url = sceneUrl(view, location.href);
  $('url').value = url;
  $('url').hidden = false;
  $('copy').hidden = false;
  $('notice').textContent = 'Linkul curat este gata. Nu are watermark.';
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
