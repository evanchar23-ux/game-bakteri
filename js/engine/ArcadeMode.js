/**
 * ArcadeMode.js
 * Mode Arcade: peta level, nyawa, skor, bintang, dan rekor (disimpan di localStorage).
 *
 * Game utama (game.js) tetap mengurus pertempuran. Modul ini hanya:
 *  - mengganti organDef.waves dengan gelombang milik level yang dipilih
 *  - menghitung skor (juga dipakai Main Bebas) dan memberi kesempatan hidup lagi
 *  - menampilkan peta level & hasil akhir level
 */

import { LEVELS, WORLDS, MAX_STARS } from '../data/levels.js';
import { ORGAN_STAGES, ORGAN_SHORT_NAMES } from '../data/organs.js';
import { PATHOGENS } from '../data/pathogens.js';
import { IMMUNE_CELLS } from '../data/cells.js';
import { scaledEnemyCount } from '../data/difficulty.js';
import { LESSONS, LESSON_ICONS, LESSON_PALETTE, LESSON_STAGES } from '../data/lessons.js';
import { mountPixelPathogen } from './menuPixelPathogens.js';
import { sound } from '../audio/sound.js';

const STORAGE_KEY = 'viral_slayer_arcade';
const START_LIVES = 3;
const RESPAWN_SAFE_TIME = 3;   // detik kebal setelah hidup lagi
const SAFE_DISTANCE = 340;     // kuman didorong menjauh sampai jarak ini saat hidup lagi

const STAR_CLEAR = 1;
const STAR_NO_DEATH = 2;
const STAR_FAST = 4;
const STARS = [
  { bit: STAR_CLEAR, label: () => 'Selesaikan level' },
  { bit: STAR_NO_DEATH, label: () => 'Tanpa kehilangan nyawa' },
  { bit: STAR_FAST, label: (par) => `Selesai di bawah ${formatTime(par)}` }
];

const SCORE_BY_DIFFICULTY = { easy: 0.75, medium: 1, hard: 1.5 };

const $ = (id) => document.getElementById(id);
const pad = (n) => String(Math.max(0, Math.round(n))).padStart(6, '0');
const countStars = (mask) => STARS.filter((s) => mask & s.bit).length;
const starIcons = (mask) => STARS.map((s) => `<i class="ar-star${mask & s.bit ? ' on' : ''}"></i>`).join('');

function formatTime(sec) {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Gambar satu pelaku di pelajaran: sprite sel imun, patogen, atau ikon pixel */
function actorHTML(a) {
  let art;
  if (a.hero) art = `<img src="assets/characters/${a.hero}/${a.frame}.png" alt="">`;
  else if (a.germ) art = `<canvas data-pathogen="${a.germ}" data-grid="40"></canvas>`;
  else {
    const rects = LESSON_ICONS[a.icon].flatMap((row, y) => [...row].map((c, x) => (
      c === '.' ? '' : `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${LESSON_PALETTE[c]}"/>`)));
    art = `<svg viewBox="0 0 12 12" aria-hidden="true">${rects.join('')}</svg>`;
  }
  return `<figure>${art}<figcaption>${a.label}</figcaption></figure>`;
}

export class ArcadeMode {
  constructor(game) {
    this.game = game;
    this.screen = $('level-select');
    this.lessonBox = $('lesson-modal');
    this.level = null;        // level yang sedang dimainkan (null = Main Bebas)
    this.selectedId = 1;
    this.score = 0;
    this.lives = START_LIVES;
    this.playTime = 0;
    this.save = this.loadSave();
    this.selectedId = this.highestUnlocked();
    this.bind();
    this.refreshMenuScore();
  }

  // --- PENYIMPANAN ---

  loadSave() {
    const fresh = { stars: {}, scores: {}, hiScore: 0 };
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (raw && typeof raw === 'object') {
        return {
          stars: raw.stars && typeof raw.stars === 'object' ? raw.stars : {},
          scores: raw.scores && typeof raw.scores === 'object' ? raw.scores : {},
          hiScore: Number(raw.hiScore) || 0
        };
      }
    } catch (err) { /* data rusak / localStorage tidak tersedia: mulai dari awal */ }
    return fresh;
  }

  writeSave() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.save)); } catch (err) { /* abaikan */ }
  }

  isCleared(id) { return !!((this.save.stars[id] || 0) & STAR_CLEAR); }
  isUnlocked(id) { return id === 1 || this.isCleared(id - 1); }
  highestUnlocked() {
    let id = 1;
    while (id < LEVELS.length && this.isCleared(id)) id++;
    return id;
  }
  totalStars() { return LEVELS.reduce((sum, l) => sum + countStars(this.save.stars[l.id] || 0), 0); }

  // --- PETA LEVEL ---

  bind() {
    if (!this.screen) return;
    const click = () => sound.playClick();
    $('ar-map').addEventListener('click', (ev) => {
      const node = ev.target.closest('[data-level]');
      if (!node) return;
      click();
      this.select(Number(node.dataset.level));
    });
    $('ar-heroes').addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-hero]');
      if (!btn) return;
      click();
      this.game.selectedCellKey = btn.dataset.hero;
      this.renderHeroes();
    });
    // sel yang belum pernah dilatih: latihan dulu, baru masuk level
    const play = () => {
      const id = this.selectedId;
      if (this.isUnlocked(id)) this.game.tutorial.before(`MAIN LEVEL ${id}`, () => this.start(id));
    };
    $('btn-level-start').onclick = play;
    $('btn-level-back').onclick = () => { click(); this.game.showScreen(this.game.uiMenu); };
    $('btn-level-free').onclick = () => {
      click();
      this.game.showScreen(this.game.uiCharSelect);
      this.game.renderCharacterSelectionCards();
    };
    $('btn-victory-next').onclick = () => {
      sound.playRewardClaim();
      this.start(this.level.id + 1);
    };
    // target waktu bergantung pada tingkat kesulitan
    this.screen.querySelectorAll('[data-difficulty]').forEach((btn) => {
      btn.addEventListener('click', () => this.renderDetail());
    });

    $('ar-detail').addEventListener('click', (ev) => {
      if (!ev.target.closest('.ar-read')) return;
      click();
      this.openLesson(this.selectedId);
    });
    $('btn-lesson-next').onclick = () => { click(); this.stepLesson(1); };
    $('btn-lesson-prev').onclick = () => { click(); this.stepLesson(-1); };
    $('btn-lesson-skip').onclick = () => { click(); this.closeLesson(); };

    window.addEventListener('keydown', (ev) => {
      if (!this.lessonBox.classList.contains('hidden')) {
        if (ev.key === 'ArrowRight' || (ev.key === 'Enter' && ev.target.tagName !== 'BUTTON')) this.stepLesson(1);
        else if (ev.key === 'ArrowLeft') this.stepLesson(-1);
        else if (ev.key === 'Escape') this.closeLesson();
        return;
      }
      if (this.screen.classList.contains('hidden')) return;
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 }[ev.key];
      if (step) {
        ev.preventDefault();
        const next = this.selectedId + step;
        if (next >= 1 && next <= LEVELS.length) { click(); this.select(next); }
      } else if (ev.key === 'Escape') {
        $('btn-level-back').click();
      } else if (ev.key === 'Enter' && ev.target.tagName !== 'BUTTON') {
        ev.preventDefault();
        play();
      }
    });
  }

  open(levelId = this.highestUnlocked()) {
    this.selectedId = levelId;
    this.render();
    this.game.showScreen(this.screen);
  }

  render() {
    $('ar-total-stars').textContent = `${this.totalStars()}/${MAX_STARS}`;
    $('ar-hi-score').textContent = pad(this.save.hiScore);
    $('ar-map').innerHTML = WORLDS.map((w) => `
      <section class="ar-world" style="--world:${w.color}">
        <h3>DUNIA ${w.id} <span>${w.name}</span></h3>
        <div class="ar-nodes">${LEVELS.filter((l) => l.world === w.id).map((l) => this.nodeHTML(l)).join('')}</div>
      </section>`).join('');
    this.renderHeroes();
    this.select(this.selectedId);
  }

  nodeHTML(l) {
    const open = this.isUnlocked(l.id);
    const boss = l.waves.some((w) => w.boss);
    const mask = this.save.stars[l.id] || 0;
    const status = open ? `${countStars(mask)} dari 3 bintang` : 'terkunci';
    return `<button type="button" class="ar-node${open ? '' : ' locked'}${boss ? ' boss' : ''}${this.isCleared(l.id) ? ' cleared' : ''}"
        data-level="${l.id}" aria-label="Level ${l.id}, ${l.title}, ${status}">
        ${boss ? '<em>BOS</em>' : ''}
        <b>${open ? l.id : '<i class="ar-lock"></i>'}</b>
        <small>${ORGAN_SHORT_NAMES[l.organ]}</small>
        <span class="ar-stars">${starIcons(mask)}</span>
      </button>`;
  }

  select(id) {
    this.selectedId = id;
    this.screen.querySelectorAll('[data-level]').forEach((n) => {
      const on = Number(n.dataset.level) === id;
      n.classList.toggle('active', on);
      n.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    this.renderDetail();
  }

  renderDetail() {
    const l = LEVELS[this.selectedId - 1];
    const open = this.isUnlocked(l.id);
    const par = this.parTime(l);
    const mask = this.save.stars[l.id] || 0;
    const types = [...new Set(l.waves.flatMap((w) => w.enemies.map((en) => en.type)))];
    const bosses = l.waves.filter((w) => w.boss).map((w) => PATHOGENS[w.boss].name);

    $('ar-detail').innerHTML = `
      <div class="ar-detail-head"><span>LEVEL ${l.id}</span><h3>${l.title}</h3></div>
      <p>${l.desc}</p>
      <div class="ar-facts">
        <span>${ORGAN_SHORT_NAMES[l.organ]}</span>
        <span>${l.waves.length} gelombang</span>
        <span>Rekor ${pad(this.save.scores[l.id] || 0)}</span>
      </div>
      <div class="ar-enemies">${types.map((t) => `<canvas data-pathogen="${t}" data-grid="30" title="${PATHOGENS[t].name}"></canvas>`).join('')}</div>
      ${bosses.length ? `<div class="ar-boss-line">BOS: ${bosses.join(' + ')}</div>` : ''}
      <ul class="ar-goals">${STARS.map((s) => `<li class="${mask & s.bit ? 'done' : ''}"><i class="ar-star${mask & s.bit ? ' on' : ''}"></i>${s.label(par)}</li>`).join('')}</ul>
      ${this.isCleared(l.id) ? `<button type="button" class="ar-read">Baca lagi: ${LESSONS[l.id].title}</button>` : `<div class="ar-lesson-hint">Menang membuka pelajaran: ${LESSONS[l.id].title}</div>`}`;
    $('ar-detail').querySelectorAll('canvas').forEach((c) => mountPixelPathogen(c));

    const btn = $('btn-level-start');
    btn.disabled = !open;
    btn.querySelector('span').textContent = open ? 'START' : `SELESAIKAN LEVEL ${l.id - 1} DULU`;
  }

  renderHeroes() {
    $('ar-heroes').innerHTML = Object.values(IMMUNE_CELLS).map((c) => {
      const on = c.id === this.game.selectedCellKey;
      return `<button type="button" class="ar-hero${on ? ' active' : ''}" data-hero="${c.id}" aria-pressed="${on}" title="${c.name}: ${c.badge}">
        <img src="assets/characters/${c.id}/normal.png" alt=""><span>${c.name.split(' ').slice(0, 2).join(' ')}</span></button>`;
    }).join('');
  }

  // --- LAB IMUN (PELAJARAN SETELAH MENANG) ---

  openLesson(levelId, onClose = null) {
    this.lesson = { id: levelId, step: 0, onClose };
    this.lessonBox.classList.remove('hidden');
    this.renderLesson();
  }

  stepLesson(delta) {
    const next = this.lesson.step + delta;
    if (next < 0) return;
    if (next >= LESSONS[this.lesson.id].steps.length) { this.closeLesson(); return; }
    this.lesson.step = next;
    this.renderLesson();
  }

  closeLesson() {
    this.lessonBox.classList.add('hidden');
    const { onClose } = this.lesson;
    this.lesson = null;
    if (onClose) onClose();
  }

  renderLesson() {
    const { id, step, onClose } = this.lesson;
    const data = LESSONS[id];
    const s = data.steps[step];
    const last = step === data.steps.length - 1;
    $('lesson-stage').textContent = `LAB IMUN ${id}/${LEVELS.length}: ${LESSON_STAGES[LEVELS[id - 1].world]}`;
    $('lesson-title').textContent = data.title;
    $('lesson-scene').innerHTML = s.actors.map(actorHTML).join('');
    $('lesson-scene').querySelectorAll('canvas').forEach((c) => mountPixelPathogen(c));
    $('lesson-text').textContent = s.text;
    $('lesson-step').textContent = `Langkah ${step + 1} dari ${data.steps.length}`;
    $('lesson-real').textContent = data.real;
    $('lesson-real-box').classList.toggle('not-yet', !last);
    $('btn-lesson-prev').disabled = step === 0;
    $('btn-lesson-next').textContent = !last ? 'LANJUT' : (onClose ? 'LIHAT HASIL' : 'SELESAI');
    $('btn-lesson-skip').classList.toggle('hidden', last);
    this.lessonBox.querySelector('.modal-content').scrollTop = 0;
  }

  // --- JALANNYA LEVEL ---

  /** Target waktu bintang ketiga, dihitung dari banyaknya kuman yang benar-benar muncul */
  parTime(level) {
    const diff = this.game.difficultyDef;
    let sec = 10;
    level.waves.forEach((w) => {
      const n = w.enemies.reduce((sum, en) => sum + scaledEnemyCount(diff, en.type, en.count), 0);
      sec += 5 + n * 2;
      if (w.boss) sec += 35 * this.bossPower(level, w) * (diff.boss.hp || 1);
    });
    return Math.ceil(sec / 5) * 5;
  }

  bossPower(level, wave) { return (wave && wave.bossPower) || level.bossPower || 1; }

  start(id) {
    if (!LEVELS[id - 1] || !this.isUnlocked(id)) return;
    sound.init();
    sound.playRewardClaim();
    this.level = LEVELS[id - 1];
    this.selectedId = id;
    this.game.selectedOrganKey = this.level.organ;
    this.game.startMission();
  }

  /** Keluar dari mode level (dipanggil saat memulai Main Bebas) */
  leaveLevel() { this.level = null; }

  organDef(organKey) {
    const base = ORGAN_STAGES[organKey] || ORGAN_STAGES.lungs;
    return this.level ? { ...base, waves: this.level.waves } : base;
  }

  /** Dipanggil startMission() setiap kali pertempuran dimulai / diulang */
  onMissionStart() {
    this.score = 0;
    this.playTime = 0;
    this.lives = START_LIVES;
    this.finished = false;
    this.isRecord = false;
    this.hiAtStart = this.save.hiScore;
    this.game.swarmEventTimer = this.level && this.level.noSwarm ? Infinity : 22;
    const strip = $('hud-arcade-strip');
    if (strip) strip.classList.toggle('free', !this.level);
    $('hud-wave-total').textContent = this.game.organDef.waves.length;
    if (this.level) {
      this.game.hudOrganName.innerText = `Level ${this.level.id}: ${this.level.title}`;
    }
    this.updateHUD();
  }

  applyEntrance() {
    if (!this.level) return;
    const g = this.game;
    if (g.entranceOrganTitle) g.entranceOrganTitle.innerText = `LEVEL ${this.level.id}`;
    if (g.entranceOrganSubtitle) g.entranceOrganSubtitle.innerText = this.level.title.toUpperCase();
  }

  /** Kekuatan khusus level, dipakai setelah tingkat kesulitan diterapkan */
  applyToEnemy(enemy) {
    if (!this.level) return;
    const wave = this.level.waves[this.game.currentWaveIdx];
    const mul = enemy.isBoss ? this.bossPower(this.level, wave) : (this.level.power || 1);
    enemy.hp = Math.round(enemy.hp * mul);
    enemy.maxHp = enemy.hp;
    if (enemy.shieldHp) {
      enemy.shieldHp = Math.round(enemy.shieldHp * mul);
      enemy.maxShieldHp = enemy.shieldHp;
    }
  }

  tick(dt) { this.playTime += dt; }

  /** Pengali skor: naik tiap 5 kuman beruntun, hilang kalau terlalu lama tidak membasmi */
  get combo() {
    if (Date.now() - (this.game.lastKillTime || 0) > 3200) return 1;
    return Math.min(4, 1 + Math.floor((this.game.comboStreak || 0) / 5));
  }

  onKill(enemy) {
    const diffMul = SCORE_BY_DIFFICULTY[this.game.difficulty] || 1;
    const pts = Math.round((enemy.def.score || 50) * this.combo * diffMul / 5) * 5;
    this.score += pts;
    return pts;
  }

  /** true = pemain hidup lagi, jadi belum game over */
  tryRespawn() {
    const g = this.game;
    if (!this.level || !g.player || g.organIntegrity <= 0 || g.state !== 'PLAYING') return false;
    this.lives = Math.max(0, this.lives - 1);
    this.updateHUD();
    if (this.lives === 0) return false;

    const p = g.player;
    p.hp = p.stats.maxHp;
    p.invulnTimer = RESPAWN_SAFE_TIME;
    p.exprTimer = 0;
    g.projectiles.forEach((pr) => { if (pr.isEnemy) pr.dead = true; });
    g.pathogens.forEach((en) => {
      const ang = Math.atan2(en.y - p.y, en.x - p.x);
      if (Math.hypot(en.x - p.x, en.y - p.y) >= SAFE_DISTANCE) return;
      en.x = Math.max(50, Math.min(g.worldWidth - 50, p.x + Math.cos(ang) * SAFE_DISTANCE));
      en.y = Math.max(50, Math.min(g.worldHeight - 50, p.y + Math.sin(ang) * SAFE_DISTANCE));
    });
    g.particles.spawnDeploymentShockwave(p.x, p.y, p.def.color);
    g.camera.shake(12, 0.4);
    sound.playPlayerDeath();
    g.showSwarmBanner(`AYO BANGKIT! SISA NYAWA: ${this.lives}`);
    return true;
  }

  finish(won) {
    if (this.finished) return;
    this.finished = true;
    this.bonus = null;
    if (won && this.level) {
      const id = this.level.id;
      const par = this.parTime(this.level);
      this.mask = STAR_CLEAR
        | (this.lives === START_LIVES ? STAR_NO_DEATH : 0)
        | (this.playTime <= par ? STAR_FAST : 0);
      this.bonus = {
        time: Math.max(0, Math.round(par - this.playTime)) * 20,
        lives: this.lives * 500,
        organ: Math.round(this.game.organIntegrity) * 10
      };
      this.score += this.bonus.time + this.bonus.lives + this.bonus.organ;
      this.save.stars[id] = (this.save.stars[id] || 0) | this.mask;
      this.isRecord = this.score > (this.save.scores[id] || 0);
      if (this.isRecord) this.save.scores[id] = this.score;
    }
    this.save.hiScore = Math.max(this.save.hiScore, this.score);
    this.writeSave();
    this.refreshMenuScore();
    this.updateHUD();
  }

  // --- TAMPILAN ---

  updateHUD() {
    const set = (id, text) => { const el = $(id); if (el && el.textContent !== text) el.textContent = text; };
    set('hud-score', pad(this.score));
    set('hud-hiscore', pad(Math.max(this.hiAtStart || 0, this.score)));
    set('hud-combo-mult', `x${this.combo}`);
    const lives = $('hud-lives');
    if (lives && lives.dataset.n !== String(this.lives)) {
      lives.dataset.n = String(this.lives);
      lives.setAttribute('aria-label', `Nyawa: ${this.lives}`);
      lives.innerHTML = Array.from({ length: START_LIVES }, (_, i) => `<i class="ar-heart${i < this.lives ? ' on' : ''}"></i>`).join('');
    }
  }

  refreshMenuScore() {
    const hi = $('menu-hi-score');
    if (hi) hi.textContent = pad(this.save.hiScore);
    const st = $('menu-stars');
    if (st) st.textContent = `${this.totalStars()}/${MAX_STARS}`;
  }

  showVictory() {
    const modal = this.game.uiVictory;
    modal.classList.toggle('arcade-level', !!this.level);
    const setLabel = (id, text) => { $(id).querySelector('.btn-text').textContent = text; };
    setLabel('btn-victory-retry', this.level ? 'MAIN ULANG' : 'MAIN ULANG ORGAN INI');
    setLabel('btn-victory-home', this.level ? 'PETA LEVEL' : 'AMBIL HADIAH & KE MENU');
    if (!this.level) return;
    const l = this.level;
    const last = l.id === LEVELS.length;
    $('deb-organ-name').innerText = last ? 'TAMAT! Kamu menyelamatkan seluruh tubuh!' : `Level ${l.id}: ${l.title} selesai!`;
    $('deb-time').innerText = formatTime(this.playTime);
    $('ar-result-stars').innerHTML = starIcons(this.mask);
    $('ar-result-score').textContent = pad(this.score);
    $('ar-result-record').classList.toggle('hidden', !this.isRecord);
    $('ar-result-bonus').textContent = `Bonus waktu +${this.bonus.time} | nyawa +${this.bonus.lives} | organ +${this.bonus.organ}`;
    $('btn-victory-next').classList.toggle('hidden', last);

    // pelajaran dulu, baru layar hasil
    modal.classList.add('hidden');
    this.openLesson(l.id, () => modal.classList.remove('hidden'));
  }

  showGameOver() {
    const el = $('gameover-score');
    if (el) el.textContent = pad(this.score);
    $('gameover-heading').textContent = this.level ? 'GAME OVER' : 'SISTEM IMUN KEWALAHAN';
    $('btn-gameover-home').textContent = this.level ? 'PETA LEVEL' : 'KEMBALI KE MENU';
  }

  /** Tombol "selesai" di layar hasil: kembali ke peta (mode level) atau menu */
  exit() {
    if (this.level) this.open(this.isUnlocked(this.level.id + 1) && this.level.id < LEVELS.length ? this.level.id + 1 : this.level.id);
    else this.game.showScreen(this.game.uiMenu);
  }
}
