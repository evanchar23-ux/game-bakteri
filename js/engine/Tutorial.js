/**
 * Tutorial.js
 * Latihan bermain (demo): pemain dipandu langkah demi langkah di arena sungguhan.
 * Tiap sel punya latihan sendiri (lihat CELL_GUIDE): perkenalan, cara menyerang, kombo andalan, dan ujian.
 * Tiap langkah: karakter memberi CONTOH sendiri, lalu GILIRANMU mencobanya.
 * Kuman latihan diam di tempat dan pemain tidak bisa mati.
 */

import { sound } from '../audio/sound.js';
import { ORGAN_STAGES } from '../data/organs.js';
import { IMMUNE_CELLS } from '../data/cells.js';
import { CELL_SKILLS, SUPER_COOLDOWN } from '../data/skills.js';
import { Pickup } from '../entities/Pickup.js';

const DONE_KEY = 'viral_slayer_tutorials';   // { macrophage: true, ... }
const PRAISE = ['BAGUS!', 'MANTAP!', 'KEREN!', 'HEBAT!'];
const PRAISE_TIME = 1.3;
const $ = (id) => document.getElementById(id);

/**
 * Isi latihan khusus tiap sel. Teks berpasangan = [PC, HP].
 * space/q/e : akibat skill yang terlihat pemain
 * combo     : kombo andalan, Spasi lalu `then` ('kill' = kalahkan 1 kuman, 'q' = jurus Q)
 */
const CELL_GUIDE = {
  macrophage: {
    intro: 'Aku penjaga pemakan kuman! Badanku paling tebal, tapi aku harus mendekat untuk menelan kuman.',
    attack: ['Dekati kuman, arahkan mouse ke kuman, lalu klik kiri untuk menelannya. HP kamu ikut pulih!', 'Dekati kuman, lalu tahan TEMBAK untuk menelannya. HP kamu ikut pulih!'],
    space: 'Kuman di sekitarmu jadi lambat dan lebih mudah dikalahkan.',
    q: 'Ledakan enzim menghantam kuman di sekitarmu.',
    e: 'HP kamu dan kesehatan organ pulih.',
    combo: {
      name: 'TANDAI LALU TELAN', then: 'kill', near: 95,
      text: ['Tekan SPASI untuk melemahkan kuman, lalu telan dengan klik kiri.', 'Tekan SKILL untuk melemahkan kuman, lalu telan dengan TEMBAK.']
    },
    final: 'Kamu paling kuat dari dekat. Maju dan telan 6 kuman!', enemy: 'staph_aureus'
  },
  neutrophil: {
    intro: 'Aku pasukan tercepat! Tembakanku beruntun, tapi badanku tipis, jadi teruslah bergerak.',
    attack: ['Arahkan mouse ke kuman, lalu tahan klik kiri untuk menembak beruntun.', 'Tahan TEMBAK untuk menembak beruntun. Bidikannya otomatis.'],
    space: 'Jaring menjerat kuman di dekatmu sampai tidak bisa kabur.',
    q: 'Ledakan oksigen menghantam kuman di sekitarmu.',
    e: 'Lari dan menembak jadi lebih cepat selama 4 detik.',
    combo: {
      name: 'JERAT LALU TEMBAK', then: 'kill', near: 95,
      text: ['Tekan SPASI untuk menjerat kuman, lalu tembak dengan klik kiri selagi terjebak.', 'Tekan SKILL untuk menjerat kuman, lalu TEMBAK selagi terjebak.']
    },
    final: 'Jangan diam di tempat! Menembaklah sambil menjauh dari 6 kuman ini.', enemy: 'staph_aureus'
  },
  b_cell: {
    intro: 'Aku penembak antibodi! Antibodiku mengejar kuman sendiri, jadi bertarunglah dari jauh.',
    attack: ['Arahkan mouse ke dekat kuman, lalu tahan klik kiri. Antibodinya berbelok mengejar kuman.', 'Tahan TEMBAK. Antibodinya berbelok mengejar kuman.'],
    space: 'Semua kuman ditandai, jadi seranganmu lebih sakit.',
    q: 'Kuman yang sudah ditandai digumpalkan, lalu meledak.',
    e: 'Perisai antibodi menahan serangan kuman.',
    combo: {
      name: 'TANDAI LALU LEDAKKAN', then: 'q', near: 150,
      text: ['Tekan SPASI untuk menandai semua kuman, lalu Q untuk meledakkannya. Q hanya mengenai kuman yang ditandai!', 'Tekan SKILL untuk menandai kuman, lalu JURUS untuk meledakkannya.']
    },
    final: 'Jaga jarak dan biarkan antibodimu mengejar 6 kuman ini.', enemy: 'influenza'
  },
  t_cell: {
    intro: 'Aku pembasmi sel terinfeksi! Tombakku menembus banyak kuman dan paling sering kena kritis.',
    attack: ['Tombakmu menembus sampai 3 kuman. Arahkan mouse ke kuman yang berjajar, lalu tahan klik kiri.', 'Tombakmu menembus sampai 3 kuman. Tahan TEMBAK ke arah kuman yang berjajar.'],
    lined: true,
    space: 'Kamu melesat cepat ke arah bidikan.',
    q: 'Kuman di sekitarmu hancur dari dalam.',
    e: 'Sinyal kimia melukai dan memperlambat kuman di sekitarmu.',
    combo: {
      name: 'MELESAT LALU HANCURKAN', then: 'q', near: 320, lined: true,
      text: ['Arahkan mouse ke kuman, tekan SPASI untuk melesat ke sana, lalu Q untuk menghancurkannya.', 'Tekan SKILL untuk melesat ke arah kuman, lalu JURUS untuk menghancurkannya.']
    },
    final: 'Melesat masuk, serang kuman yang berjajar, lalu keluar. Kalahkan 6 kuman!', enemy: 'influenza'
  }
};

/**
 * general: langkah umum, dilewati kalau pemain sudah pernah latihan dengan sel lain
 * keys  : tombol PC yang ditampilkan [kode, tulisan]
 * touch : tulisan tombol di HP
 * focus : elemen yang ditunjuk panah [PC, HP]
 * goal  : jumlah yang harus dicapai
 */
const STEPS = [
  {
    id: 'intro', title: (t) => IMMUNE_CELLS[t.cell].name.toUpperCase(), goal: 1,
    text: (t) => [t.guide.intro],
    keys: [], touch: '', focus: [null, null]
  },
  {
    id: 'move', general: true, title: 'BERGERAK', goal: 3,
    text: () => ['Gerakkan karaktermu ke lingkaran kuning.', 'Geser joystick ke arah lingkaran kuning.'],
    keys: [['KeyW', 'W'], ['KeyA', 'A'], ['KeyS', 'S'], ['KeyD', 'D']], touch: 'JOYSTICK',
    focus: [null, 'joystick-base'],
    setup: (t) => t.placeTarget(),
    demo: (t, time, input) => {
      const leg = [[1, 0, 'KeyD'], [0, -1, 'KeyW'], [-1, 0, 'KeyA'], [0, 1, 'KeyS']][Math.floor(time / 0.6)];
      if (!leg) return false;
      input.move = { dx: leg[0], dy: leg[1] };
      input.key = leg[2];
      return true;
    }
  },
  {
    id: 'attack', title: 'MENYERANG', goal: 2,
    text: (t) => t.guide.attack,
    keys: [['Mouse', 'KLIK KIRI']], touch: 'TEMBAK',
    focus: [null, 'btn-touch-fire'],
    setup: (t) => { t.dummy(1); if (t.guide.lined) t.dummy(1, t.reach + 60); else t.dummy(-1); },
    demo: (t, time, input) => {
      const e = t.game.pathogens.find((p) => !p.dead);
      if (t.kills > 0) {
        // beri waktu sebentar untuk melihat kumannya kalah
        t.demoEnd = t.demoEnd || time + 0.8;
        return time < t.demoEnd;
      }
      if (!e || time > 6) return false;
      t.aimAt(e, time, input);
      const p = t.game.player;
      const near = Math.hypot(e.x - p.x, e.y - p.y) < 85;
      if (t.isMelee && !near) input.move = { dx: Math.sign(e.x - p.x), dy: 0 };
      else if (time > 1) { input.fire = true; input.key = 'Mouse'; }
      return true;
    }
  },
  {
    id: 'pickup', general: true, title: 'AMBIL VITAMIN', goal: 3,
    text: () => ['Sentuh benda yang jatuh dari kuman. Ada yang mengisi HP, ATP (energi skill), atau pengalaman.'],
    keys: [], touch: 'JOYSTICK', focus: [null, null],
    setup: (t) => t.placePickups()
  },
  {
    id: 'space', title: 'SKILL KHUSUS', goal: 1, skill: 'tactical',
    text: (t) => [`Tekan SPASI. ${t.guide.space} Skill memakai ATP, bar kuning di kiri atas.`, `Tekan SKILL. ${t.guide.space} Memakai ATP (bar kuning).`],
    keys: [['Space', 'SPASI']], touch: 'SKILL', focus: ['slot-tactical', 'btn-touch-dash']
  },
  {
    id: 'q', title: 'JURUS PAMUNGKAS', goal: 1, skill: 'ultimate',
    text: (t) => [`Tekan Q. ${t.guide.q}`, `Tekan JURUS. ${t.guide.q}`],
    keys: [['KeyQ', 'Q']], touch: 'JURUS', focus: ['slot-ultimate', 'btn-touch-ult']
  },
  {
    id: 'combo', title: (t) => `${t.isTouch ? '' : 'KOMBO: '}${t.guide.combo.name}`, goal: 2,
    text: (t) => t.guide.combo.text,
    keys: (t) => [['Space', 'SPASI'], t.guide.combo.then === 'q' ? ['KeyQ', 'Q'] : ['Mouse', 'KLIK KIRI']],
    touch: (t) => `SKILL > ${t.guide.combo.then === 'q' ? 'JURUS' : 'TEMBAK'}`,
    // panah pindah ke tombol kedua setelah skill dipakai
    focus: (t) => {
      const first = t.phase === 'demo' ? t.time < 1.5 : t.count === 0;
      if (first) return ['slot-tactical', 'btn-touch-dash'];
      return t.guide.combo.then === 'q' ? ['slot-ultimate', 'btn-touch-ult'] : [null, 'btn-touch-fire'];
    },
    setup: (t) => {
      const { lined } = t.guide.combo;
      // HP: jangan sampai kuman berada di luar layar atau di bawah tombol
      const near = t.isTouch ? Math.min(t.guide.combo.near, Math.max(90, window.innerWidth / 2 - 150)) : t.guide.combo.near;
      t.dummy(1, near);
      if (lined) t.dummy(1, near + 50); else t.dummy(-1, near);
    },
    demo: (t, time, input) => {
      const e = t.game.pathogens.find((p) => !p.dead);
      if (e) t.aimAt(e, time, input);
      const { then } = t.guide.combo;
      if (time > 0.9 && t.pressed < 1) { t.pressed = 1; input.press = 'space'; }
      if (time > 0.9 && time < 1.5) input.key = 'Space';
      if (time > 2) {
        if (then === 'kill' && e) { input.fire = true; input.key = 'Mouse'; }
        if (then === 'q' && t.pressed < 2) { t.pressed = 2; input.press = 'q'; }
        if (then === 'q' && time < 2.6) input.key = 'KeyQ';
      }
      return then === 'q' ? time < 3.6 : time < 6 && (!!e || time < 3);
    }
  },
  {
    id: 'e', title: 'SKILL PENDUKUNG', goal: 1, skill: 'support',
    text: (t) => [`Tekan E. ${t.guide.e}`, `Tekan BANTU. ${t.guide.e}`],
    keys: [['KeyE', 'E']], touch: 'BANTU', focus: ['slot-support', 'btn-touch-support']
  },
  {
    id: 'upgrade', general: true, title: 'PILIH UPGRADE', goal: 1,
    text: () => ['Kamu naik level! Tekan B, lalu pilih satu kekuatan baru.', 'Kamu naik level! Sentuh tombol hijau, lalu pilih satu kekuatan baru.'],
    keys: [['KeyB', 'B']], touch: 'UPGRADE', focus: ['hud-mutation-badge', 'hud-mutation-badge'],
    setup: (t) => { t.game.pendingUpgrades = 1; t.game.updateMutationBadge(); }
  },
  {
    id: 'r', title: (t) => CELL_SKILLS[t.cell].super.name.toUpperCase(), goal: 1, skill: 'super', noDemo: true,
    text: (t) => {
      const { name, description } = CELL_SKILLS[t.cell].super;
      return [`Ultimate! Tekan R untuk berubah. ${description} Di level sungguhan, tunggu ${SUPER_COOLDOWN} detik dulu.`,
        `Sentuh tombol mahkota untuk jadi ${name}! Di level, tunggu ${SUPER_COOLDOWN} detik dulu.`];
    },
    keys: [['KeyR', 'R']], touch: 'MAHKOTA', focus: ['slot-super', 'btn-touch-super']
  },
  {
    id: 'final', title: 'UJIAN AKHIR', goal: 6,
    text: (t) => [t.guide.final],
    keys: [], touch: 'SEMUA TOMBOL', focus: [null, null],
    setup: (t) => { for (let i = 0; i < 6; i++) t.game.spawnSingleEnemy(t.guide.enemy, 1, (i / 6) * Math.PI * 2, 380); }
  }
];

export class Tutorial {
  constructor(game) {
    this.game = game;
    this.active = false;
    this.next = null;   // yang dijalankan setelah latihan: { label, run }
    $('btn-tutorial-next').onclick = () => {
      sound.playClick();
      this.begin(this.index + 1);
    };
    $('btn-tutorial-skip').onclick = () => this.leave();
    $('btn-tutorial-play').onclick = () => {
      this.closeDone();
      this.next.run();
    };
    $('btn-tutorial-again').onclick = () => { sound.playClick(); this.closeDone(); this.openPicker(); };
    $('btn-pick-close').onclick = () => { sound.playClick(); this.closePicker(); };
    $('tut-pick-list').onclick = (e) => {
      const card = e.target.closest('[data-cell]');
      if (!card) return;
      this.closePicker();
      game.selectedCellKey = card.dataset.cell;
      this.start();
    };
    $('btn-tutorial-map').onclick = () => { sound.playClick(); this.closeDone(); };
    // tombol keyboard di jendela selesai jangan ikut menggerakkan peta level di belakangnya
    $('tutorial-done').addEventListener('keydown', (e) => e.stopPropagation());
    $('tutorial-pick').addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') this.closePicker();
    });
  }

  /** Sel yang latihannya sudah selesai / dilewati */
  get done() {
    try { return JSON.parse(localStorage.getItem(DONE_KEY)) || {}; } catch { return {}; }
  }
  get step() { return this.steps[this.index]; }
  get cell() { return this.game.player.cellKey; }
  get guide() { return CELL_GUIDE[this.cell]; }
  get isTouch() { return document.body.classList.contains('mobile-controls-active'); }
  get isMelee() { return this.game.player.def.basicAttack.type === 'melee_swallow'; }

  organDef() {
    return { ...ORGAN_STAGES.skin, waves: [{ title: 'Latihan', enemies: [] }] };
  }

  // ---------- mulai & selesai ----------

  /** Jalankan permainan. Kalau sel ini belum pernah dilatih, latihannya dulu. */
  before(label, run) {
    if (this.done[this.game.selectedCellKey]) run();
    else this.start({ label, run });
  }

  openPicker() {
    const done = this.done;
    $('tut-pick-list').innerHTML = Object.keys(CELL_GUIDE).map((id) => {
      const c = IMMUNE_CELLS[id];
      return `<button type="button" class="tut-pick" data-cell="${id}">
        <img src="assets/characters/${id}/${done[id] ? 'happy' : 'normal'}.png" alt="">
        <b>${c.name.replace(/ Sitotoksik.*/, '')}</b><span>${c.badge}</span>
        <i class="${done[id] ? 'ok' : ''}">${done[id] ? 'SELESAI' : 'BELUM'}</i></button>`;
    }).join('');
    $('tutorial-pick').classList.remove('hidden');
    $('tut-pick-list').querySelector('button').focus();
  }

  closePicker() { $('tutorial-pick').classList.add('hidden'); }

  start(next = null) {
    const g = this.game;
    const levelId = g.arcade.selectedId || g.arcade.highestUnlocked();
    this.levelId = levelId;
    this.next = next || { label: `MAIN LEVEL ${levelId}`, run: () => g.arcade.start(levelId) };
    this.skipTo = next;
    const trained = Object.keys(this.done).some((id) => id !== g.selectedCellKey);
    this.steps = STEPS.filter((s) => !(s.general && trained));
    sound.init();
    this.active = true;
    g.arcade.leaveLevel();
    g.startMission();
    g.finishCinematic();
    g.uiEntranceCinematic?.classList.add('hidden');
    g.swarmEventTimer = Infinity;
    g.totalMissionPathogens = Infinity;   // jangan memicu pengumuman "hampir menang"
    g.player.expNext = Infinity;          // naik level hanya di langkah upgrade
    g.allies = [];
    g.onboarding.completed = true;
    g.hudOnboardingCard?.classList.add('hidden');
    document.body.classList.add('tutorial-on');
    $('tutorial-coach').classList.remove('hidden');
    $('tut-face').src = `assets/characters/${g.player.cellKey}/happy.png`;
    $('tut-dots').innerHTML = this.steps.map(() => '<i></i>').join('');
    this.begin(0);
  }

  stop() {
    const g = this.game;
    this.active = false;
    localStorage.setItem(DONE_KEY, JSON.stringify({ ...this.done, [this.cell]: true }));
    document.body.classList.remove('tutorial-on');
    $('tutorial-coach').classList.add('hidden');
    $('tut-arrow').classList.add('hidden');
    g.touch?.resetJoystick();
    g.input.mouse.isDown = false;
    g.pendingUpgrades = 0;
    g.uiUpgrade.classList.add('hidden');
    g.state = 'MENU';
    g.updateMutationBadge();
    g.uiHUD.classList.add('hidden');
    g.setHudHidden(localStorage.getItem('viral_slayer_hud_hidden') === 'true', false);
    g.arcade.open(this.levelId);
  }

  /** Tombol Lewati: langsung ke permainan yang tadi dipilih */
  leave() {
    if (!this.active) return;
    sound.playClick();
    this.stop();
    if (this.skipTo) this.skipTo.run();
  }

  complete() {
    this.stop();
    sound.playVictoryFanfare();
    $('tut-done-face').src = `assets/characters/${this.game.player.cellKey}/happy.png`;
    const total = Object.keys(CELL_GUIDE).length;
    const count = Object.keys(CELL_GUIDE).filter((id) => this.done[id]).length;
    $('tut-done-text').textContent = `Latihan ${IMMUNE_CELLS[this.cell].name} selesai. Kamu sudah menguasai ${count} dari ${total} sel imun.`;
    $('btn-tutorial-play-label').textContent = this.next.label;
    $('tutorial-done').classList.remove('hidden');
    $('btn-tutorial-play').focus();
  }

  closeDone() { $('tutorial-done').classList.add('hidden'); }

  // ---------- langkah ----------

  begin(index) {
    this.index = index;
    this.prepare();
    this.count = 0;
    this.killsBeforeCombo = 0;
    const hasDemo = !!(this.step.demo || (this.step.skill && !this.step.noDemo));
    this.setPhase(hasDemo ? 'demo' : 'try');
    [...$('tut-dots').children].forEach((d, i) => { d.className = i < index ? 'done' : (i === index ? 'now' : ''); });
  }

  /** Bersihkan arena dan isi ulang tenaga, lalu siapkan langkah */
  prepare() {
    const g = this.game;
    const p = g.player;
    g.pathogens = [];
    g.projectiles = [];
    g.pickups = [];
    g.particles.traps.length = 0;
    this.target = null;
    p.atp = p.stats.atpMax;
    p.hp = p.stats.maxHp * (this.step.id === 'e' || this.step.id === 'pickup' ? 0.5 : 1);
    p.shield = 0;
    p.hasteTimer = 0;
    p.dashTimer = 0;
    Object.assign(p.cooldowns, { basic: 0, tactical: 0, ultimate: 0, support: 0 });
    if (this.step.id === 'r') p.cooldowns.super = 0;
    Object.assign(g.input, { spacePressed: false, qPressed: false, ePressed: false, rPressed: false });
    this.killsAtStart = g.totalPathogensKilled;
    if (this.step.setup) this.step.setup(this);
    if (this.step.skill && this.step.skill !== 'super') {
      this.dummy(1, 125);
      this.dummy(-1, 125);
      if (this.step.id === 'q') g.pathogens.forEach((e) => e.applyOpsonization(999));
    }
  }

  setPhase(phase) {
    this.phase = phase;
    this.fitTouch();
    this.time = 0;
    this.demoEnd = 0;
    this.pressed = 0;
    this.demoInput = { move: { dx: 0, dy: 0 }, fire: false, press: null, key: null, aim: null };
    this.renderCoach();
  }

  get kills() { return this.game.totalPathogensKilled - this.killsAtStart; }

  /** Jarak benda latihan dari pemain, supaya selalu terlihat di layar kecil */
  get reach() { return Math.min(240, window.innerWidth * 0.2); }

  dummy(side, dist = this.reach) {
    const g = this.game;
    g.spawnSingleEnemy('staph_aureus', 1, side > 0 ? 0 : Math.PI, dist);
    const e = g.pathogens[g.pathogens.length - 1];
    e.speed = 0;
    e.baseSpeed = 0;
    e.damage = 0;
  }

  placeTarget() {
    const p = this.game.player;
    const side = p.x > this.game.worldWidth / 2 ? -1 : 1;
    this.target = { x: p.x + side * this.reach, y: p.y + (this.count === 1 ? 50 : -20) };
  }

  placePickups() {
    const { player: p, pickups } = this.game;
    const w = window.innerWidth;
    const h = window.innerHeight;
    let spots = [[-190, 0], [190, 0], [285, 40]];
    if (this.isTouch) {
      // HP: tetap di layar, tidak di bawah tombol
      const d = Math.min(190, w / 2 - 119);
      spots = h > w ? [[-60, 150], [60, 150], [0, -160]] : [[-d, 0], [d, 0], [-d - 50, -10]];
    }
    ['vitamin_c', 'atp_orb', 'cytokine_drop'].forEach((type, i) => {
      // lebih jauh dari jangkauan magnet (140), supaya pemain harus bergerak
      const item = new Pickup(p.x + spots[i][0], p.y + spots[i][1], type);
      item.lifetime = Infinity;
      pickups.push(item);
    });
  }

  aimAt(enemy, time, input) {
    const p = this.game.player;
    const k = Math.min(1, time / 0.8);
    input.aim = { x: p.x + (enemy.x - p.x) * k, y: p.y + (enemy.y - p.y) * k };
  }

  demoSkill(time, input) {
    const e = this.game.pathogens[0];
    if (e) this.aimAt(e, time, input);
    if (time > 0.9 && !this.pressed) {
      this.pressed = 1;
      input.press = this.step.id;
    }
    if (time > 0.9 && time < 1.5) input.key = this.step.keys[0][0];
    return time < 2.8;
  }

  // ---------- kendali ----------

  /** Input yang dipakai karakter: contoh otomatis, atau pemain dengan tombol yang belum diajarkan dikunci */
  input(real) {
    if (this.phase === 'demo') {
      const d = this.demoInput;
      const p = this.game.player;
      const aim = d.aim || { x: p.x + 100, y: p.y };
      const take = (id) => () => {
        if (d.press !== id) return false;
        d.press = null;
        return true;
      };
      return {
        mouse: { worldX: aim.x, worldY: aim.y, isDown: d.fire },
        getMovementVector: () => d.move,
        updateWorldMouse() {},
        consumeSpace: take('space'), consumeQ: take('q'), consumeE: take('e'), consumeR: take('r')
      };
    }
    // langkah umum yang dilewati (-1) dianggap sudah bisa
    const learned = (id) => this.steps.findIndex((s) => s.id === id) <= this.index;
    return {
      get mouse() { return { worldX: real.mouse.worldX, worldY: real.mouse.worldY, isDown: real.mouse.isDown && learned('attack') }; },
      getMovementVector: () => real.getMovementVector(),
      updateWorldMouse: (cam) => real.updateWorldMouse(cam),
      consumeSpace: () => real.consumeSpace() && learned('space'),
      consumeQ: () => real.consumeQ() && learned('q'),
      consumeE: () => real.consumeE() && learned('e'),
      consumeR: () => real.consumeR() && learned('r')
    };
  }

  /** Pemain sudah menekan tombol yang benar saat contoh: langsung gilirannya */
  wantsToTry() {
    const inp = this.game.input;
    if (this.time < 0.4) return false;
    switch (this.step.id) {
      case 'move': { const m = inp.getMovementVector(); return Math.abs(m.dx) + Math.abs(m.dy) > 0.05; }
      case 'attack': return inp.mouse.isDown;
      case 'combo':
      case 'space': return inp.spacePressed;
      default: return inp[`${this.step.id}Pressed`];
    }
  }

  // ---------- tiap frame ----------

  tick(dt) {
    const g = this.game;
    const p = g.player;
    const s = this.step;
    this.time += dt;
    p.hp = Math.max(p.hp, p.stats.maxHp * 0.4);
    g.organIntegrity = 100;
    // ultimate terkunci sampai langkahnya, supaya "ULTIMATE SIAP" tidak muncul duluan
    if (this.index < this.steps.findIndex((x) => x.id === 'r')) p.cooldowns.super = SUPER_COOLDOWN;

    if (this.phase === 'demo') {
      const d = this.demoInput;
      Object.assign(d, { move: { dx: 0, dy: 0 }, fire: false, key: null });
      const running = s.demo ? s.demo(this, this.time, d) : this.demoSkill(this.time, d);
      if (!running || this.wantsToTry()) {
        this.resetKnob();
        this.prepare();
        this.setPhase('try');
        sound.playClick();
      } else if (this.isTouch && s.id === 'move' && g.touch.joystickKnob) {
        g.touch.joystickKnob.style.transform = `translate(${d.move.dx * 34}px, ${d.move.dy * 34}px)`;
      }
    } else if (this.phase === 'try') {
      const before = this.count;
      this.count = Math.min(s.goal, this.progress());
      if (this.count !== before) this.renderCoach();
      if (this.count >= s.goal) {
        sound.playLevelUp();
        g.spawnFloatingText(p.x, p.y - 60, PRAISE[this.index % PRAISE.length], '#2ff3a0', 26, true);
        this.setPhase('ok');
      }
    } else if (this.time > PRAISE_TIME) {
      if (this.index + 1 < this.steps.length) this.begin(this.index + 1);
      else this.complete();
      return;
    }
    this.fitTouch();
    this.syncKeys();
    this.placeArrow();
  }

  progress() {
    const g = this.game;
    const p = g.player;
    switch (this.step.id) {
      case 'move':
        if (this.target && Math.hypot(p.x - this.target.x, p.y - this.target.y) < p.radius + 28) {
          this.count++;
          sound.playPickup('atp');
          if (this.count < this.step.goal) this.placeTarget();
          else this.target = null;
          this.renderCoach();
        }
        return this.count;
      case 'intro': return 0; // tombol LANJUT
      case 'combo': return this.comboProgress();
      case 'pickup': return this.step.goal - g.pickups.length;
      case 'upgrade': return g.pendingUpgrades > 0 ? 0 : 1;
      case 'r': return p.isSuper ? 1 : 0;
      case 'attack':
      case 'final': return this.kills;
      default: return p.cooldowns[this.step.skill] > 0 ? 1 : 0;
    }
  }

  /** Kombo harus berurutan: skill Spasi dulu, baru serangan kedua */
  comboProgress() {
    const p = this.game.player;
    p.atp = p.stats.atpMax;
    if (this.count === 0) {
      if (p.cooldowns.tactical > 0) {
        this.killsBeforeCombo = this.kills;
        p.cooldowns.ultimate = 0;
        return 1;
      }
      // salah urutan: jurus siap lagi, dan kuman diganti kalau ada yang sudah kalah
      p.cooldowns.ultimate = 0;
      if (this.kills > 0) this.prepare();
      return 0;
    }
    const second = this.guide.combo.then === 'q' ? p.cooldowns.ultimate > 0 : this.kills > this.killsBeforeCombo;
    return second ? 2 : 1;
  }

  resetKnob() {
    const knob = this.game.touch?.joystickKnob;
    if (knob) knob.style.transform = 'translate(0px, 0px)';
  }

  // ---------- tampilan ----------

  renderCoach() {
    const s = this.step;
    const get = (v) => (typeof v === 'function' ? v(this) : v);
    const [pc, hp] = s.text(this);
    const isIntro = s.id === 'intro';
    $('tutorial-coach').dataset.phase = this.phase;
    $('tut-step').textContent = `LANGKAH ${this.index + 1}/${this.steps.length}`;
    $('tut-title').textContent = get(s.title);
    $('tut-text').textContent = this.isTouch ? (hp || pc) : pc;
    $('tut-keys').innerHTML = this.isTouch
      ? (s.touch ? `<kbd data-key="touch">${get(s.touch)}</kbd>` : '')
      : get(s.keys).map(([code, label]) => `<kbd data-key="${code}">${label}</kbd>`).join('');
    const counter = s.goal > 1 ? ` ${this.count}/${s.goal}` : '';
    $('tut-status').textContent = { demo: 'LIHAT CONTOHNYA', try: `GILIRANMU!${counter}`, ok: PRAISE[this.index % PRAISE.length] }[this.phase];
    $('tut-status').classList.toggle('hidden', isIntro);
    $('btn-tutorial-next').classList.toggle('hidden', !isIntro);
    if (isIntro) $('btn-tutorial-next').focus();
  }

  /** Tombol di kartu menyala saat ditekan (oleh contoh atau pemain) */
  syncKeys() {
    const { input } = this.game;
    $('tut-keys').querySelectorAll('kbd').forEach((el) => {
      const code = el.dataset.key;
      const on = this.phase === 'demo'
        ? (code === 'touch' ? !!this.demoInput.key : this.demoInput.key === code)
        : (code === 'Mouse' ? input.mouse.isDown : !!input.keys[code]);
      el.classList.toggle('on', on);
    });
  }

  /** HP: kartu ditaruh di samping panel HP (miring) atau di bawahnya (tegak) */
  fitTouch() {
    const coach = $('tutorial-coach');
    coach.classList.toggle('touch', this.isTouch);
    if (!this.isTouch) return;
    document.body.classList.remove('minimal-ui'); // bar ATP dibutuhkan selama latihan
    const r = this.game.uiHUD.querySelector('.vitals-panel').getBoundingClientRect();
    const upright = window.innerHeight > window.innerWidth;
    coach.style.setProperty('--tut-left', `${upright ? 10 : Math.round(r.right) + 10}px`);
    coach.style.setProperty('--tut-top', `${upright ? Math.round(r.bottom) + 12 : 8}px`);
  }

  /** Panah DOM yang menunjuk tombol skill di layar */
  placeArrow() {
    const arrow = $('tut-arrow');
    const { focus } = this.step;
    const id = (typeof focus === 'function' ? focus(this) : focus)[this.isTouch ? 1 : 0];
    const el = id && this.phase !== 'ok' && this.game.state === 'PLAYING' ? $(id) : null;
    arrow.classList.toggle('hidden', !el);
    if (!el) return;
    const r = el.getBoundingClientRect();
    arrow.style.left = `${r.left + r.width / 2}px`;
    arrow.style.top = `${r.top}px`;
    arrow.classList.toggle('press', this.phase === 'demo' && !!this.demoInput.key);
  }

  /** Penunjuk di arena: lingkaran tujuan, panah di atas kuman/vitamin, dan kursor contoh */
  render(ctx, camera) {
    const cam = camera.getRenderOffset();
    const bob = Math.round(Math.sin(performance.now() / 160) * 5);
    ctx.save();

    if (this.target && this.phase !== 'ok') {
      const x = this.target.x - cam.x;
      const y = this.target.y - cam.y;
      ctx.fillStyle = 'rgba(255, 210, 63, 0.3)';
      ctx.beginPath();
      ctx.arc(x, y, 34 + bob, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 9;
      ctx.strokeStyle = '#1b1f3b';
      ctx.stroke();
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#ffd23f';
      ctx.stroke();
      this.pixelArrow(ctx, x, y - 52 + bob);
    }
    if (this.step.id === 'attack' && this.phase === 'try') {
      this.game.pathogens.forEach((e) => { if (!e.dead) this.pixelArrow(ctx, e.x - cam.x, e.y - cam.y - e.radius - 40 + bob); });
    }
    if (this.step.id === 'pickup') {
      this.game.pickups.forEach((i) => this.pixelArrow(ctx, i.x - cam.x, i.y - cam.y - 36 + bob));
    }
    const { aim, key } = this.demoInput;
    if (this.phase === 'demo' && aim && !this.isTouch) this.pixelCursor(ctx, aim.x - cam.x, aim.y - cam.y, key === 'Mouse');
    ctx.restore();
  }

  drawPixels(ctx, rows, x, y, u, color) {
    const paint = (c, dx, dy) => {
      ctx.fillStyle = c;
      rows.forEach((r, j) => [...r].forEach((v, i) => { if (v === 'x') ctx.fillRect(Math.round(x + i * u + dx), Math.round(y + j * u + dy), u, u); }));
    };
    [[-3, 0], [3, 0], [0, -3], [0, 3]].forEach(([dx, dy]) => paint('#1b1f3b', dx, dy));
    paint(color, 0, 0);
  }

  pixelArrow(ctx, x, tipY) {
    this.drawPixels(ctx, ['..xxx..', '..xxx..', '..xxx..', '..xxx..', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'], x - 14, tipY - 32, 4, '#ffd23f');
  }

  pixelCursor(ctx, x, y, down) {
    if (down) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y, 20, 0, Math.PI * 2);
      ctx.stroke();
    }
    this.drawPixels(ctx, ['x......', 'xx.....', 'xxx....', 'xxxx...', 'xxxxx..', 'xxxxxx.', 'xxx....', 'x.xx...', '...x...'], x, y, down ? 3 : 4, '#ffffff');
  }
}
