/**
 * pixelSpecimen.js
 * Gambar spesimen ensiklopedia dalam gaya pixel-art (senada dengan game & home page):
 *   - sel imun  : sprite pixel karakter asli (assets/characters/<sel>/main.png)
 *   - patogen   : patogen asli dari game (kelas Pathogen) yang di-pixel-kan & beranimasi
 *   - nutrisi   : ikon pixel buatan (jeruk vitamin C, matahari vitamin D3, kristal zinc)
 * Kalau tipe tidak dikenal, kembalikan false supaya pemanggil memakai ilustrasi SVG lama.
 */

import { mountPixelPathogen } from './menuPixelPathogens.js';
import { pixelateImageData } from './pixelate.js';

const CELL_SPRITES = {
  macrophage: 'macrophage',
  neutrophil: 'neutrophil',
  bcell: 'b_cell',
  tcell: 't_cell'
};

const PATHOGEN_KEYS = {
  influenza: 'influenza',
  coronavirus: 'sars_cov_2',
  rhinovirus: 'rhinovirus',
  streptococcus: 'streptococcus',
  staphylococcus: 'staph_aureus',
  ecoli: 'escherichia_coli'
};

const NUTRIENT_GRID = 30;

/* ---------- ikon nutrisi: digambar kecil, lalu dipertegas jadi pixel + garis tepi ---------- */
export const NUTRIENT_DRAW = {
  // irisan jeruk (Vitamin C)
  vitc(g, c) {
    g.fillStyle = '#f28a00';
    g.beginPath(); g.arc(c, c + 1, 11, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffe3a3';
    g.beginPath(); g.arc(c, c + 1, 9, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffb02e';
    for (let i = 0; i < 6; i++) {
      const a0 = (i / 6) * Math.PI * 2 + 0.12;
      const a1 = ((i + 1) / 6) * Math.PI * 2 - 0.12;
      g.beginPath(); g.moveTo(c, c + 1); g.arc(c, c + 1, 8, a0, a1); g.closePath(); g.fill();
    }
    g.fillStyle = '#fff6dc';
    g.fillRect(c - 1, c, 2, 2);
    // daun
    g.fillStyle = '#3fbf5f';
    g.beginPath(); g.ellipse(c + 5, c - 11, 4, 2, -0.5, 0, Math.PI * 2); g.fill();
  },
  // matahari (Vitamin D3 dibuat kulit saat kena sinar matahari)
  vitd(g, c, opts = {}) {
    g.fillStyle = '#ffb020';
    for (let i = 0; i < 8; i++) {
      g.save();
      g.translate(c, c);
      g.rotate((i / 8) * Math.PI * 2);
      g.fillRect(-2, -13, 4, 6);
      g.restore();
    }
    g.fillStyle = '#ffd34d';
    g.beginPath(); g.arc(c, c, 8, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff1a8';
    g.fillRect(c - 5, c - 5, 3, 3);
    g.fillStyle = '#c96a00';
    g.font = 'bold 9px monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (!opts.noText) g.fillText('D', c + 1, c + 1);
  },
  // kristal / batu permata (ion Zinc)
  zinc(g, c, opts = {}) {
    const top = c - 11, mid = c - 4, bot = c + 12;
    g.fillStyle = '#8f97e8';
    g.beginPath();
    g.moveTo(c - 7, top); g.lineTo(c + 7, top); g.lineTo(c + 12, mid); g.lineTo(c, bot); g.lineTo(c - 12, mid);
    g.closePath(); g.fill();
    g.fillStyle = '#c9ceff';
    g.beginPath(); g.moveTo(c - 7, top); g.lineTo(c, top); g.lineTo(c - 4, mid); g.lineTo(c - 12, mid); g.closePath(); g.fill();
    g.fillStyle = '#b8c0ff';
    g.beginPath(); g.moveTo(c, top); g.lineTo(c + 7, top); g.lineTo(c + 4, mid); g.lineTo(c - 4, mid); g.closePath(); g.fill();
    g.fillStyle = '#6a72c9';
    g.beginPath(); g.moveTo(c + 4, mid); g.lineTo(c + 12, mid); g.lineTo(c, bot); g.closePath(); g.fill();
    g.fillStyle = '#ffffff';
    g.fillRect(c - 7, mid - 4, 2, 2);
    g.fillStyle = '#5a3fd6';
    g.font = 'bold 8px monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (!opts.noText) g.fillText('Zn', c, c + 2);
  }
};

function makeNutrientCanvas(type) {
  const draw = NUTRIENT_DRAW[type];
  if (!draw) return null;
  const n = NUTRIENT_GRID;
  const buf = document.createElement('canvas');
  buf.width = buf.height = n;
  const b = buf.getContext('2d', { willReadFrequently: true });
  draw(b, n / 2);
  const out = document.createElement('canvas');
  out.width = out.height = n;
  const o = out.getContext('2d');
  const img = o.createImageData(n, n);
  pixelateImageData(b.getImageData(0, 0, n, n), img);
  o.putImageData(img, 0, 0);
  return out;
}

/**
 * Isi `el` dengan spesimen pixel untuk `visualType`.
 * @returns {boolean} true kalau berhasil (tipe dikenal)
 */
export function renderPixelSpecimen(el, visualType) {
  if (!el) return false;
  let node = null;
  let kind = '';

  if (CELL_SPRITES[visualType]) {
    node = document.createElement('img');
    node.src = `assets/characters/${CELL_SPRITES[visualType]}/main.png`;
    node.alt = '';
    kind = 'cell';
  } else if (PATHOGEN_KEYS[visualType]) {
    node = document.createElement('canvas');
    node.dataset.pathogen = PATHOGEN_KEYS[visualType];
    node.dataset.grid = '44';
    kind = 'pathogen';
  } else if (NUTRIENT_DRAW[visualType]) {
    node = makeNutrientCanvas(visualType);
    kind = 'nutrient';
  }
  if (!node) return false;

  node.classList.add('px-specimen', `px-specimen-${kind}`);
  el.innerHTML = '';
  const stage = document.createElement('div');
  stage.className = 'px-specimen-stage';
  const shadow = document.createElement('div');
  shadow.className = 'px-specimen-shadow';
  stage.append(shadow, node);
  el.appendChild(stage);

  if (kind === 'pathogen') {
    try {
      mountPixelPathogen(node);
    } catch (err) {
      console.warn('Spesimen patogen pixel gagal:', visualType, err);
      return false;
    }
  }
  return true;
}
