import { packLogo } from './config.js?v=formats-20261207';

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('logo'));
    img.src = src;
  });
}

function draw(img, edge) {
  const scale = Math.min(1, edge / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
  const w = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { alpha: true });
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  return { canvas, ctx, w, h };
}

function hasAlpha(ctx, w, h) {
  const data = ctx.getImageData(0, 0, w, h).data;
  const step = Math.max(4, Math.floor(data.length / 4000)) * 4;
  for (let i = 3; i < data.length; i += step) {
    if (data[i] < 250) return true;
  }
  return false;
}

function encode(canvas, type, quality) {
  const url = canvas.toDataURL(type, quality);
  if (type === 'image/webp' && !url.startsWith('data:image/webp')) return '';
  return url;
}

export async function prepareLogo(file) {
  if (!file) throw new Error('logo');
  if (file.size > 8 * 1024 * 1024) {
    const error = new Error('size');
    error.code = 'size';
    throw error;
  }
  const type = file.type || '';
  if (type && !/^image\/(png|jpeg|webp|gif)$/.test(type)) {
    const error = new Error('type');
    error.code = 'type';
    throw error;
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(objectUrl);
    const aspect = (img.naturalWidth || 1) / (img.naturalHeight || 1);
    const preview = draw(img, 800);
    const alpha = hasAlpha(preview.ctx, preview.w, preview.h);
    const previewUrl = encode(preview.canvas, 'image/webp', 0.86) || encode(preview.canvas, alpha ? 'image/png' : 'image/jpeg', 0.86);
    let forUrl = '';
    const edges = [480, 360, 280, 220, 160];
    const qualities = [0.8, 0.66, 0.52, 0.4];
    for (const edge of edges) {
      const sized = draw(img, edge);
      const types = ['image/webp', alpha ? 'image/png' : 'image/jpeg'];
      for (const mime of types) {
        for (const quality of qualities) {
          const url = encode(sized.canvas, mime, quality);
          if (!url) break;
          const packed = packLogo(url);
          if (packed) {
            forUrl = url;
            break;
          }
        }
        if (forUrl) break;
      }
      if (forUrl) break;
    }
    return { src: previewUrl, forUrl, fits: Boolean(forUrl), aspect };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
