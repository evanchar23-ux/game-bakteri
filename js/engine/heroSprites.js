/**
 * heroSprites.js
 * Karakter pixel hero (gambar dari lembar karakter) + ikon emosi.
 * Animasi utamanya ada di wajah: ekspresi berganti sesuai kejadian.
 */

const BASE = 'assets/characters';
const FRAMES = ['idle', 'normal', 'walk', 'attack', 'hurt', 'happy', 'skill', 'ult', 'levelup', 'ko', 'main'];
const HEROES = ['macrophage', 'neutrophil', 'b_cell', 't_cell'];
const EMOTES = ['angry', 'sweat', 'sparkle', 'excited', 'question', 'puff'];

const cache = {};
const emoteCache = {};

function load(src) {
  const img = new Image();
  img.src = src;
  return img;
}

export function preloadHeroSprites() {
  HEROES.forEach((hero) => {
    if (cache[hero]) return;
    cache[hero] = {};
    FRAMES.forEach((f) => { cache[hero][f] = load(`${BASE}/${hero}/${f}.png`); });
  });
  EMOTES.forEach((e) => { if (!emoteCache[e]) emoteCache[e] = load(`${BASE}/emotes/${e}.png`); });
}

export function getHeroFrame(hero, frame) {
  if (!cache[hero]) preloadHeroSprites();
  const set = cache[hero];
  if (!set) return null;
  const img = set[frame] || set.idle;
  return img && img.complete && img.naturalWidth > 0 ? img : null;
}

export function getEmote(name) {
  const img = emoteCache[name];
  return img && img.complete && img.naturalWidth > 0 ? img : null;
}

export function heroPortraitSrc(hero, frame = 'main') {
  return `${BASE}/${hero}/${frame}.png`;
}

// Prioritas ekspresi: yang lebih penting tidak tertimpa yang kurang penting
export const EXPRESSION_PRIORITY = {
  idle: 0, walk: 1, attack: 2, happy: 3, levelup: 4, skill: 5, ult: 6, hurt: 7, ko: 8
};
