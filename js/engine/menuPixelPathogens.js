/**
 * menuPixelPathogens.js
 * Menampilkan patogen ASLI dari game (kelas Pathogen) sebagai karakter pixel-art di menu utama.
 *
 * Caranya: patogen digambar ke canvas kecil (mis. 40x40), lalu tepinya dipertegas
 * (alpha dibuat penuh/kosong) dan diberi garis tepi gelap 1 pixel, supaya senada dengan
 * sprite pixel sel imun. Canvas kecil itu diperbesar lewat CSS (image-rendering: pixelated).
 *
 * Pemakaian di HTML: <canvas class="mr-pixel-pathogen" data-pathogen="influenza" data-grid="40"></canvas>
 */

import { Pathogen } from '../entities/Pathogen.js';
import { ALPHA_CUT, pixelateImageData } from './pixelate.js';

const FPS = 10;            // animasi patah-patah khas pixel-art
const MEASURE_SIZE = 320;  // canvas ukur untuk mencari jangkauan gambar patogen

/** Jarak terjauh pixel patogen dari titik tengah (dipakai untuk skala, tidak tergantung rotasi). */
function measureReach(key) {
  const c = document.createElement('canvas');
  c.width = c.height = MEASURE_SIZE;
  const g = c.getContext('2d');
  const probe = makePathogen(key);
  let reach = probe.radius * 1.4;
  // ukur beberapa sudut supaya duri/ekor ikut terhitung
  for (let i = 0; i < 4; i++) {
    probe.rotation = (i * Math.PI) / 4;
    g.clearRect(0, 0, MEASURE_SIZE, MEASURE_SIZE);
    drawPathogen(g, probe, MEASURE_SIZE / 2, MEASURE_SIZE / 2, 1);
    const d = g.getImageData(0, 0, MEASURE_SIZE, MEASURE_SIZE).data;
    for (let y = 0; y < MEASURE_SIZE; y++) {
      for (let x = 0; x < MEASURE_SIZE; x++) {
        if (d[(y * MEASURE_SIZE + x) * 4 + 3] > ALPHA_CUT) {
          const r = Math.hypot(x - MEASURE_SIZE / 2, y - MEASURE_SIZE / 2);
          if (r > reach) reach = r;
        }
      }
    }
  }
  // flagela/ekor tipis jangan membuat badan patogen jadi kecil sekali
  return Math.min(reach, probe.radius * 2.3, MEASURE_SIZE / 2);
}

function makePathogen(key) {
  const p = new Pathogen(0, 0, key, false);
  p.renderOverheadUI = () => {}; // tanpa label & bar HP di menu
  return p;
}

/** Gambar patogen dengan titik tengah (cx, cy) dan skala k. */
function drawPathogen(ctx, p, cx, cy, k) {
  const camera = {
    viewportWidth: 1e6,
    viewportHeight: 1e6,
    getRenderOffset: () => ({ x: -cx / k, y: -cy / k })
  };
  ctx.save();
  ctx.scale(k, k);
  p.render(ctx, camera);
  ctx.restore();
}

class PixelPathogenSprite {
  constructor(canvas) {
    this.canvas = canvas;
    this.key = canvas.dataset.pathogen || 'influenza';
    this.grid = parseInt(canvas.dataset.grid, 10) || 40;
    canvas.width = canvas.height = this.grid;
    this.ctx = canvas.getContext('2d');
    this.buffer = document.createElement('canvas');
    this.buffer.width = this.buffer.height = this.grid;
    this.bctx = this.buffer.getContext('2d', { willReadFrequently: true });

    this.pathogen = makePathogen(this.key);
    this.isVirus = this.pathogen.def.type === 'virus';
    this.baseRotation = parseFloat(canvas.dataset.rotate || '') || (this.isVirus ? 0 : -0.5);
    this.pathogen.rotation = this.baseRotation;
    this.phase = Math.random() * Math.PI * 2;
    // sisakan 2 pixel untuk garis tepi
    this.scale = (this.grid / 2 - 2) / measureReach(this.key);
  }

  draw(t) {
    const p = this.pathogen;
    // virus berputar pelan, bakteri bergoyang
    p.rotation = this.isVirus
      ? this.baseRotation + t * 0.6 + this.phase
      : this.baseRotation + Math.sin(t * 1.6 + this.phase) * 0.18;
    p.wobblePhase = 0; // tanpa getaran halus (tidak terlihat di pixel)

    const g = this.grid;
    this.bctx.clearRect(0, 0, g, g);
    drawPathogen(this.bctx, p, g / 2, g / 2, this.scale);
    const src = this.bctx.getImageData(0, 0, g, g);
    const out = this.ctx.createImageData(g, g);
    pixelateImageData(src, out);
    this.ctx.putImageData(out, 0, 0);
  }
}

/* ---------- satu ticker bersama untuk semua sprite patogen pixel ---------- */
const liveSprites = new Set();
let tickerStarted = false;
function startTicker() {
  if (tickerStarted) return;
  tickerStarted = true;
  const start = performance.now();
  let last = 0;
  const tick = (now) => {
    requestAnimationFrame(tick);
    if (document.hidden || now - last < 1000 / FPS) return;
    last = now;
    const t = (now - start) / 1000;
    liveSprites.forEach((s) => {
      if (!s.canvas.isConnected) { liveSprites.delete(s); return; } // canvas sudah dibuang
      if (s.canvas.offsetParent !== null) s.draw(t);               // lewati kalau tersembunyi
    });
  };
  requestAnimationFrame(tick);
}

/** Pasang satu canvas sebagai patogen pixel beranimasi (dipakai juga oleh ensiklopedia). */
export function mountPixelPathogen(canvas) {
  const s = new PixelPathogenSprite(canvas);
  s.draw(0);
  liveSprites.add(s);
  startTicker();
  return s;
}

/**
 * Pasang semua canvas patogen pixel di dalam `root`.
 * Animasi otomatis berhenti saat menu tidak terlihat atau tab tidak aktif.
 */
export function initMenuPixelPathogens(root = document) {
  const canvases = [...root.querySelectorAll('canvas.mr-pixel-pathogen')];
  if (!canvases.length) return null;
  const sprites = [];
  canvases.forEach((c) => {
    try {
      sprites.push(mountPixelPathogen(c));
    } catch (err) {
      console.warn('Patogen pixel gagal dibuat:', c.dataset.pathogen, err);
    }
  });
  return sprites;
}
