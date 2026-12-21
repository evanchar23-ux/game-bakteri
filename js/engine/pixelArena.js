/**
 * pixelArena.js
 * Latar arena bergaya pixel-art untuk 6 organ beserta efek gerak khas tiap organ:
 * - Paru-paru     : latar "bernapas" (mengembang-mengempis), tanda + bercahaya & gelembung udara naik
 * - Usus          : gelombang peristaltik (latar bergoyang berirama), butir nutrisi hanyut ke kanan
 * - Kulit (luka)  : denyut hangat peradangan, debu/serpihan melayang, kilau berkedip
 * - Pembuluh darah: sel darah merah & putih mengalir, denyut jantung "lub-dub"
 * - Otak (saraf)  : percikan sinyal sinapsis berkedip & melayang, kilatan listrik saraf berkala
 * - Lambung       : asam bergoyang pelan (mengaduk), gelembung asam naik lalu pecah
 */

const ARENA_DIR = 'assets/arenas';
const PIXEL_THEMES = ['lungs', 'gut', 'skin', 'bloodstream', 'brain', 'stomach'];
// Warna di luar dunia (terlihat saat kamera zoom-out) untuk latar yang gelap/kontras
const EDGE_COLORS = { brain: '#3a1d5e', stomach: '#a53a50' };

function loadImage(src) {
  const img = new Image();
  img.src = src;
  return img;
}

function ready(img) {
  return img && img.complete && img.naturalWidth > 0;
}

/**
 * Membuat sprite pixel kecil dari pola teks. Setiap karakter = 1 pixel.
 * '.' = transparan, karakter lain dipetakan lewat palette.
 */
function makePixelSprite(rows, palette) {
  const h = rows.length;
  const w = rows[0].length;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const col = palette[rows[y][x]];
      if (col) {
        g.fillStyle = col;
        g.fillRect(x, y, 1, 1);
      }
    }
  }
  return c;
}

const rand = (a, b) => a + Math.random() * (b - a);

export class PixelArenaRenderer {
  constructor() {
    this.backgrounds = {};
    PIXEL_THEMES.forEach((t) => { this.backgrounds[t] = loadImage(`${ARENA_DIR}/${t}.png`); });
    this.rbc = loadImage(`${ARENA_DIR}/rbc.png`);
    this.wbc = loadImage(`${ARENA_DIR}/wbc.png`);
    this.nutrient = loadImage(`${ARENA_DIR}/nutrient.png`);

    this.sprites = {
      plus: makePixelSprite([
        '..OOO..',
        '..OWO..',
        'OOOWOOO',
        'OWWWWWO',
        'OOOWOOO',
        '..OWO..',
        '..OOO..'
      ], { O: '#5aa6ff', W: '#eaf6ff' }),
      bubble: makePixelSprite([
        '...OOO...',
        '.OOfffOO.',
        '.OWffffO.',
        'OWWfffffO',
        'OWffffffO',
        'OfffffffO',
        '.OfffffO.',
        '.OOfffOO.',
        '...OOO...'
      ], { O: 'rgba(225, 244, 255, 0.95)', W: '#ffffff', f: 'rgba(200, 232, 255, 0.28)' }),
      spark: makePixelSprite([
        '..W..',
        '..W..',
        'WWWWW',
        '..W..',
        '..W..'
      ], { W: '#fff6d8' }),
      warmPlus: makePixelSprite([
        '.O.',
        'OWO',
        '.O.'
      ], { O: '#ffd9a8', W: '#fff4e2' }),
      // sinyal saraf: titik bercahaya merah muda-ungu
      synapse: makePixelSprite([
        '..OOO..',
        '.OPPPO.',
        'OPPWPPO',
        'OPWWWPO',
        'OPPWPPO',
        '.OPPPO.',
        '..OOO..'
      ], { O: 'rgba(190, 120, 255, 0.55)', P: '#ff9ad5', W: '#fff0fa' }),
      // gelembung asam lambung
      acidBubble: makePixelSprite([
        '...OOO...',
        '.OOfffOO.',
        '.OWffffO.',
        'OWWfffffO',
        'OWffffffO',
        'OfffffffO',
        '.OfffffO.',
        '.OOfffOO.',
        '...OOO...'
      ], { O: '#fff1bd', W: '#fffbe8', f: 'rgba(255, 217, 120, 0.45)' })
    };

    this.theme = null;
    this.items = [];
    this.lastNow = performance.now();
    this.time = 0;
  }

  handles(theme) {
    return PIXEL_THEMES.includes(theme) && ready(this.backgrounds[theme]);
  }

  // ---------------------------------------------------------------------------
  // Partikel efek gerak (dibuat ulang setiap ganti arena)
  // ---------------------------------------------------------------------------
  seed(theme, W, H) {
    this.theme = theme;
    this.items = [];
    const add = (n, make) => { for (let i = 0; i < n; i++) this.items.push(make()); };

    if (theme === 'lungs') {
      add(46, () => ({ kind: 'plus', x: rand(0, W), y: rand(0, H), vy: -rand(14, 34), sway: rand(10, 26), ph: rand(0, 6.28), scale: Math.random() < 0.3 ? 5 : 4 }));
      add(26, () => ({ kind: 'bubble', x: rand(0, W), y: rand(0, H), vy: -rand(20, 48), sway: rand(6, 18), ph: rand(0, 6.28), scale: Math.random() < 0.4 ? 5 : 3 }));
    } else if (theme === 'gut') {
      add(34, () => ({ kind: 'nutrient', x: rand(0, W), y: rand(0, H), vx: rand(22, 48), ph: rand(0, 6.28), scale: rand(0.8, 1.3) }));
      add(18, () => ({ kind: 'bubble', x: rand(0, W), y: rand(0, H), vy: -rand(10, 24), vx: rand(16, 30), sway: 8, ph: rand(0, 6.28), scale: 3 }));
    } else if (theme === 'skin') {
      add(80, () => ({ kind: 'mote', x: rand(0, W), y: rand(0, H), vx: rand(-10, 10), vy: rand(-14, -4), ph: rand(0, 6.28), size: Math.random() < 0.3 ? 8 : 5 }));
      add(30, () => ({ kind: 'spark', x: rand(0, W), y: rand(0, H), ph: rand(0, 6.28), speed: rand(1.2, 2.4), scale: Math.random() < 0.4 ? 5 : 4 }));
      add(20, () => ({ kind: 'warmPlus', x: rand(0, W), y: rand(0, H), vy: -rand(6, 14), ph: rand(0, 6.28), scale: 6 }));
    } else if (theme === 'bloodstream') {
      add(30, () => ({ kind: 'rbc', x: rand(-200, W), y: rand(80, H - 80), vx: rand(70, 150), ph: rand(0, 6.28), amp: rand(10, 30), scale: rand(1.6, 2.6) }));
      add(5, () => ({ kind: 'wbc', x: rand(-200, W), y: rand(120, H - 120), vx: rand(28, 50), ph: rand(0, 6.28), amp: rand(16, 34), scale: rand(1.8, 2.4) }));
      add(40, () => ({ kind: 'mote', x: rand(0, W), y: rand(0, H), vx: rand(60, 120), vy: rand(-6, 6), ph: rand(0, 6.28), size: 6, color: 'rgba(255, 140, 150, 0.55)' }));
    } else if (theme === 'brain') {
      add(44, () => ({ kind: 'synapse', x: rand(0, W), y: rand(0, H), vx: rand(-14, 14), vy: rand(-10, 10), ph: rand(0, 6.28), speed: rand(1.4, 3), scale: Math.random() < 0.3 ? 5 : 3 }));
      add(50, () => ({ kind: 'mote', x: rand(0, W), y: rand(0, H), vx: rand(-8, 8), vy: rand(-12, -4), ph: rand(0, 6.28), size: Math.random() < 0.3 ? 6 : 4, color: 'rgba(220, 170, 255, 0.7)' }));
    } else if (theme === 'stomach') {
      add(40, () => ({ kind: 'acidBubble', x: rand(0, W), y: rand(0, H), vy: -rand(18, 46), sway: rand(6, 16), ph: rand(0, 6.28), scale: Math.random() < 0.35 ? 5 : 3 }));
      add(36, () => ({ kind: 'mote', x: rand(0, W), y: rand(0, H), vx: rand(-14, 14), vy: rand(-8, 8), ph: rand(0, 6.28), size: 5, color: 'rgba(255, 246, 200, 0.75)' }));
    }
  }

  updateItems(dt, W, H) {
    const t = this.time;
    const wrap = (p, m = 120) => {
      if (p.x > W + m) p.x = -m;
      if (p.x < -m) p.x = W + m;
      if (p.y < -m) p.y = H + m;
      if (p.y > H + m) p.y = -m;
    };
    for (const p of this.items) {
      if (p.vx) p.x += p.vx * dt;
      if (p.vy) p.y += p.vy * dt;
      if (p.kind === 'mote') p.x += Math.sin(t * 0.8 + p.ph) * 6 * dt;
      wrap(p);
    }
  }

  // ---------------------------------------------------------------------------
  // Render utama. Mengembalikan false jika arena ini bukan arena pixel.
  // ---------------------------------------------------------------------------
  render(ctx, camera, organDef) {
    const theme = organDef.themeType || 'lungs';
    if (!this.handles(theme)) return false;

    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastNow) / 1000);
    this.lastNow = now;
    this.time += dt;
    const t = this.time;

    const W = camera.worldWidth;
    const H = camera.worldHeight;
    if (this.theme !== theme) this.seed(theme, W, H);
    this.updateItems(dt, W, H);

    const cam = camera.getRenderOffset();
    const img = this.backgrounds[theme];

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // Warna dasar di luar dunia (terlihat saat kamera zoom-out sinematik)
    ctx.fillStyle = EDGE_COLORS[theme] || organDef.bgEdgeColor || '#9fd8f7';
    const pad = Math.max(camera.viewportWidth, camera.viewportHeight);
    ctx.fillRect(-pad, -pad, camera.viewportWidth + pad * 2, camera.viewportHeight + pad * 2);

    // Skala "cover": gambar 3:2 memenuhi dunia persegi, sisi kiri-kanan terpotong rata
    let k = 1;
    let beat = 0;
    if (theme === 'lungs') {
      k = 1 + 0.016 * Math.sin(t * 1.1);                       // napas ~5,7 detik
    } else if (theme === 'bloodstream') {
      const ph = (t % 0.95) / 0.95;                            // detak ~63 bpm
      beat = Math.exp(-Math.pow((ph - 0.08) / 0.05, 2)) + 0.6 * Math.exp(-Math.pow((ph - 0.3) / 0.06, 2));
      k = 1 + 0.006 * beat;
    } else if (theme === 'stomach') {
      k = 1.02 + 0.01 * Math.sin(t * 0.7);                     // dinding lambung mengaduk pelan
    }
    const s = Math.max(W / img.naturalWidth, H / img.naturalHeight) * k;
    const dw = img.naturalWidth * s;
    const dh = img.naturalHeight * s;
    // lambung: isi bergoyang kiri-kanan seperti diaduk
    const slosh = theme === 'stomach' ? Math.round(Math.sin(t * 0.7) * 10) : 0;
    const ox = (W - dw) / 2 - cam.x + slosh;
    const oy = (H - dh) / 2 - cam.y;

    if (theme === 'gut') {
      this.drawPeristalsis(ctx, camera, img, s, ox, oy, t);
    } else {
      ctx.drawImage(img, ox, oy, dw, dh);
    }

    // Lapisan efek per organ
    if (theme === 'lungs') {
      const breath = (Math.sin(t * 1.1) + 1) / 2;
      ctx.fillStyle = `rgba(235, 248, 255, ${0.05 + breath * 0.07})`;
      ctx.fillRect(-pad, -pad, camera.viewportWidth + pad * 2, camera.viewportHeight + pad * 2);
    } else if (theme === 'skin') {
      const throb = (Math.sin(t * 1.6) + 1) / 2;
      const g = ctx.createRadialGradient(W / 2 - cam.x, H / 2 - cam.y, 100, W / 2 - cam.x, H / 2 - cam.y, W * 0.75);
      g.addColorStop(0, `rgba(255, 120, 110, ${0.04 + throb * 0.08})`);
      g.addColorStop(1, 'rgba(255, 120, 110, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(-pad, -pad, camera.viewportWidth + pad * 2, camera.viewportHeight + pad * 2);
    } else if (theme === 'brain') {
      // kilatan listrik saraf: tiap ~3,2 detik layar berpendar ungu sesaat
      const ph = (t % 3.2) / 3.2;
      const flash = Math.exp(-Math.pow((ph - 0.05) / 0.025, 2)) + 0.5 * Math.exp(-Math.pow((ph - 0.13) / 0.02, 2));
      if (flash > 0.02) {
        ctx.fillStyle = `rgba(210, 150, 255, ${0.13 * flash})`;
        ctx.fillRect(-pad, -pad, camera.viewportWidth + pad * 2, camera.viewportHeight + pad * 2);
      }
    }

    this.drawItems(ctx, cam, t);

    if (theme === 'bloodstream' && beat > 0.02) {
      const cx = camera.viewportWidth / 2;
      const cy = camera.viewportHeight / 2;
      const g = ctx.createRadialGradient(cx, cy, camera.viewportWidth * 0.3, cx, cy, camera.viewportWidth * 0.8);
      g.addColorStop(0, 'rgba(120, 0, 20, 0)');
      g.addColorStop(1, `rgba(120, 0, 20, ${0.22 * beat})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, camera.viewportWidth, camera.viewportHeight);
    }

    // Garis batas arena tipis gaya pixel
    ctx.strokeStyle = 'rgba(40, 30, 60, 0.35)';
    ctx.lineWidth = 8;
    ctx.strokeRect(-cam.x, -cam.y, W, H);

    ctx.restore();
    return true;
  }

  // Usus: gambar dipotong menjadi pita horizontal yang bergeser seperti gelombang peristaltik
  drawPeristalsis(ctx, camera, img, s, ox, oy, t) {
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const strip = 3;                                            // tinggi pita dalam pixel gambar
    const zoom = camera.zoom || 1;
    const viewTop = camera.viewportHeight / 2 - camera.viewportHeight / (2 * zoom);
    const viewBottom = camera.viewportHeight / 2 + camera.viewportHeight / (2 * zoom);
    const y0 = Math.max(0, Math.floor((viewTop - oy) / s / strip) * strip - strip);
    const y1 = Math.min(ih, Math.ceil((viewBottom - oy) / s) + strip);

    // Kontraksi berkala: gelombang menguat lalu tenang kembali
    const squeeze = Math.pow(Math.max(0, Math.sin(t * 1.4)), 3);
    const amp = 3 + squeeze * 11;                               // pergeseran dalam pixel layar

    for (let y = y0; y < y1; y += strip) {
      const off = Math.sin(y * 0.045 - t * 3.2) * amp;
      ctx.drawImage(img, 0, y, iw, strip, Math.round(ox + off), Math.round(oy + y * s), iw * s, Math.ceil(strip * s) + 1);
    }
  }

  drawItems(ctx, cam, t) {
    const sp = this.sprites;
    for (const p of this.items) {
      let x = p.x - cam.x;
      let y = p.y - cam.y;
      switch (p.kind) {
        case 'plus': {
          x += Math.sin(t * 1.3 + p.ph) * p.sway;
          const a = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.6 + p.ph));
          ctx.globalAlpha = a;
          const size = sp.plus.width * p.scale;
          ctx.drawImage(sp.plus, Math.round(x - size / 2), Math.round(y - size / 2), size, size);
          break;
        }
        case 'bubble': {
          x += Math.sin(t * 1.7 + p.ph) * p.sway;
          ctx.globalAlpha = 0.85;
          const size = sp.bubble.width * p.scale;
          ctx.drawImage(sp.bubble, Math.round(x - size / 2), Math.round(y - size / 2), size, size);
          break;
        }
        case 'synapse': {
          const a = 0.25 + 0.75 * Math.max(0, Math.sin(t * p.speed + p.ph));
          ctx.globalAlpha = a;
          const size = sp.synapse.width * p.scale * (0.8 + 0.2 * a);
          ctx.drawImage(sp.synapse, Math.round(x - size / 2), Math.round(y - size / 2), size, size);
          break;
        }
        case 'acidBubble': {
          x += Math.sin(t * 1.5 + p.ph) * p.sway;
          ctx.globalAlpha = 0.9;
          const size = sp.acidBubble.width * p.scale;
          ctx.drawImage(sp.acidBubble, Math.round(x - size / 2), Math.round(y - size / 2), size, size);
          break;
        }
        case 'spark': {
          const a = Math.max(0, Math.sin(t * p.speed + p.ph));
          if (a < 0.05) break;
          ctx.globalAlpha = a;
          const size = sp.spark.width * p.scale * (0.7 + 0.3 * a);
          ctx.drawImage(sp.spark, Math.round(x - size / 2), Math.round(y - size / 2), size, size);
          break;
        }
        case 'warmPlus': {
          ctx.globalAlpha = 0.5 + 0.4 * Math.sin(t * 2 + p.ph);
          const size = sp.warmPlus.width * p.scale;
          ctx.drawImage(sp.warmPlus, Math.round(x - size / 2), Math.round(y - size / 2), size, size);
          break;
        }
        case 'mote': {
          ctx.globalAlpha = 0.55 + 0.35 * Math.sin(t * 1.5 + p.ph);
          ctx.fillStyle = p.color || 'rgba(255, 238, 214, 0.9)';
          ctx.fillRect(Math.round(x), Math.round(y), p.size, p.size);
          break;
        }
        case 'nutrient': {
          if (!ready(this.nutrient)) break;
          y += Math.sin(t * 1.6 + p.ph) * 10;
          ctx.globalAlpha = 0.95;
          const w = this.nutrient.naturalWidth * p.scale;
          const h = this.nutrient.naturalHeight * p.scale;
          ctx.drawImage(this.nutrient, Math.round(x - w / 2), Math.round(y - h / 2), w, h);
          break;
        }
        case 'rbc':
        case 'wbc': {
          const img = p.kind === 'rbc' ? this.rbc : this.wbc;
          if (!ready(img)) break;
          y += Math.sin(t * 1.2 + p.ph) * p.amp;
          // sel darah merah sedikit "jungkir" saat mengalir (pipih-melebar)
          const squash = p.kind === 'rbc' ? 0.75 + 0.25 * Math.abs(Math.sin(t * 1.5 + p.ph)) : 1;
          ctx.globalAlpha = 1;
          const w = img.naturalWidth * p.scale;
          const h = img.naturalHeight * p.scale * squash;
          ctx.drawImage(img, Math.round(x - w / 2), Math.round(y - h / 2), w, h);
          break;
        }
      }
    }
    ctx.globalAlpha = 1;
  }
}
