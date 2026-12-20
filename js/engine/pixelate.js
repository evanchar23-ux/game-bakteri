/**
 * pixelate.js
 * Alat bantu mengubah gambar biasa menjadi pixel-art:
 *  - diperkecil ke grid kecil (mis. lebar 48 pixel),
 *  - tepi dipertegas (alpha penuh / kosong),
 *  - diberi garis tepi gelap 1 pixel,
 *  - ditampilkan besar lewat CSS `image-rendering: pixelated`.
 *
 * Dipakai untuk patogen di menu (menuPixelPathogens.js) dan gambar menu
 * yang diberi atribut data-pixelate (logo, ikon kartu).
 */

export const ALPHA_CUT = 120;

/**
 * Pertegas tepi + beri garis tepi gelap 1 pixel.
 * @param {ImageData} src  gambar sumber (ukuran grid)
 * @param {ImageData} out  hasil (ukuran sama)
 * @param {object} [opts]  { outline: true }
 */
export function pixelateImageData(src, out, opts = {}) {
  const outline = opts.outline !== false;
  const w = src.width;
  const h = src.height;
  const s = src.data;
  const o = out.data;
  const solid = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) solid[i] = s[i * 4 + 3] > ALPHA_CUT ? 1 : 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const j = i * 4;
      if (solid[i]) {
        o[j] = s[j]; o[j + 1] = s[j + 1]; o[j + 2] = s[j + 2]; o[j + 3] = 255;
        continue;
      }
      let n = -1;
      if (outline) {
        if (x > 0 && solid[i - 1]) n = i - 1;
        else if (x < w - 1 && solid[i + 1]) n = i + 1;
        else if (y > 0 && solid[i - w]) n = i - w;
        else if (y < h - 1 && solid[i + w]) n = i + w;
      }
      if (n >= 0) {
        // warna tetangga digelapkan (sedikit kebiruan, seperti garis tepi sprite hero)
        const k = n * 4;
        o[j] = s[k] * 0.32; o[j + 1] = s[k + 1] * 0.28; o[j + 2] = s[k + 2] * 0.4 + 18; o[j + 3] = 255;
      } else {
        o[j + 3] = 0;
      }
    }
  }
}

/**
 * Ganti <img data-pixelate="48"> dengan <canvas> pixel-art (lebar 48 pixel grid).
 * Kelas, style, alt dan aria pada gambar dipindahkan ke canvas.
 */
export function pixelateImgElement(img) {
  const grid = parseInt(img.dataset.pixelate, 10) || 48;
  const run = () => {
    if (!img.naturalWidth || !img.isConnected) return;
    const w = grid + 2; // +2 untuk garis tepi kiri/kanan
    const h = Math.max(1, Math.round((grid * img.naturalHeight) / img.naturalWidth)) + 2;

    const buf = document.createElement('canvas');
    buf.width = w;
    buf.height = h;
    const g = buf.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 1, 1, w - 2, h - 2);

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    const out = ctx.createImageData(w, h);
    pixelateImageData(g.getImageData(0, 0, w, h), out, { outline: img.dataset.pixelOutline !== 'false' });
    ctx.putImageData(out, 0, 0);

    canvas.className = `${img.className} px-canvas`;
    const style = img.getAttribute('style');
    if (style) canvas.setAttribute('style', style);
    canvas.setAttribute('role', 'img');
    if (img.alt) canvas.setAttribute('aria-label', img.alt);
    else canvas.setAttribute('aria-hidden', 'true');
    img.replaceWith(canvas);
  };
  if (img.complete && img.naturalWidth) run();
  else img.addEventListener('load', run, { once: true });
}

export function pixelateImages(root = document) {
  root.querySelectorAll('img[data-pixelate]').forEach((img) => {
    try { pixelateImgElement(img); } catch (err) { console.warn('Gagal membuat pixel-art:', img.src, err); }
  });
}
