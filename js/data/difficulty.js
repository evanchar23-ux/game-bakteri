/**
 * difficulty.js
 * Tingkat kesulitan mode aksi: Mudah / Sedang / Sulit.
 * "Sedang" = keseimbangan asli game (semua pengali 1).
 *
 * Disesuaikan berdasarkan patogen, dengan dua cara:
 * 1. SIFAT: tiap jenis patogen menguat/melemah di ciri khasnya
 *    - virus   : cepat & menembakkan duri  -> kecepatan & jeda tembakan
 *    - bakteri : berdinding sel tebal      -> darah & armor
 *    - bos     : jurus khusus              -> darah, armor & jeda jurus
 * 2. JENIS YANG MUNCUL: jumlah kuman lemah vs kuman kuat di tiap gelombang.
 */

// Kuman lemah vs kuat (dipakai untuk mengatur jumlah yang muncul)
export const PATHOGEN_TIER = {
  rhinovirus: 'weak',
  influenza: 'weak',
  staph_aureus: 'weak',
  sars_cov_2: 'strong',
  streptococcus: 'strong',
  escherichia_coli: 'strong'
};

export const DIFFICULTIES = {
  easy: {
    id: 'easy',
    label: 'MUDAH',
    short: 'Mudah',
    desc: 'Kuman kuat jarang muncul. Virus lebih lambat, pelindung bakteri lebih tipis.',
    // jumlah kuman per gelombang menurut tingkatan
    tierCount: { weak: 1, strong: 0.45 },
    // sifat per jenis patogen
    virus:    { hp: 0.75, damage: 0.6, speed: 0.8,  shootInterval: 1.5 },
    bacteria: { hp: 0.7,  damage: 0.6, speed: 0.9,  armor: 0.5 },
    boss:     { hp: 0.7,  damage: 0.6, speed: 0.9,  armor: 0.6, skillInterval: 6.5 },
    // umum
    spawnInterval: 1.3,    // jeda munculnya kuman (lebih besar = lebih jarang)
    activeCap: 10,         // maksimal kuman di layar sekaligus
    swarmMin: 2,           // jumlah kuman saat serbuan mendadak
    swarmMax: 3,
    swarmEvery: 1.3,       // jeda serbuan mendadak (lebih besar = lebih jarang)
    organDamage: 0.6       // kerusakan organ saat kuman menumpuk
  },
  medium: {
    id: 'medium',
    label: 'SEDANG',
    short: 'Sedang',
    desc: 'Tantangan seimbang seperti biasa.',
    tierCount: { weak: 1, strong: 1 },
    virus:    { hp: 1, damage: 1, speed: 1, shootInterval: 1 },
    bacteria: { hp: 1, damage: 1, speed: 1, armor: 1 },
    boss:     { hp: 1, damage: 1, speed: 1, armor: 1, skillInterval: 4.5 },
    spawnInterval: 1,
    activeCap: 14,
    swarmMin: 3,
    swarmMax: 4,
    swarmEvery: 1,
    organDamage: 1
  },
  hard: {
    id: 'hard',
    label: 'SULIT',
    short: 'Sulit',
    desc: 'SANGAT SULIT! Kuman kuat 2x lipat & datang bergerombol. Virus super cepat, bakteri berpelindung tebal, bos terus pakai jurus.',
    tierCount: { weak: 0.9, strong: 2 },
    virus:    { hp: 1.7, damage: 1.8, speed: 1.35, shootInterval: 0.45 },
    bacteria: { hp: 2,   damage: 1.8, speed: 1.15, armor: 2 },
    boss:     { hp: 2.2, damage: 1.8, speed: 1.15, armor: 1.5, skillInterval: 2.4 },
    spawnInterval: 0.6,
    activeCap: 24,
    swarmMin: 6,
    swarmMax: 8,
    swarmEvery: 0.6,
    sepsisAt: 26,          // organ mulai rusak bila kuman di layar lebih dari ini (default 35)
    organDamage: 2.2
  }
};

export const DIFFICULTY_ORDER = ['easy', 'medium', 'hard'];
export const DEFAULT_DIFFICULTY = 'medium';
const STORAGE_KEY = 'viral_slayer_difficulty';
const MAX_ARMOR = 70; // armor (%) tidak boleh terlalu tinggi supaya kuman tetap bisa dikalahkan

/** Jumlah kuman suatu kelompok gelombang setelah disesuaikan tingkat kesulitan */
export function scaledEnemyCount(def, typeKey, count) {
  const tier = PATHOGEN_TIER[typeKey] || 'weak';
  const mul = (def.tierCount && def.tierCount[tier]) || 1;
  return Math.max(1, Math.round(count * mul));
}

/** Terapkan sifat tingkat kesulitan ke satu kuman (dipanggil saat kuman muncul) */
export function applyDifficultyToPathogen(def, enemy) {
  const kind = enemy.isBoss ? 'boss' : (enemy.def.type === 'bacteria' ? 'bacteria' : 'virus');
  const t = def[kind] || {};

  if (t.hp) {
    enemy.hp = Math.round(enemy.hp * t.hp);
    enemy.maxHp = enemy.hp;
    if (enemy.shieldHp) {
      enemy.shieldHp = Math.round(enemy.shieldHp * t.hp);
      enemy.maxShieldHp = enemy.shieldHp;
    }
  }
  if (t.damage) enemy.damage *= t.damage;
  if (t.speed) {
    enemy.speed *= t.speed;
    enemy.baseSpeed *= t.speed;
  }
  if (t.armor && enemy.armor) enemy.armor = Math.min(MAX_ARMOR, Math.round(enemy.armor * t.armor));
  if (t.shootInterval) enemy.shootIntervalMul = t.shootInterval;
  if (t.skillInterval) {
    enemy.bossSkillInterval = t.skillInterval;
    enemy.bossSpecialTimer = Math.min(enemy.bossSpecialTimer, t.skillInterval);
  }
  return enemy;
}

export function loadDifficulty() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && DIFFICULTIES[saved]) return saved;
  } catch (e) { /* localStorage tidak tersedia */ }
  return DEFAULT_DIFFICULTY;
}

export function saveDifficulty(key) {
  try { localStorage.setItem(STORAGE_KEY, key); } catch (e) { /* abaikan */ }
}
