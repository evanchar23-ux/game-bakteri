/**
 * Player.js
 * Entitas Sel Imun yang Dikendalikan Pemain
 * Setiap sel imun memiliki bentuk fisik, organel anatomis, siluet, dan ekspresi yang SANGAT BERBEDA:
 * - Makrofag: Raksasa amoeboid dengan pseudopodia menjulur, mulut fagositosis, dan nukleus ginjal.
 * - Neutrofil: Sel PMN dengan nukleus multilobus (3 lobus), granula defensin, dan moncong granula ganda.
 * - Limfosit B: Sel speris dipenuhi reseptor molekul antibodi Y bercahaya dan nukleus bulat besar.
 * - Limfosit T: Bentuk delta aerodinamis dengan bilah pedang perforin ganda dan polarisasi granzyme.
 */

import { IMMUNE_CELLS } from '../data/cells.js';
import { CELL_SKILLS, SUPER_COOLDOWN } from '../data/skills.js';
import { Projectile } from './Projectile.js';
import { preloadHeroSprites, getHeroFrame, getEmote, EXPRESSION_PRIORITY } from '../engine/heroSprites.js';

// suara hanya untuk tembakan pertama saat beberapa tembakan dilepas bersamaan
const SILENT = { playPhagocytosis() {}, playShoot() {} };

export class Player {
  constructor(x, y, cellKey = 'macrophage') {
    this.x = x;
    this.y = y;
    this.cellKey = cellKey;
    this.def = IMMUNE_CELLS[cellKey] || IMMUNE_CELLS.macrophage;

    // Deep copy stats
    this.stats = JSON.parse(JSON.stringify(this.def.baseStats));
    this.hp = this.stats.maxHp;
    this.atp = this.stats.atpMax;
    this.radius = this.def.radius;

    this.cooldowns = {
      basic: 0,
      tactical: 0,
      ultimate: 0,
      support: 0
    };

    // Skill pendukung (E) & ultimate perubahan wujud (R)
    this.skills = CELL_SKILLS[this.def.id];
    this.cooldowns.super = SUPER_COOLDOWN;
    this.superTimer = 0;
    this.hasteTimer = 0;

    this.cooldownReduction = 0;
    this.shield = 0;
    this.shieldMax = 0;
    this.hasRegenShield = false;
    this.shieldRegenTimer = 0;

    this.facingAngle = 0;
    this.wobblePhase = 0;
    this.wobbleSpeed = 4.5;

    // Level progression
    this.level = 1;
    this.exp = 0;
    this.expNext = 50;

    // Biological perks & modifiers
    this.virusDamageBonus = 1;
    this.bacteriaDamageBonus = 1;
    this.damageMultiplier = 1;
    this.ignoreArmor = false;
    this.killHealBonus = 1;
    this.leavesROSPatch = false;
    this.consecutiveHits = 0;
    this.lastTargetSpecies = null;

    // Tactical Dash state
    this.dashTimer = 0;
    this.invulnTimer = 0;
    this.dashVx = 0;
    this.dashVy = 0;

    // Karakter pixel & animasi ekspresi wajah
    preloadHeroSprites();
    this.expr = 'idle';
    this.exprTimer = 0;
    this.emote = null;
    this.emoteTimer = 0;
    this.isMoving = false;
    this.animTime = 0;
  }

  get isSuper() { return this.superTimer > 0; }

  /** Bayar ATP untuk skill. Gratis selama wujud super. */
  payAtp(cost) {
    if (this.isSuper) return true;
    if (this.atp < cost) return false;
    this.atp -= cost;
    return true;
  }

  react(expr, duration = 0.4, emote = null) {
    const cur = this.exprTimer > 0 ? this.expr : 'idle';
    if ((EXPRESSION_PRIORITY[expr] || 0) >= (EXPRESSION_PRIORITY[cur] || 0) || this.exprTimer <= 0) {
      this.expr = expr;
      this.exprTimer = duration;
    }
    if (emote) {
      this.emote = emote;
      this.emoteTimer = Math.max(0.7, duration + 0.3);
    }
  }

  takeDamage(amount) {
    // kebal sesaat setelah hidup lagi (Mode Arcade)
    if (this.invulnTimer > 0) return { damage: 0, absorbed: true };
    if (this.shield > 0) {
      this.shield -= amount;
      if (this.shield < 0) {
        amount = Math.abs(this.shield);
        this.shield = 0;
      } else {
        return { damage: Math.round(amount), absorbed: true };
      }
    }

    const finalDmg = Math.max(1, amount * (1 - Math.min(80, this.stats.armor + (this.isSuper ? this.skills.super.armor : 0)) / 100));
    this.hp -= finalDmg;
    if (this.hp <= 0) this.react('ko', 99);
    else this.react('hurt', 0.35, 'sweat');
    return { damage: Math.round(finalDmg), absorbed: false, dead: this.hp <= 0 };
  }

  update(dt, input, camera, outProjectiles, sound, game) {
    this.wobblePhase += dt * this.wobbleSpeed;
    this.animTime += dt;
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.exprTimer > 0) this.exprTimer -= dt;
    if (this.emoteTimer > 0) this.emoteTimer -= dt;

    // Regens
    this.hp = Math.min(this.stats.maxHp, this.hp + this.stats.hpRegen * dt);
    this.atp = Math.min(this.stats.atpMax, this.atp + this.stats.atpRegen * dt);

    // Shield regen
    if (this.hasRegenShield && this.shield < this.shieldMax) {
      this.shieldRegenTimer += dt;
      if (this.shieldRegenTimer >= 10) {
        this.shield = this.shieldMax;
        this.shieldRegenTimer = 0;
      }
    }

    // Cooldown decrements
    const cdFactor = 1 - (this.cooldownReduction || 0);
    if (this.cooldowns.basic > 0) this.cooldowns.basic -= dt;
    if (this.cooldowns.tactical > 0) this.cooldowns.tactical -= dt;
    if (this.cooldowns.ultimate > 0) this.cooldowns.ultimate -= dt;
    if (this.cooldowns.support > 0) this.cooldowns.support -= dt;
    if (this.superTimer > 0) {
      this.superTimer -= dt;
    } else if (this.cooldowns.super > 0) {
      this.cooldowns.super -= dt;
      if (this.cooldowns.super <= 0) game.onSuperReady();
    }
    if (this.hasteTimer > 0) this.hasteTimer -= dt;

    // Dash update
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.x += this.dashVx * dt;
      this.y += this.dashVy * dt;
    } else {
      const move = input.getMovementVector();
      this.isMoving = Math.abs(move.dx) + Math.abs(move.dy) > 0.05;
      const speed = this.stats.speed * (this.isSuper ? this.skills.super.speed : 1) * (this.hasteTimer > 0 ? 1.6 : 1);
      this.x += move.dx * speed * dt;
      this.y += move.dy * speed * dt;
    }

    // Clamp inside world bounds
    this.x = Math.max(this.radius, Math.min(camera.worldWidth - this.radius, this.x));
    this.y = Math.max(this.radius, Math.min(camera.worldHeight - this.radius, this.y));

    // Mouse aiming
    input.updateWorldMouse(camera);
    this.facingAngle = Math.atan2(input.mouse.worldY - this.y, input.mouse.worldX - this.x);

    // 1. Basic Attack
    if (input.mouse.isDown && this.cooldowns.basic <= 0) {
      this.performBasicAttack(outProjectiles, sound, game);
      this.react('attack', 0.22);
      const rate = (this.isSuper ? this.skills.super.attackRate : 1) * (this.hasteTimer > 0 ? 1.4 : 1);
      this.cooldowns.basic = this.def.basicAttack.cooldown * cdFactor / rate;
    }

    // 2. Tactical Skill
    if (input.consumeSpace() && this.cooldowns.tactical <= 0) {
      if (this.payAtp(this.def.tacticalSkill.atpCost)) {
        this.performTacticalSkill(sound, game, outProjectiles);
        this.react('skill', 0.7, 'excited');
        this.cooldowns.tactical = this.def.tacticalSkill.cooldown * cdFactor;
      }
    }

    // 3. Jurus (Q)
    if (input.consumeQ() && this.cooldowns.ultimate <= 0) {
      if (this.payAtp(this.def.ultimateSkill.atpCost)) {
        this.performUltimateSkill(sound, game, outProjectiles);
        this.react('ult', 0.9, 'angry');
        this.cooldowns.ultimate = this.def.ultimateSkill.cooldown * cdFactor;
      }
    }

    // 4. Skill pendukung (E)
    if (input.consumeE() && this.cooldowns.support <= 0 && this.payAtp(this.skills.support.atpCost)) {
      game.performSupportSkill(this.skills.support);
      this.react('skill', 0.7, 'sparkle');
      this.cooldowns.support = this.skills.support.cooldown * cdFactor;
    }

    // 5. ULTIMATE: berubah wujud (R), waktu tunggu mulai berjalan setelah wujudnya habis
    if (input.consumeR() && this.cooldowns.super <= 0 && !this.isSuper) {
      this.cooldowns.super = SUPER_COOLDOWN * cdFactor;
      this.superTimer = this.skills.super.duration;
      this.react('ult', 1.2, 'angry');
      game.onSuperForm(this.skills.super);
    }
  }

  /** Serangan biasa. Dalam wujud super, serangan dilepas ke beberapa arah sekaligus. */
  performBasicAttack(outProjectiles, sound, game) {
    const aim = this.facingAngle;
    const spread = this.isSuper ? this.skills.super.spread : [0];
    spread.forEach((offset, i) => {
      this.facingAngle = aim + offset;
      this.attackOnce(outProjectiles, i === 0 ? sound : SILENT, game);
    });
    this.facingAngle = aim;
  }

  attackOnce(outProjectiles, sound, game) {
    const form = this.isSuper ? this.skills.super : null;
    const atk = form ? { ...this.def.basicAttack, range: this.def.basicAttack.range * form.reach } : this.def.basicAttack;
    let baseDmg = atk.damage * (this.damageMultiplier || 1) * (form ? form.damage : 1);

    const isCrit = Math.random() < this.stats.critChance;
    if (isCrit) baseDmg *= this.stats.critMult;

    if (this.cellKey === 'macrophage') {
      sound.playPhagocytosis();
      game.performMeleeBite(this.x, this.y, this.facingAngle, atk.range, baseDmg, isCrit);
    } else if (this.cellKey === 'neutrophil') {
      sound.playShoot('granule');
      const spread = (Math.random() - 0.5) * (atk.spread || 0.1);
      const ang = this.facingAngle + spread;
      outProjectiles.push(new Projectile({
        x: this.x + Math.cos(ang) * (this.radius + 12),
        y: this.y + Math.sin(ang) * (this.radius + 12),
        vx: Math.cos(ang) * atk.bulletSpeed,
        vy: Math.sin(ang) * atk.bulletSpeed,
        speed: atk.bulletSpeed,
        damage: baseDmg,
        range: atk.range,
        radius: 4.5,
        color: this.def.color,
        type: 'granule',
        penetration: 1
      }));
    } else if (this.cellKey === 'b_cell') {
      sound.playShoot('antibody');
      outProjectiles.push(new Projectile({
        x: this.x + Math.cos(this.facingAngle) * (this.radius + 14),
        y: this.y + Math.sin(this.facingAngle) * (this.radius + 14),
        vx: Math.cos(this.facingAngle) * atk.bulletSpeed,
        vy: Math.sin(this.facingAngle) * atk.bulletSpeed,
        speed: atk.bulletSpeed,
        damage: baseDmg,
        range: atk.range,
        radius: 6,
        color: '#ff007f',
        type: 'antibody',
        penetration: 1,
        homingStrength: 6
      }));
    } else if (this.cellKey === 't_cell') {
      sound.playShoot('lance');
      outProjectiles.push(new Projectile({
        x: this.x + Math.cos(this.facingAngle) * (this.radius + 14),
        y: this.y + Math.sin(this.facingAngle) * (this.radius + 14),
        vx: Math.cos(this.facingAngle) * atk.bulletSpeed,
        vy: Math.sin(this.facingAngle) * atk.bulletSpeed,
        speed: atk.bulletSpeed,
        damage: baseDmg,
        range: atk.range,
        radius: 7,
        color: '#ffaa00',
        type: 'perforin',
        penetration: 3
      }));
    }
  }

  performTacticalSkill(sound, game, outProjectiles) {
    if (this.cellKey === 'macrophage') {
      sound.playShoot('lance');
      game.triggerMHCWave(this.x, this.y, 220);
      game.postTelemetry('[MHC-II] Presentasi antigen mengaktifkan respons inflamasi!');
    } else if (this.cellKey === 'neutrophil') {
      sound.playNETosis();
      game.particles.spawnNETWeb(this.x, this.y, 110, 4.5);
      game.postTelemetry('[NETosis] Jaring kromatin menjerat mikroba patogen!');
    } else if (this.cellKey === 'b_cell') {
      sound.playShoot('antibody');
      game.triggerOpsonizeAll();
      game.postTelemetry('[OPSONISASI] Seluruh patogen ditandai antibodi IgG!');
    } else if (this.cellKey === 't_cell') {
      sound.playShoot('lance');
      this.dashTimer = 0.25;
      this.dashVx = Math.cos(this.facingAngle) * 750;
      this.dashVy = Math.sin(this.facingAngle) * 750;
      game.postTelemetry('[SEL T] Klonal ekspansi kilat menembus kawanan patogen!');
    }
  }

  performUltimateSkill(sound, game, outProjectiles) {
    if (this.cellKey === 'macrophage') {
      sound.playLysis();
      game.camera.shake(12, 0.4);
      game.triggerRadialBlast(this.x, this.y, 200, 240);
      game.postTelemetry('[NO BURST] Reactive Nitrogen Species melisiskan patogen!');
    } else if (this.cellKey === 'neutrophil') {
      sound.playLysis();
      game.camera.shake(14, 0.4);
      game.particles.spawnROSPuddle(this.x, this.y, 90, 4.0);
      game.triggerRadialBlast(this.x, this.y, 180, 220);
      game.postTelemetry('[RESPIRATORY BURST] Semburan O2- dan H2O2 melenyapkan invasi!');
    } else if (this.cellKey === 'b_cell') {
      sound.playLysis();
      game.camera.shake(15, 0.5);
      game.triggerAgglutinationBlast();
      game.postTelemetry('[AGLUTINASI] Gumpalan antigen diledakkan via Komplemen!');
    } else if (this.cellKey === 't_cell') {
      sound.playLysis();
      game.camera.shake(12, 0.4);
      game.triggerGranzymeApoptosis(this.x, this.y, 250);
      game.postTelemetry('[GRANZYME] Kaskade caspase mematikan sel target!');
    }
  }

  render(ctx, camera) {
    const camOffset = camera.getRenderOffset();
    const sx = this.x - camOffset.x;
    const sy = this.y - camOffset.y;

    ctx.save();
    ctx.translate(sx, sy);

    // Shield Aura
    if (this.shield > 0) {
      ctx.strokeStyle = 'rgba(0, 242, 254, 0.75)';
      ctx.lineWidth = 3.5;
      ctx.shadowColor = '#00f2fe';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 12, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (this.isSuper) this.renderSuperAura(ctx);

    // Karakter pixel (kalau gambarnya sudah termuat)
    if (this.renderSprite(ctx)) {
      ctx.restore();
      return;
    }

    // Orient whole cell body towards facingAngle
    ctx.rotate(this.facingAngle);

    // Render unique cell morphology based on cellKey
    if (this.cellKey === 'macrophage') {
      this.renderMacrophage(ctx);
    } else if (this.cellKey === 'neutrophil') {
      this.renderNeutrophil(ctx);
    } else if (this.cellKey === 'b_cell') {
      this.renderBCell(ctx);
    } else if (this.cellKey === 't_cell') {
      this.renderTCell(ctx);
    }

    // Render determined cell eyes facing forward
    this.renderCellFace(ctx);

    ctx.restore();
  }

  /** Cahaya wujud super: sinar pixel berputar. Berkedip saat hampir habis. */
  renderSuperAura(ctx) {
    if (this.superTimer < 2.5 && Math.floor(this.superTimer * 6) % 2) return;
    const color = this.skills.super.color;
    const step = Math.floor(this.animTime * 10);
    ctx.save();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.arc(0, 0, 72 + (step % 2) * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.9;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + step * 0.06;
      const d = 82 + ((i + step) % 3) * 7;
      const size = i % 2 ? 6 : 10;
      ctx.fillStyle = i % 2 ? '#ffffff' : color;
      ctx.fillRect(Math.round(Math.cos(a) * d) - size / 2, Math.round(Math.sin(a) * d) - size / 2, size, size);
    }
    ctx.restore();
  }

  renderCrown(ctx, top) {
    const u = 4;
    const rows = ['x..x..x', 'xx.x.xx', 'xxxxxxx', 'xxxxxxx'];
    const draw = (color, dx, dy) => {
      ctx.fillStyle = color;
      rows.forEach((r, y) => [...r].forEach((c, x) => {
        if (c === 'x') ctx.fillRect((x - 3.5) * u + dx, top - 12 + y * u + dy, u, u);
      }));
    };
    [[-2, 0], [2, 0], [0, -2], [0, 2]].forEach(([dx, dy]) => draw('#1b1f3b', dx, dy));
    draw('#ffd23f', 0, 0);
  }

  renderSprite(ctx) {
    const state = this.exprTimer > 0 ? this.expr : (this.isMoving ? 'walk' : 'idle');
    let frame = state;
    if (state === 'idle') frame = Math.floor(this.animTime * 1.6) % 2 === 0 ? 'idle' : 'normal';
    if (state === 'walk') frame = Math.floor(this.animTime * 7) % 2 === 0 ? 'walk' : 'idle';
    const img = getHeroFrame(this.cellKey, frame);
    if (!img) return false;

    const h = Math.max(78, this.radius * 3.3) * (this.isSuper ? 1.45 : 1);
    const w = h * img.naturalWidth / img.naturalHeight;
    const flip = Math.cos(this.facingAngle) < 0;
    let hop = 0, squash = 0, shakeX = 0;
    if (state === 'walk') hop = -Math.abs(Math.sin(this.animTime * 12)) * 4;
    else if (state === 'idle') squash = Math.sin(this.animTime * 3) * 0.025;
    if (state === 'hurt') shakeX = (Math.random() - 0.5) * 6;
    if (state === 'attack' || state === 'skill' || state === 'ult') squash = -0.05;

    // Bayangan di kaki
    ctx.fillStyle = 'rgba(40, 60, 110, 0.18)';
    ctx.beginPath();
    ctx.ellipse(0, h * 0.4, w * 0.32, h * 0.07, 0, 0, Math.PI * 2);
    ctx.fill();

    // Penunjuk arah bidikan
    ctx.save();
    ctx.rotate(this.facingAngle);
    ctx.fillStyle = 'rgba(29, 43, 79, 0.45)';
    ctx.beginPath();
    ctx.moveTo(this.radius + 16, 0);
    ctx.lineTo(this.radius + 6, -6);
    ctx.lineTo(this.radius + 6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(shakeX, hop);
    ctx.scale((flip ? -1 : 1) * (1 + squash), 1 - squash);
    ctx.imageSmoothingEnabled = false;
    if (state === 'hurt') ctx.globalAlpha = 0.85;
    ctx.drawImage(img, -w / 2, -h * 0.6, w, h);
    ctx.restore();

    if (this.isSuper) this.renderCrown(ctx, hop - h * 0.6);

    // Ikon emosi di atas kepala
    if (this.emote && this.emoteTimer > 0) {
      const em = getEmote(this.emote);
      if (em) {
        const life = this.emoteTimer;
        const pop = Math.min(1, (Math.max(0.7, life) - life + 0.15) * 6);
        const size = Math.max(26, this.radius * 0.9) * (0.6 + 0.4 * Math.min(1, pop));
        const ew = size * em.naturalWidth / em.naturalHeight;
        ctx.save();
        ctx.globalAlpha = Math.min(1, life * 3);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(em, (flip ? -1 : 1) * w * 0.28 - ew / 2, -h * 0.62 - size, ew, size);
        ctx.restore();
      }
    }
    return true;
  }

  // =========================================================================
  // 1. MAKROFAG: Amoeboid Besar, Pseudopodia Merayap, Nukleus Ginjal, Mulut Fagositosis
  // =========================================================================
  renderMacrophage(ctx) {
    const t = this.wobblePhase;
    const r = this.radius;

    // Pseudopodia Leg Extensions (Tentakel amoeba yang merayap di belakang dan samping)
    ctx.fillStyle = 'rgba(0, 229, 255, 0.35)';
    for (let i = 0; i < 4; i++) {
      const legAngle = Math.PI * 0.7 + (i * Math.PI * 0.6) / 3;
      const legLen = r + 10 + Math.sin(t * 3 + i * 2) * 6;
      ctx.beginPath();
      ctx.arc(Math.cos(legAngle) * legLen, Math.sin(legAngle) * legLen, 9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Main Amoeboid Body with Engulfing Cleft Mouth in Front
    ctx.fillStyle = this.def.color;
    ctx.shadowColor = this.def.color;
    ctx.shadowBlur = 16;

    ctx.beginPath();
    const pts = 20;
    for (let i = 0; i < pts; i++) {
      const a = (i * Math.PI * 2) / pts;
      let dist = r + Math.sin(t * 2 + i * 1.8) * 3.5;

      // Front Phagocytic Cleft (Mulut terbuka melengkung di depan)
      if (Math.abs(a) < 0.35) {
        dist = r * 0.7; // indent forming mouth
      } else if (Math.abs(a) < 0.75) {
        dist = r * 1.25; // upper & lower engulfing jaws
      }

      const px = Math.cos(a) * dist;
      const py = Math.sin(a) * dist;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // Kidney-shaped (Reniform) Nucleus khas Makrofag / Monosit
    ctx.fillStyle = '#005f9e';
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.ellipse(-r * 0.25, 0, r * 0.45, r * 0.32, 0.4, 0.2, Math.PI * 1.8);
    ctx.fill();

    // Lysosome and phagosome vesicles (Bintik-bintik lisosom pencerna di sitoplasma)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    const lysCoords = [
      { x: -r * 0.5, y: -r * 0.3 },
      { x: -r * 0.4, y: r * 0.4 },
      { x: 0, y: -r * 0.5 },
      { x: 0, y: r * 0.5 }
    ];
    lysCoords.forEach((l) => {
      ctx.beginPath();
      ctx.arc(l.x, l.y, 3, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // =========================================================================
  // 2. NEUTROFIL: Multilobus PMN (3-4 Lobus), Granula Defensin, Moncong Ganda
  // =========================================================================
  renderNeutrophil(ctx) {
    const t = this.wobblePhase;
    const r = this.radius;

    // Twin Granule Cannon Barrels in Front (Moncong penembak granula)
    ctx.fillStyle = '#00ff88';
    ctx.shadowColor = '#00ff88';
    ctx.shadowBlur = 12;

    // Upper and lower barrel
    ctx.beginPath();
    ctx.roundRect(r * 0.6, -7, 12, 4.5, 2);
    ctx.roundRect(r * 0.6, 2.5, 12, 4.5, 2);
    ctx.fill();

    // Main Spherical-Granular Cell Body
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Trailing NETosis micro-threads behind
    ctx.strokeStyle = 'rgba(0, 255, 136, 0.4)';
    ctx.lineWidth = 1.5;
    for (let w = -1; w <= 1; w++) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.8, w * 5);
      const wave = Math.sin(t * 4 + w) * 6;
      ctx.quadraticCurveTo(-r * 1.4, w * 8 + wave, -r * 1.9, w * 6 - wave);
      ctx.stroke();
    }

    // Classic Polymorphonuclear (PMN) 3-Lobed Nucleus connected by chromatin bridges
    ctx.fillStyle = '#007f4f';
    ctx.shadowBlur = 0;
    const lobes = [
      { x: -r * 0.35, y: -r * 0.3, rad: 5.5 },
      { x: -r * 0.45, y: r * 0.25, rad: 6 },
      { x: 0, y: 0, rad: 5 }
    ];
    // Chromatin bridges
    ctx.strokeStyle = '#007f4f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(lobes[0].x, lobes[0].y);
    ctx.lineTo(lobes[1].x, lobes[1].y);
    ctx.lineTo(lobes[2].x, lobes[2].y);
    ctx.closePath();
    ctx.stroke();

    // Lobes
    lobes.forEach((lb) => {
      ctx.beginPath();
      ctx.arc(lb.x, lb.y, lb.rad, 0, Math.PI * 2);
      ctx.fill();
    });

    // Swirling Antimicrobial Defensin Granules (Bintik-bintik granula berputar)
    ctx.fillStyle = '#ffffff';
    for (let g = 0; g < 6; g++) {
      const gAng = t * 2 + (g * Math.PI * 2) / 6;
      const gDist = r * 0.65;
      ctx.beginPath();
      ctx.arc(Math.cos(gAng) * gDist * 0.6, Math.sin(gAng) * gDist, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // =========================================================================
  // 3. LIMFOSIT B: Membran Dikelilingi Antibodi Y, Reseptor BCR Ganda di Depan
  // =========================================================================
  renderBCell(ctx) {
    const t = this.wobblePhase;
    const r = this.radius;

    // Membrane Surface Antibodies (Molekul Y-shaped IgG menancap melingkar di membran)
    ctx.strokeStyle = '#ff007f';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#ff007f';
    ctx.shadowBlur = 10;

    const antibodyCount = 8;
    for (let i = 0; i < antibodyCount; i++) {
      const a = (i * Math.PI * 2) / antibodyCount + t * 0.2;
      const ax = Math.cos(a) * (r + 4);
      const ay = Math.sin(a) * (r + 4);

      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(a);
      // Small Y-shape
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.lineTo(0, 0);
      ctx.lineTo(4, -4);
      ctx.moveTo(0, 0);
      ctx.lineTo(4, 4);
      ctx.stroke();
      ctx.restore();
    }

    // Two Large Front BCR Sight Antennas (Penembak ganda antibodi di depan)
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    for (let f = -1; f <= 1; f += 2) {
      ctx.beginPath();
      ctx.moveTo(r * 0.6, f * 8);
      ctx.lineTo(r + 8, f * 10);
      ctx.lineTo(r + 14, f * 15);
      ctx.moveTo(r + 8, f * 10);
      ctx.lineTo(r + 14, f * 6);
      ctx.stroke();
    }

    // Main Spherical Cell Body
    ctx.fillStyle = this.def.color;
    ctx.shadowColor = this.def.color;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Giant Spherical Nucleus khas Limfosit (High N:C ratio memenuhi hampir seluruh sel)
    ctx.fillStyle = '#6a0080';
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(-r * 0.1, 0, r * 0.65, 0, Math.PI * 2);
    ctx.fill();

    // Endoplasmic Reticulum / Plasma Cell antibody factory lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(-r * 0.1, 0, r * 0.45, 0.8, Math.PI * 1.3);
    ctx.stroke();
  }

  // =========================================================================
  // 4. LIMFOSIT T SITOTOKSIK: Delta Aerodinamis, Pedang Perforin Ganda, Granzyme
  // =========================================================================
  renderTCell(ctx) {
    const t = this.wobblePhase;
    const r = this.radius;

    // Dual Perforin Energy Lances on Sides (Bilah pedang laser energi pembobol)
    ctx.fillStyle = '#ffaa00';
    ctx.shadowColor = '#ffaa00';
    ctx.shadowBlur = 16;

    for (let s = -1; s <= 1; s += 2) {
      ctx.beginPath();
      ctx.moveTo(r + 10, s * 6);
      ctx.lineTo(-r * 0.2, s * (r + 12));
      ctx.lineTo(-r * 0.6, s * (r + 7));
      ctx.lineTo(r * 0.2, s * 4);
      ctx.closePath();
      ctx.fill();
    }

    // Aerodynamic Delta Cell Body (Tubuh ramping seperti ujung panah pemburu)
    ctx.fillStyle = this.def.color;
    ctx.shadowColor = this.def.color;
    ctx.shadowBlur = 14;

    ctx.beginPath();
    ctx.moveTo(r * 1.3, 0); // sharp nose
    ctx.quadraticCurveTo(r * 0.8, -r, -r * 0.8, -r * 0.8);
    ctx.lineTo(-r * 0.5, 0); // notched back
    ctx.lineTo(-r * 0.8, r * 0.8);
    ctx.quadraticCurveTo(r * 0.8, r, r * 1.3, 0);
    ctx.closePath();
    ctx.fill();

    // Rear Filopodia Thrusters
    ctx.strokeStyle = 'rgba(255, 170, 0, 0.6)';
    ctx.lineWidth = 2;
    for (let th = -1; th <= 1; th += 2) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.7, th * 4);
      ctx.lineTo(-r * 1.5, th * 8);
      ctx.stroke();
    }

    // Polarized Lytic Granzyme Granules in Front (Granula racun apoptosis siap ditembakkan)
    ctx.fillStyle = '#ff0033';
    ctx.shadowColor = '#ff0033';
    ctx.shadowBlur = 8;
    const granzymeDots = [
      { x: r * 0.7, y: -4 },
      { x: r * 0.7, y: 4 },
      { x: r * 0.9, y: 0 }
    ];
    granzymeDots.forEach((g) => {
      ctx.beginPath();
      ctx.arc(g.x, g.y, 3, 0, Math.PI * 2);
      ctx.fill();
    });

    // Nucleus
    ctx.fillStyle = '#b35400';
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(-r * 0.2, 0, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  // =========================================================================
  // CELL EYES / FACE: Wajah Sel Imun Pejuang yang Hidup & Berkarakter
  // =========================================================================
  renderCellFace(ctx) {
    const r = this.radius;

    // Determined, focused hero eyes (Mata pejuang menghadap ke depan target)
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 4;

    const eyeOffsetX = r * 0.22;
    const eyeSpacingY = r * 0.32;

    // Left and Right Eyes
    for (let side = -1; side <= 1; side += 2) {
      const ey = side * eyeSpacingY;
      ctx.beginPath();
      ctx.arc(eyeOffsetX, ey, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Sharp Pupil looking forward
      ctx.fillStyle = '#030814';
      ctx.beginPath();
      ctx.arc(eyeOffsetX + 1.2, ey, 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Slanted Eyebrow (Alis tajam bertekad)
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(eyeOffsetX - 2, ey - side * 4);
      ctx.lineTo(eyeOffsetX + 3.5, ey - side * 2.5);
      ctx.stroke();

      ctx.fillStyle = '#ffffff'; // reset for second eye
    }

    ctx.restore();
  }
}
