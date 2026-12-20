/**
 * pixelPickups.js
 * Sprite pixel-art untuk item yang jatuh di arena (ATP, sitokin/EXP, asam amino,
 * Vitamin C, Zinc, Vitamin D3). Sprite digambar SEKALI ke canvas kecil, dipertegas
 * (alpha penuh/kosong + garis tepi gelap 1 pixel), lalu di-cache.
 * Saat main, sprite cukup diperbesar dengan imageSmoothingEnabled = false.
 */

import { pixelateImageData } from './pixelate.js';
import { NUTRIENT_DRAW } from './pixelSpecimen.js';

/* Gambar dasar tiap item. grid = ukuran canvas kecil, scale = perbesaran di layar. */
const PICKUP_ART = {
  // bola energi ATP: kuning-oranye dengan kilat putih
  atp_orb: {
    grid: 11, scale: 2,
    draw(g, c) {
      g.fillStyle = '#ff9a00';
      g.beginPath(); g.arc(c, c, 4.4, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffd34d';
      g.beginPath(); g.arc(c - 0.6, c - 0.6, 3, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff';
      g.fillRect(Math.floor(c) - 2, Math.floor(c) - 2, 1, 1);
    }
  },
  // tetesan sitokin (EXP): tetes air biru muda
  cytokine_drop: {
    grid: 11, scale: 2,
    draw(g, c) {
      g.fillStyle = '#18b8e8';
      g.beginPath();
      g.moveTo(c, c - 5);
      g.quadraticCurveTo(c + 4.5, c + 0.5, c + 3.6, c + 2.4);
      g.arc(c, c + 1.6, 3.8, 0.2, Math.PI - 0.2);
      g.quadraticCurveTo(c - 4.5, c + 0.5, c, c - 5);
      g.fill();
      g.fillStyle = '#8ff1ff';
      g.fillRect(Math.floor(c) - 2, Math.floor(c), 1, 2);
    }
  },
  // asam amino: kapsul hijau-putih
  amino_acid: {
    grid: 12, scale: 3,
    draw(g, c) {
      g.save();
      g.translate(c, c);
      g.rotate(-Math.PI / 4);
      g.scale(0.8, 0.8);
      g.fillStyle = '#2fbf72';
      g.beginPath(); g.arc(-2.5, 0, 3.2, Math.PI / 2, (Math.PI * 3) / 2); g.lineTo(0, -3.2); g.lineTo(0, 3.2); g.closePath(); g.fill();
      g.fillRect(-2.5, -3.2, 2.5, 6.4);
      g.fillStyle = '#f3f7ff';
      g.beginPath(); g.arc(2.5, 0, 3.2, -Math.PI / 2, Math.PI / 2); g.lineTo(0, 3.2); g.lineTo(0, -3.2); g.closePath(); g.fill();
      g.fillRect(0, -3.2, 2.5, 6.4);
      g.fillStyle = '#b4f5c9';
      g.fillRect(-4, -2, 2, 1);
      g.restore();
    }
  },
  // nutrisi: pakai gambar yang sama dengan ensiklopedia, versi kecil tanpa tulisan
  vitamin_c: { grid: 14, scale: 3, nutrient: 'vitc' },
  zinc: { grid: 14, scale: 3, nutrient: 'zinc' },
  vitamin_d3: { grid: 14, scale: 3, nutrient: 'vitd' }
};

const cache = new Map();

function buildSprite(typeKey) {
  const art = PICKUP_ART[typeKey];
  if (!art || typeof document === 'undefined') return null;
  const n = art.grid;
  const buf = document.createElement('canvas');
  buf.width = buf.height = n;
  const b = buf.getContext('2d', { willReadFrequently: true });
  if (art.nutrient) {
    // gambar nutrisi dibuat untuk kotak 30px -> perkecil ke grid
    const k = (n - 2) / 30;
    b.save();
    b.translate(1, 1);
    b.scale(k, k);
    NUTRIENT_DRAW[art.nutrient](b, 15, { noText: true });
    b.restore();
  } else {
    art.draw(b, n / 2);
  }
  const out = document.createElement('canvas');
  out.width = out.height = n;
  const o = out.getContext('2d');
  const img = o.createImageData(n, n);
  pixelateImageData(b.getImageData(0, 0, n, n), img);
  o.putImageData(img, 0, 0);
  return { canvas: out, size: n * art.scale };
}

/** Sprite pixel untuk tipe item (null kalau tipe tidak dikenal). */
export function getPickupSprite(typeKey) {
  if (!cache.has(typeKey)) {
    let s = null;
    try { s = buildSprite(typeKey); } catch (err) { s = null; }
    cache.set(typeKey, s);
  }
  return cache.get(typeKey);
}
