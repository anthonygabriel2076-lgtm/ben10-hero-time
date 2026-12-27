/**
 * BEN 10 - HERO TIME! — MOTOR JOGÁVEL DA FASE 01: CHAMA (EDIÇÃO COMPLETA LAPIDADA)
 * Fluxo cinematográfico e mobile-first:
 *  1) Intro calma do Ben ("Parece que esse é um trabalho..." + "Tá na hora do herói!") + Close-up Transformação
 *  2) Parte 1 (Chão): 20 Drones (5 variantes com comportamentos únicos + Escudos Térmicos JATO + Orbes de Cura)
 *  3) Descanso 2s -> Voo ("Em chamas!"): Nuvens/vento em paralaxe + Dash Flamejante no lugar do Pular
 *  4) Descanso 2s -> Pouso -> 8 Drones Orbitando -> Botão de Fogo: SUPERNOVA ("Eu não posso evitar. Eu sou quente." 2s auto)
 *  5) Boss Final: Colosso Caçador de Vilgax (Laser Rasteiro + Escudo Térmico) -> Finalização: FURACÃO DE FOGO!
 *  6) Volta à forma humana (Ben): "É, eu mereço um bom descanso depois dessa!" -> Vitória + Recorde Salvo!
 *
 * Créditos dos sprites do Chama: Dragonrod.
 */

import { BEN_ATLAS, CHAMA_ATLAS, BOSS_ATLAS, VERTICAL_FLAME_ATLAS, SUPERNOVA_AURA_ATLAS } from '../data/spriteAtlas.js';
import { audio } from './audio.js';
import { gameAudio } from './gameAudio.js';
import { DialogController } from './dialogBox.js';
import { DRONE_VARIANTS, drawVilgaxDrone, drawThermalShield } from './droneRenderer.js';

export const RECORD_STORAGE_KEY = 'ben10_herotime_chama_record';

const DIFF_CONFIG = {
  recruta: {
    label: 'Recruta (Fácil)',
    scoreMult: 1.0,
    act1Kills: 25,
    act2Kills: 12,
    bossMaxHp: 420,
    bossDamage: 11,
    maxAct1OnScreen: 4,
    maxAct2OnScreen: 3,
    spawnInterval1: 1.25,
    spawnInterval2: 1.25,
    enemySpeed: 0.78,
    enemyFireRate: 2.85,
    enemyHpScale: 0.8,
    damageTaken: 7,
    meteors: false
  },
  heroi: {
    label: 'Herói (Normal)',
    scoreMult: 1.5,
    act1Kills: 25,
    act2Kills: 16,
    bossMaxHp: 540,
    bossDamage: 15,
    maxAct1OnScreen: 5,
    maxAct2OnScreen: 3,
    spawnInterval1: 1.1,
    spawnInterval2: 1.1,
    enemySpeed: 0.94,
    enemyFireRate: 2.25,
    enemyHpScale: 0.95,
    damageTaken: 10,
    meteors: false
  },
  mestre: {
    label: 'Mestre (Erupção)',
    scoreMult: 2.5,
    act1Kills: 25,
    act2Kills: 20,
    bossMaxHp: 680,
    bossDamage: 20,
    maxAct1OnScreen: 5,
    maxAct2OnScreen: 4,
    spawnInterval1: 0.98,
    spawnInterval2: 0.98,
    enemySpeed: 1.12,
    enemyFireRate: 1.75,
    enemyHpScale: 1.15,
    damageTaken: 14,
    meteors: true
  }
};

const RANK_ORDER = { S: 4, A: 3, B: 2, C: 1 };
const RING_CIRCUMFERENCE = 2 * Math.PI * 52;
const JET_RING_CIRCUMFERENCE = 2 * Math.PI * 41;

export function loadChamaRecord() {
  try {
    const raw = window.localStorage.getItem(RECORD_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
  }
  return null;
}

function saveChamaRecord({ rank, score, difficultyLabel }) {
  const prev = loadChamaRecord();
  const bestRank =
    prev && (RANK_ORDER[prev.bestRank] || 0) > (RANK_ORDER[rank] || 0) ? prev.bestRank : rank;
  const bestScore = prev ? Math.max(prev.bestScore || 0, score) : score;
  const record = {
    completed: true,
    bestRank,
    bestScore,
    lastDifficulty: difficultyLabel
  };
  try {
    window.localStorage.setItem(RECORD_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // ignore storage errors
  }
  return record;
}

export class ChamaStageGame {
  constructor({ onExitToStageSelect, onRecordUpdated }) {
    this.onExit = onExitToStageSelect;
    this.onRecordUpdated = onRecordUpdated;
    this.screenEl = document.getElementById('screen-game');
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.dialog = new DialogController();

    // HUD elements
    this.hpBarEl = document.getElementById('hud-hp-fill');
    this.hpTextEl = document.getElementById('hud-hp-val');
    this.actLabelEl = document.getElementById('hud-act-label');
    this.goalLabelEl = document.getElementById('hud-goal-label');
    this.comboPillEl = document.getElementById('hud-combo-pill');
    this.actBannerEl = document.getElementById('game-act-banner');
    this.actBannerKickerEl = document.getElementById('act-banner-kicker');
    this.actBannerTitleEl = document.getElementById('act-banner-title');
    this.skipIntroBtn = document.getElementById('btn-skip-intro');

    // Boss HUD elements
    this.bossHudEl = document.getElementById('boss-hud');
    this.bossHpFillEl = document.getElementById('boss-hp-fill');
    this.bossHpTextEl = document.getElementById('boss-hp-text');

    // Touch / Action buttons
    this.joystickEl = document.getElementById('v-joystick');
    this.knobEl = document.getElementById('v-joystick-knob');
    this.btnFireball = document.getElementById('v-btn-fireball');
    this.btnJet = document.getElementById('v-btn-jet');
    this.jetRingEl = document.getElementById('jet-ring-fill');
    this.jetLabelEl = document.getElementById('v-btn-jet-label');
    this.btnJump = document.getElementById('v-btn-jump');
    this.btnJumpLabel = document.getElementById('v-btn-jump-label');
    this.btnSupernova = document.getElementById('btn-supernova-hold');
    this.supernovaRingEl = document.getElementById('supernova-ring-fill');
    this.supernovaPctEl = document.getElementById('supernova-hold-pct');
    this.supernovaHintEl = document.getElementById('supernova-fire-hint');

    // Overlays
    this.pauseOverlay = document.getElementById('game-pause-overlay');
    this.resultOverlay = document.getElementById('game-result-overlay');

    // Sprites & Background
    this.assets = {
      forest: this.loadImage('assets/images/forest-bg.png'),
      ben: this.loadImage('assets/sprites/ben-atlas.png'),
      chama: this.loadImage('assets/sprites/chama-atlas.png'),
      drones: this.loadImage('assets/sprites/vilgax-drones-atlas.png'),
      boss: this.loadImage('assets/sprites/vilgax-boss-atlas.png'),
      verticalFlame: this.loadImage('assets/sprites/vertical-flame-atlas.png'),
      supernovaAura: this.loadImage('assets/sprites/supernova-aura-atlas.png')
    };

    // Stamps offscreen pré-renderizados para partículas e orbes (ZERO createRadialGradient/shadowBlur por frame!)
    this.fxStamps = this.createFxStamps();
    this._hudCache = {};

    this.portraits = { ben: '', chama: '' };
    this.assets.ben.addEventListener('load', () => {
      this.portraits.ben = this.extractPortraitDataUrl(this.assets.ben, BEN_ATLAS.idle[0]);
    });
    this.assets.chama.addEventListener('load', () => {
      this.portraits.chama = this.extractPortraitDataUrl(this.assets.chama, CHAMA_ATLAS.stand[0]);
    });

    // Engine state
    this.running = false;
    this.paused = false;
    this.rafId = null;
    this.lastTs = 0;
    this.width = 960;
    this.height = 540;
    this.groundY = 420;
    this.difficultyId = 'heroi';
    this.cfg = DIFF_CONFIG.heroi;
    this.introSkipped = false;
    this.runToken = 0;

    // Input state
    this.keys = {};
    this.joy = { active: false, pointerId: null, dx: 0, dy: 0 };
    this.touchHeld = { fireball: false, jet: false, jump: false, supernova: false };
    this.fireQueued = false;
    this.jumpQueued = false;
    this.joyJumpArmed = true;

    this.bindControls();
    window.addEventListener('resize', () => this.resize(), { passive: true });
  }

  createFxStamps() {
    const bakeGlow = (size, stops) => {
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const g = c.getContext('2d');
      const half = size * 0.5;
      const grad = g.createRadialGradient(half, half, 1, half, half, half);
      stops.forEach(([off, col]) => grad.addColorStop(off, col));
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);
      return c;
    };

    return {
      flame: bakeGlow(64, [
        [0, 'rgba(255, 252, 222, 0.95)'],
        [0.36, 'rgba(255, 165, 24, 0.78)'],
        [0.72, 'rgba(230, 48, 0, 0.34)'],
        [1, 'rgba(180, 10, 0, 0)']
      ]),
      redOrb: bakeGlow(48, [
        [0, 'rgba(255, 255, 255, 1)'],
        [0.34, 'rgba(255, 76, 86, 0.92)'],
        [0.68, 'rgba(235, 18, 42, 0.45)'],
        [1, 'rgba(180, 0, 20, 0)']
      ]),
      cyanOrb: bakeGlow(48, [
        [0, 'rgba(255, 255, 255, 1)'],
        [0.34, 'rgba(128, 244, 255, 0.92)'],
        [0.68, 'rgba(24, 185, 255, 0.45)'],
        [1, 'rgba(0, 110, 220, 0)']
      ]),
      bossOrb: bakeGlow(64, [
        [0, 'rgba(255, 255, 250, 1)'],
        [0.28, 'rgba(255, 214, 102, 0.95)'],
        [0.58, 'rgba(255, 42, 54, 0.72)'],
        [0.84, 'rgba(195, 10, 36, 0.28)'],
        [1, 'rgba(140, 0, 24, 0)']
      ])
    };
  }

  loadImage(src) {
    const img = new Image();
    img.src = src;
    return img;
  }

  extractPortraitDataUrl(img, frame) {
    if (!img || !frame) return '';
    const c = document.createElement('canvas');
    c.width = frame.w;
    c.height = frame.h;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(img, frame.x, frame.y, frame.w, frame.h, 0, 0, frame.w, frame.h);
    return c.toDataURL();
  }

  getPortraitHtml(who) {
    if (who === 'ben') {
      return this.portraits.ben
        ? `<img src="${this.portraits.ben}" alt="Ben 10">`
        : '<span style="font-weight:900;color:#a4ff00;">BEN</span>';
    }
    return this.portraits.chama
      ? `<img src="${this.portraits.chama}" alt="Chama">`
      : '<span style="font-weight:900;color:#ffcf24;">CHAMA</span>';
  }

  resize() {
    if (!this.canvas || !this.ctx) return;
    // Cap em 1.5x reduz drasticamente o fill-rate em celulares 3x DPR mantendo Pixel Art 100% nítido!
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isPortraitMobile = this.width < 680 && this.height > this.width;
    const isLandscapeMobile = this.height < 480 && this.width > this.height;
    this.groundY = Math.round(this.height - (isPortraitMobile ? 168 : isLandscapeMobile ? 84 : 114));

    if (this.cam && this.cam.targetZoom <= 1.05) {
      this.cam.targetX = this.width * 0.5;
      this.cam.targetY = this.height * 0.5;
      this.cam.focusX = this.width * 0.5;
      this.cam.focusY = this.height * 0.5;
    }
    if (this.player) {
      if (this.player.onGround) this.player.y = this.groundY;
      if (
        this.phase === 'climax_surround_hold' ||
        this.phase === 'supernova_quote' ||
        this.phase === 'detransform_ben' ||
        this.phase === 'victory_dialog'
      ) {
        this.player.x = this.width * 0.5;
      } else {
        this.player.x = Math.max(36, Math.min(this.width - 36, this.player.x));
      }
    }
    if (this.boss && !this.boss.lifted && this.boss.state !== 'falling') {
      this.boss.y = this.groundY - 72;
      this.boss.x = Math.max(85, Math.min(this.width - 85, this.boss.x));
    }
  }

  start(difficultyId = 'heroi') {
    this.difficultyId = DIFF_CONFIG[difficultyId] ? difficultyId : 'heroi';
    this.cfg = DIFF_CONFIG[this.difficultyId];
    this.runToken += 1;
    this.introSkipped = false;
    this.resize();

    document.body.classList.add('in-game');
    this.screenEl?.classList.add('is-active');
    this.screenEl?.classList.remove(
      'is-cutscene',
      'is-supernova-cinematic',
      'is-supernova-ready',
      'is-flight-mode',
      'is-tornado-mode'
    );
    this.pauseOverlay?.classList.remove('is-open');
    this.resultOverlay?.classList.remove('is-open');
    this.bossHudEl?.classList.remove('is-visible');
    this.btnSupernova?.classList.remove('is-ready', 'is-charging');

    this.resetWorld();
    this.running = true;
    this.paused = false;
    this.lastTs = performance.now();

    if (this.rafId) window.cancelAnimationFrame(this.rafId);
    const loop = (ts) => {
      if (!this.running) return;
      this.rafId = window.requestAnimationFrame(loop);
      const rawDt = Math.min((ts - this.lastTs) / 1000, 0.05);
      this.lastTs = ts;
      if (!this.paused) {
        this.update(rawDt);
      }
      this.render();
    };
    this.rafId = window.requestAnimationFrame(loop);

    this.runIntroSequence(this.runToken);
  }

  stop() {
    this.running = false;
    this.paused = false;
    this.runToken += 1;
    gameAudio.stopBgm();
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.dialog.hide();
    document.body.classList.remove('in-game');
    this.screenEl?.classList.remove(
      'is-active',
      'is-cutscene',
      'is-supernova-cinematic',
      'is-supernova-ready',
      'is-flight-mode',
      'is-tornado-mode'
    );
    this.skipIntroBtn?.classList.remove('is-visible');
    this.bossHudEl?.classList.remove('is-visible');
    this.btnSupernova?.classList.remove('is-ready', 'is-charging');
    this.pauseOverlay?.classList.remove('is-open');
    this.resultOverlay?.classList.remove('is-open');
  }

  resetWorld() {
    this.phase = 'intro_walk';
    this.time = 0;
    this.scrollX = 0;
    this.score = 0;
    this.killsTotal = 0;
    this.actKills = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.hitStopTimer = 0;
    this.spawnTimer = 0;
    this.meteorTimer = 1.9;
    this.jetSoundTimer = 0;
    this.supernovaCharge = 0;
    this.supernovaSoundTick = 0;
    this.supernovaBlastRadius = 0;
    this.supernovaBlastAlpha = 0;
    this.tornadoCharge = 0;
    this.tornadoIntensity = 0;
    this.tornadoFuelBlast = 0;
    this.fireQueued = false;
    this.jumpQueued = false;
    this.joyJumpArmed = true;
    this.detransformPulse = 0;
    this.flashAlpha = 0;
    this.flashColor = '#a4ff00';
    this.variantCursor = 0;
    this.spawnSideToggle = 1;
    this.groundSpawnCount = 0;
    this.flightSpawnCount = 0;
    this.shownShieldTip = false;
    this.implosionRadius = 0;
    this.boss = null;

    this.cam = {
      zoom: 1,
      targetZoom: 1,
      focusX: this.width * 0.5,
      focusY: this.height * 0.5,
      targetX: this.width * 0.5,
      targetY: this.height * 0.5,
      shake: 0
    };

    this.player = {
      form: 'ben',
      x: -40,
      y: this.groundY,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: true,
      jumpsUsed: 0,
      doubleJumpFxTimer: 0,
      hp: 100,
      maxHp: 100,
      invuln: 0,
      dashTimer: 0,
      dashCooldown: 0,
      anim: 'walk',
      frameIdx: 0,
      animTimer: 0,
      attackTimer: 0,
      fireCooldown: 0,
      jetActive: false,
      jetFuel: 100,
      jetOverheated: false,
      jetRechargeDelay: 0
    };

    this.enemies = [];
    this.projectiles = [];
    this.enemyShots = [];
    this.bossWaves = [];
    this.particles = [];
    this.meteors = [];
    this.shockwaves = [];
    this.debris = [];
    this.popTexts = [];
    this.healOrbs = [];

    if (this.btnJumpLabel) this.btnJumpLabel.textContent = 'Pular';
    this.updateHoldButtonProgress(0, 'SEGURE');
    this.updateHUD();
  }

  isAliveRun(token) {
    return this.running && this.runToken === token;
  }

  nextDroneVariant() {
    const v = DRONE_VARIANTS[this.variantCursor % DRONE_VARIANTS.length];
    this.variantCursor += 1;
    return v;
  }

  /* ========================================================================
     1) INTRO DO BEN + TRANSFORMAÇÃO (com botão Pular Intro para rejogadas!)
     ======================================================================== */
  skipIntroNow() {
    if (!this.running || (this.phase !== 'intro_walk' && this.phase !== 'transform_closeup')) return;
    this.introSkipped = true;
    this.runToken += 1;
    this.dialog.hide();
    this.skipIntroBtn?.classList.remove('is-visible');
    this.screenEl?.classList.remove('is-cutscene');

    this.player.form = 'chama';
    this.player.x = Math.min(200, this.width * 0.28);
    this.player.y = this.groundY;
    this.player.onGround = true;
    this.player.anim = 'stand';
    this.player.facing = 1;
    this.cam.zoom = 1;
    this.cam.targetZoom = 1;
    this.cam.focusX = this.width * 0.5;
    this.cam.focusY = this.height * 0.5;
    this.cam.targetX = this.width * 0.5;
    this.cam.targetY = this.height * 0.5;

    if (this.enemies.length === 0) this.spawnIntroDrones();
    this.enemies.forEach((e, i) => {
      e.x = Math.min(this.width - 70, this.width * 0.65 + i * 74);
    });
    audio.playSlapConfirm();
    this.startAct1();
  }

  async runIntroSequence(token) {
    this.screenEl?.classList.add('is-cutscene');
    this.skipIntroBtn?.classList.add('is-visible');
    this.phase = 'intro_walk';

    await this.wait(1650);
    if (!this.isAliveRun(token)) return;

    this.player.anim = 'point';
    this.player.frameIdx = 0;
    this.spawnIntroDrones();
    await this.wait(480);
    if (!this.isAliveRun(token)) return;

    await this.dialog.show({
      speaker: 'BEN TENNYSON',
      theme: 'ben',
      portraitHtml: this.getPortraitHtml('ben'),
      text: 'Parece que esse é um trabalho para o grande Ben Tennyson!',
      autoMs: 2500
    });
    if (!this.isAliveRun(token)) return;

    await this.dialog.show({
      speaker: 'BEN TENNYSON',
      theme: 'ben',
      portraitHtml: this.getPortraitHtml('ben'),
      text: 'Tá na hora do herói!',
      autoMs: 1900
    });
    if (!this.isAliveRun(token)) return;

    // CLOSE-UP DRAMÁTICO NO BEN BATENDO NO OMNITRIX!
    this.phase = 'transform_closeup';
    this.player.anim = 'transform';
    this.player.frameIdx = 0;
    this.cam.targetZoom = this.width < 600 ? 2.2 : 2.6;
    this.cam.targetX = this.player.x;
    this.cam.targetY = this.player.y - 44;

    const frameDurations = [220, 200, 220, 300, 350, 160, 150, 220];
    for (let i = 0; i < BEN_ATLAS.transform.length; i += 1) {
      if (!this.isAliveRun(token)) return;
      this.player.frameIdx = i;
      if (i === 3) {
        audio.playOmnitrixTwistForward();
        this.spawnRing(this.player.x + 8, this.player.y - 36, '#a4ff00', 12, 95);
      }
      if (i === 6) {
        audio.playSlapConfirm();
        this.cam.shake = 18;
        this.spawnRing(this.player.x + 6, this.player.y - 36, '#a4ff00', 18, 270);
        this.spawnBurst(this.player.x + 6, this.player.y - 36, '#a4ff00', 32);
        this.flashColor = '#a4ff00';
        this.flashAlpha = 0.98;
      }
      await this.wait(frameDurations[i] || 190);
    }
    if (!this.isAliveRun(token)) return;

    this.player.form = 'chama';
    this.player.anim = 'stand';
    this.player.frameIdx = 0;
    this.flashColor = '#ffcf24';
    this.flashAlpha = 0.96;
    this.cam.shake = 14;
    this.spawnRing(this.player.x, this.player.y - 34, '#ff7b00', 22, 230);
    this.spawnFireExplosion(this.player.x, this.player.y - 34, 1.3);

    this.cam.targetZoom = 1;
    this.cam.targetX = this.width * 0.5;
    this.cam.targetY = this.height * 0.5;
    await this.wait(560);
    if (!this.isAliveRun(token)) return;

    this.skipIntroBtn?.classList.remove('is-visible');
    this.screenEl?.classList.remove('is-cutscene');
    this.startAct1();
  }

  startAct1() {
    this.phase = 'act1_ground';
    this.actKills = 0;
    this.spawnTimer = 0.55;
    this.player.jetFuel = 100;
    this.player.jetOverheated = false;
    this.screenEl?.classList.remove('is-flight-mode');
    if (this.btnJumpLabel) this.btnJumpLabel.textContent = 'Pular';
    gameAudio.startBgm('normal');
    this.showActBanner('Parte 1', 'Floresta em Chamas');
    this.updateHUD();
  }

  /* ========================================================================
     2) DESCANSO 2s -> VOO ("Em chamas!") + DASH EXPLOSIVO
     ======================================================================== */
  async transitionToAct2() {
    const token = this.runToken;
    this.phase = 'act1_clear_rest';
    this.enemies = [];
    this.enemyShots = [];
    this.projectiles = [];
    this.touchHeld.jet = false;
    this.touchHeld.fireball = false;
    this.player.jetActive = false;
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + 20);
    this.updateHUD();

    // 2 segundos de descanso antes da caixa de diálogo!
    await this.wait(2000);
    if (!this.isAliveRun(token)) return;

    this.phase = 'act2_takeoff';
    this.screenEl?.classList.add('is-cutscene');

    gameAudio.playFireball();
    this.player.anim = 'fly_up';
    this.player.frameIdx = 0;
    this.cam.shake = 10;
    this.spawnFireExplosion(this.player.x, this.player.y - 6, 1.15);

    await this.dialog.show({
      speaker: 'CHAMA',
      theme: 'chama',
      portraitHtml: this.getPortraitHtml('chama'),
      text: 'Em chamas!',
      autoMs: 1750
    });
    if (!this.isAliveRun(token)) return;

    await this.wait(420);
    if (!this.isAliveRun(token)) return;

    this.screenEl?.classList.remove('is-cutscene');
    this.screenEl?.classList.add('is-flight-mode');
    if (this.btnJumpLabel) this.btnJumpLabel.textContent = 'Dash';

    this.phase = 'act2_flight';
    this.actKills = 0;
    this.player.onGround = false;
    this.player.x = Math.max(70, this.width * 0.2);
    this.player.y = this.height * 0.44;
    this.player.facing = 1;
    this.player.anim = 'fly_horiz';
    this.spawnTimer = 0.55;
    gameAudio.setBgmIntensity('flight');
    this.showActBanner('Parte 2', 'Voo Incandescente');
    this.updateHUD();
  }

  /* ========================================================================
     3) DESCANSO 2s -> POUSO -> 8 DRONES CHEGANDO DEVAGAR -> BOTÃO DE FOGO SUPERNOVA
     ======================================================================== */
  async transitionToSurroundClimax() {
    const token = this.runToken;
    this.phase = 'act2_clear_rest';
    this.enemies = [];
    this.enemyShots = [];
    this.projectiles = [];
    this.meteors = [];
    this.touchHeld.jet = false;
    this.touchHeld.fireball = false;
    this.touchHeld.jump = false;
    this.player.jetActive = false;
    this.updateHUD();

    // 2 segundos de descanso no céu antes de pousar!
    await this.wait(2000);
    if (!this.isAliveRun(token)) return;

    this.phase = 'climax_landing';
    this.screenEl?.classList.remove('is-flight-mode');
    if (this.btnJumpLabel) this.btnJumpLabel.textContent = 'Pular';
    this.screenEl?.classList.add('is-cutscene');

    this.player.anim = 'fall';
    this.player.facing = 1;
    this.player.x = this.width * 0.5;
    this.player.y = Math.min(this.player.y, this.height * 0.2);

    await this.wait(650);
    if (!this.isAliveRun(token)) return;

    this.player.y = this.groundY;
    this.player.onGround = true;
    this.player.anim = 'stand';
    this.cam.shake = 16;
    audio.playSlapConfirm();
    this.spawnRing(this.player.x, this.groundY, '#ff7b00', 18, 220);
    this.spawnFireExplosion(this.player.x, this.groundY - 10, 1.35);

    // Drones chegam e circulam ao redor do Chama DEVAGAR para dar tempo de apreciar!
    this.spawnOrbitingSurroundDrones();
    await this.wait(1950);
    if (!this.isAliveRun(token)) return;

    this.screenEl?.classList.remove('is-cutscene', 'is-tornado-mode');
    this.screenEl?.classList.add('is-supernova-ready');
    this.btnSupernova?.classList.add('is-ready');
    if (this.supernovaHintEl) this.supernovaHintEl.textContent = 'Segure para carregar a Supernova!';
    this.phase = 'climax_surround_hold';
    this.supernovaCharge = 0;
    this.updateHoldButtonProgress(0, 'SEGURE');
    this.showActBanner('Ato Final', 'Cerco dos Robôs');
    this.updateHUD();
  }

  /* ========================================================================
     4) SUPERNOVA (CLOSE-UP + 2s AUTO-CLOSE + EXPLOSÃO) -> ENTRADA DO BOSS!
     ======================================================================== */
  async triggerSupernovaClimax() {
    const token = this.runToken;
    this.phase = 'supernova_quote';
    this.touchHeld.supernova = false;
    this.keys.Space = false;
    this.btnSupernova?.classList.remove('is-ready', 'is-charging');
    this.screenEl?.classList.remove('is-supernova-ready');
    this.screenEl?.classList.add('is-cutscene', 'is-supernova-cinematic');
    gameAudio.stopBgm();

    this.player.anim = 'supernova';
    this.player.frameIdx = 4;
    this.cam.targetZoom = this.width < 600 ? 2.55 : 3.05;
    this.cam.targetX = this.player.x;
    this.cam.targetY = this.player.y - 46;
    this.cam.shake = 10;

    await this.wait(260);
    if (!this.isAliveRun(token)) return;

    // Caixa da Supernova sai SOZINHA em 2 segundos!
    await this.dialog.show({
      speaker: 'CHAMA',
      theme: 'supernova',
      portraitHtml: this.getPortraitHtml('chama'),
      text: 'Eu não posso evitar. Eu sou quente.',
      totalAutoMs: 2000,
      allowTap: false
    });
    if (!this.isAliveRun(token)) return;

    // IMPLOSÃO SOLAR
    this.phase = 'supernova_implode';
    this.implosionRadius = 190;
    this.cam.targetZoom = this.width < 600 ? 2.85 : 3.35;
    this.cam.shake = 18;
    gameAudio.playSupernovaBlast();

    await this.wait(145);
    if (!this.isAliveRun(token)) return;

    // DETONAÇÃO SUPERNOVA!
    this.phase = 'supernova_blast';
    this.player.frameIdx = 5;
    this.cam.targetZoom = 1;
    this.cam.targetX = this.width * 0.5;
    this.cam.targetY = this.height * 0.5;
    this.cam.shake = 40;
    this.flashColor = '#fffdf0';
    this.flashAlpha = 1;
    this.supernovaBlastRadius = 26;
    this.supernovaBlastAlpha = 1;

    const maxR = Math.max(this.width, this.height) * 1.45;
    this.spawnRing(this.player.x, this.player.y - 38, '#ffffff', 28, maxR);
    this.spawnRing(this.player.x, this.player.y - 38, '#ffe666', 20, maxR * 0.94);
    this.spawnRing(this.player.x, this.player.y - 38, '#ff7300', 12, maxR * 0.82);
    this.spawnRing(this.player.x, this.player.y - 38, '#ff2600', 8, maxR * 0.68);
    this.spawnFireExplosion(this.player.x, this.player.y - 38, 4.2);

    window.setTimeout(() => {
      if (!this.isAliveRun(token)) return;
      this.spawnRing(this.player.x, this.player.y - 38, '#fff4b8', 40, maxR * 1.1);
      this.spawnFireExplosion(this.player.x, this.player.y - 38, 2.6);
    }, 240);

    const doomed = [...this.enemies];
    this.enemies = [];
    this.enemyShots = [];

    doomed.forEach((e, idx) => {
      window.setTimeout(() => {
        if (!this.isAliveRun(token)) return;
        this.spawnFireExplosion(e.x, e.y, 1.55);
        this.spawnDroneDebris(e.x, e.y, this.player.x, this.player.y - 38);
        this.spawnRing(e.x, e.y, '#ffe066', 8, 110);
        if (idx % 2 === 0) gameAudio.playRobotExplode();
        this.addScore(180);
        this.killsTotal += 1;
      }, idx * 55);
    });

    await this.wait(1750);
    if (!this.isAliveRun(token)) return;

    // CHEGADA SURPRESA DO BOSS FINAL: CAI DO CÉU EM TRANSPORT MODE -> TRANSFORMA EM ATTACK MODE!
    this.startBossIntro(token);
  }

  /* ========================================================================
     5) BOSS FINAL: ROBÔ GIGANTE DE VILGAX (TRANSPORT MODE -> ATTACK MODE) + FURACÃO!
     ======================================================================== */
  async startBossIntro(token) {
    this.phase = 'boss_intro';
    this.screenEl?.classList.remove('is-supernova-cinematic');
    // Mantém Chama onde está (centro) e define alvo para recuar caminhando suavemente (sem teleporte!)
    this.player.bossIntroTargetX = Math.max(76, this.width * 0.24);
    this.player.y = this.groundY;
    this.player.onGround = true;
    this.player.facing = 1;
    this.player.anim = 'walk';
    this.player.jetFuel = 100;
    this.player.jetOverheated = false;
    this.bossWaves = [];
    // Cura um pouco para o duelo final contra o Boss ser justo e empolgante
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + 25);

    this.boss = {
      x: Math.min(this.width - 84, this.width * 0.76),
      y: -140,
      targetY: this.groundY - 72,
      facing: -1,
      hp: this.cfg.bossMaxHp,
      maxHp: this.cfg.bossMaxHp,
      mode: 'transport', // 'transport' | 'unfold' | 'attack'
      unfoldT: 0,
      state: 'falling', // 'falling' | 'landed_pod' | 'unfolding' | 'combat' | 'staggered' | 'tornado_lifted'
      actionTimer: 1.5,
      laserTelegraph: 0,
      laserActive: 0,
      slamPhase: 'none', // 'none' | 'charge' | 'leap_up' | 'slam_down' | 'recover'
      slamTimer: 0,
      slamTargetX: this.width * 0.5,
      shieldActive: false,
      shieldHp: 0,
      shieldMaxHp: 68,
      shieldTimer: 0,
      shieldFlash: 0,
      hitFlash: 0,
      healDropped: false,
      lifted: false,
      walkIdx: 0,
      walkTimer: 0,
      rot: 0
    };

    // 1) Cai do céu em TRANSPORT MODE como meteoro blindado!
    await this.wait(680);
    if (!this.isAliveRun(token)) return;

    // 2) Impacto sísmico na clareira em Transport Mode!
    this.boss.y = this.boss.targetY;
    this.boss.state = 'landed_pod';
    this.cam.shake = 28;
    gameAudio.playBossStomp();
    this.spawnRing(this.boss.x, this.groundY, '#ff6a00', 22, 240);
    this.spawnRing(this.boss.x, this.groundY, '#ff2436', 14, 175);
    this.spawnFireExplosion(this.boss.x, this.groundY - 8, 1.85);

    // Breve pausa para ver a cápsula Transport Mode cravada no chão
    await this.wait(520);
    if (!this.isAliveRun(token)) return;

    // 3) Transformação: Transport Mode -> Attack Mode (pixel-art morph!)
    this.boss.mode = 'unfold';
    this.boss.state = 'unfolding';
    this.boss.unfoldT = 0;
    audio.playOmnitrixTwistForward();
    this.spawnBurst(this.boss.x, this.boss.y, '#ff9900', 20);

    await this.wait(1150);
    if (!this.isAliveRun(token)) return;

    // Trava no Attack Mode completo com pisão metálico!
    this.boss.mode = 'attack';
    this.boss.unfoldT = 1;
    this.cam.shake = 14;
    gameAudio.playBossStomp();
    this.spawnRing(this.boss.x, this.boss.y, '#ff2436', 18, 145);

    await this.wait(280);
    if (!this.isAliveRun(token)) return;

    await this.dialog.show({
      speaker: 'CHAMA',
      theme: 'chama',
      portraitHtml: this.getPortraitHtml('chama'),
      text: 'Achou mesmo que acabou? Ainda tenho fogo de sobra!',
      autoMs: 2000
    });
    if (!this.isAliveRun(token)) return;

    this.screenEl?.classList.remove('is-cutscene');
    this.bossHudEl?.classList.add('is-visible');
    this.boss.state = 'combat';
    this.boss.shieldMaxHp = 64;
    this.boss.shieldHp = 64;
    this.boss.shieldActive = true;
    this.boss.shield1Used = true;
    this.boss.shield2Used = false;
    this.boss.shieldTimer = 18;
    this.boss.actionTimer = 1.1;
    this.spawnRing(this.boss.x, this.boss.y - 4, '#6af6ff', 22, 118);
    this.phase = 'boss_fight';
    gameAudio.startBgm('boss');
    this.updateHUD();
  }

  async enterBossTornadoFinisher() {
    if (!this.boss || this.phase === 'boss_tornado_hold' || this.phase === 'boss_tornado_blast') return;
    this.phase = 'boss_tornado_hold';
    this.boss.state = 'staggered';
    this.boss.mode = 'attack';
    this.boss.slamPhase = 'none';
    this.boss.shieldActive = false;
    this.boss.shieldHp = 0;
    this.boss.laserTelegraph = 0;
    this.boss.laserActive = 0;
    this.enemyShots = [];
    this.bossWaves = [];
    this.projectiles = [];
    this.touchHeld.jet = false;
    this.touchHeld.fireball = false;
    this.touchHeld.jump = false;
    this.player.jetActive = false;

    this.cam.shake = 14;
    gameAudio.playRobotExplode();
    this.spawnFireExplosion(this.boss.x, this.boss.y, 1.3);

    // Move o Boss atordoado para o centro-direita e prepara o botão do FURACÃO DE FOGO!
    this.tornadoCharge = 0;
    this.tornadoIntensity = 0;
    this.tornadoFuelBlast = 0;
    this.screenEl?.classList.add('is-supernova-ready', 'is-tornado-mode');
    this.btnSupernova?.classList.add('is-ready');
    if (this.supernovaHintEl) this.supernovaHintEl.textContent = 'Segure para liberar o Furacão de Fogo!';
    this.updateHoldButtonProgress(0, 'FURACÃO');
    this.updateHUD();
  }

  async triggerFireTornadoFinisher() {
    const token = this.runToken;
    this.phase = 'boss_tornado_blast';
    this.touchHeld.supernova = false;
    this.keys.Space = false;
    this.btnSupernova?.classList.remove('is-ready', 'is-charging');
    this.screenEl?.classList.remove('is-supernova-ready', 'is-tornado-mode');
    this.screenEl?.classList.add('is-cutscene', 'is-supernova-cinematic');
    this.bossHudEl?.classList.remove('is-visible');
    gameAudio.stopBgm();

    if (this.boss) {
      this.boss.state = 'tornado_lifted';
      this.boss.lifted = true;
    }

    this.player.anim = 'supernova';
    this.player.frameIdx = 4;
    this.tornadoIntensity = 1.25;
    // EXPLOSÃO VERTICAL DE COMBUSTÍVEL disparando do chão para alimentar o Furacão!
    this.tornadoFuelBlast = 1.0;
    this.flashColor = '#fff4b8';
    this.flashAlpha = 0.65;
    this.cam.shake = 32;
    gameAudio.playFireTornado();
    this.spawnFireExplosion(this.width * 0.5, this.groundY - 10, 2.4);
    this.spawnRing(this.width * 0.5, this.groundY, '#fff299', 20, 220);

    // Furacão de Fogo + explosões verticais de combustível erguem e trituram o Boss por 1,65s!
    for (let k = 0; k < 6; k += 1) {
      if (!this.isAliveRun(token)) return;
      if (k === 2 || k === 4) {
        // Novo pulso vertical de explosão alimentando o furacão!
        this.tornadoFuelBlast = 0.9;
        this.spawnFireExplosion(this.width * 0.5, this.groundY - 12, 1.8);
      }
      if (this.boss) {
        this.spawnRing(this.boss.x, this.boss.y, k % 2 === 0 ? '#fff299' : '#ff7b00', 18, 185);
        this.spawnFireExplosion(this.boss.x, this.boss.y, 1.35);
      }
      await this.wait(265);
    }
    if (!this.isAliveRun(token)) return;

    // DETONAÇÃO COLOSSAL DO BOSS NO TOPO DO FURACÃO!
    if (this.boss) {
      const bx = this.boss.x;
      const by = this.boss.y;
      this.flashColor = '#fff6cc';
      this.flashAlpha = 0.98;
      this.cam.shake = 38;
      gameAudio.playSupernovaBlast();
      this.spawnFireExplosion(bx, by, 4.2);
      this.spawnRing(bx, by, '#ffffff', 22, Math.max(this.width, this.height) * 0.95);
      this.spawnRing(bx, by, '#ffe066', 16, Math.max(this.width, this.height) * 0.8);
      this.spawnRing(bx, by, '#ff6200', 10, Math.max(this.width, this.height) * 0.65);
      for (let d = 0; d < 5; d += 1) {
        this.spawnDroneDebris(bx, by, bx, by);
      }
      this.addScore(1000);
      this.killsTotal += 1;
      this.boss = null;
    }

    await this.wait(1150);
    if (!this.isAliveRun(token)) return;

    // VOLTA À FORMA HUMANA (BEN TENNYSON)!
    this.phase = 'detransform_ben';
    this.tornadoIntensity = 0;
    this.screenEl?.classList.remove('is-supernova-cinematic');
    this.player.x = this.width * 0.5;
    this.player.y = this.groundY;
    this.player.onGround = true;
    this.cam.targetZoom = this.width < 600 ? 1.55 : 1.75;
    this.cam.targetX = this.player.x;
    this.cam.targetY = this.player.y - 42;
    this.detransformPulse = 1;

    gameAudio.playOmnitrixTimeout();
    for (let b = 0; b < 3; b += 1) {
      if (!this.isAliveRun(token)) return;
      this.spawnRing(this.player.x, this.player.y - 38, '#ff2436', 8, 78);
      await this.wait(185);
    }
    if (!this.isAliveRun(token)) return;

    this.flashColor = '#ff3b4a';
    this.flashAlpha = 0.94;
    this.cam.shake = 10;
    this.spawnRing(this.player.x, this.player.y - 38, '#ff2436', 18, 220);
    this.spawnBurst(this.player.x, this.player.y - 38, '#ff6b78', 24);
    this.player.form = 'ben';
    this.player.anim = 'point';
    this.player.frameIdx = 0;
    this.player.facing = 1;
    this.detransformPulse = 0;

    await this.wait(580);
    if (!this.isAliveRun(token)) return;

    // FALA FINAL DO BEN!
    this.phase = 'victory_dialog';
    this.cam.targetZoom = 1.25;

    await this.dialog.show({
      speaker: 'BEN TENNYSON',
      theme: 'ben',
      portraitHtml: this.getPortraitHtml('ben'),
      text: 'É, eu mereço um bom descanso depois dessa!',
      autoMs: 2400,
      allowTap: true
    });
    if (!this.isAliveRun(token)) return;

    this.showResultOverlay(true);
  }

  /* ========================================================================
     SPAWNERS & COMPORTAMENTOS ÚNICOS DAS 5 VARIANTES + ORBES DE CURA
     ======================================================================== */
  spawnIntroDrones() {
    const baseY = this.groundY - 64;
    const variants = ['standard', 'cannon'];
    for (let i = 0; i < 2; i += 1) {
      const maxHp = 26 * this.cfg.enemyHpScale;
      this.enemies.push({
        variant: variants[i],
        x: this.width + 60 + i * 95,
        y: baseY - i * 18,
        targetX: Math.min(this.width - 70, this.width * 0.65 + i * 74),
        vx: 0,
        vy: 0,
        facing: -1,
        slotIdx: i,
        scale: 1.0,
        hp: maxHp,
        maxHp,
        fireTimer: this.cfg.enemyFireRate * (0.9 + i * 0.45),
        specialTimer: 2.6 + i,
        dashTimer: 0,
        dashDir: -1,
        telegraph: 0,
        hitFlash: 0,
        shieldFlash: 0,
        jetOnly: false,
        phase: Math.random() * Math.PI * 2,
        isOrbiting: false
      });
    }
  }

  spawnAct1Enemy(forceFromRight = null, extraOffsetX = 0) {
    if (forceFromRight === null) {
      this.spawnSideToggle *= -1;
    }
    this.groundSpawnCount += 1;
    const fromRight = forceFromRight !== null ? forceFromRight : this.spawnSideToggle > 0;
    const variant = this.nextDroneVariant();
    const jetOnly = this.groundSpawnCount % 3 === 0;
    const isTough = jetOnly || variant === 'cannon' || variant === 'drill';
    const maxHp = (jetOnly ? 32 : isTough ? 34 : 24) * this.cfg.enemyHpScale;

    const usedSlots = new Set(this.enemies.map((e) => e.slotIdx));
    const slotIdx = [0, 1, 2, 3].find((s) => !usedSlots.has(s)) ?? (this.variantCursor % 4);

    // Alguns drones ficam mais altos no ar (precisa pular / dar pulo duplo para acertar!)
    const highHover = !jetOnly && (this.groundSpawnCount % 4 === 2);
    // Outros vêm de cima rodeando em curva de um lado para o outro e descendo!
    const swoop = this.groundSpawnCount >= 2 && (this.groundSpawnCount % 5 === 2 || this.groundSpawnCount % 5 === 4);

    const settleY = this.groundY - (highHover ? 132 + (slotIdx % 2) * 24 : 48 + (slotIdx % 2) * 24);
    const startX = fromRight ? this.width + 52 + extraOffsetX : -52 - extraOffsetX;
    const startY = swoop ? 68 + (slotIdx % 2) * 34 : settleY;

    // Pontos de controle da curva de rodeio aéreo (entra alto de um lado, faz curva indo ao lado oposto e desce!)
    const swP0x = startX;
    const swP0y = startY;
    const swP1x = fromRight ? this.width * 0.56 : this.width * 0.44;
    const swP1y = Math.max(58, startY - 26);
    const swP2x = fromRight ? this.width * 0.16 : this.width * 0.84;
    const swP2y = Math.min(settleY - 28, this.groundY * 0.46);
    const swP3x = fromRight
      ? Math.max(72, Math.min(this.width * 0.34, this.player.x - 90))
      : Math.min(this.width - 72, Math.max(this.width * 0.66, this.player.x + 90));
    const swP3y = settleY;

    this.enemies.push({
      variant,
      x: startX,
      y: startY,
      vx: 0,
      vy: 0,
      facing: fromRight ? -1 : 1,
      slotIdx,
      scale: isTough ? 1.06 : 0.96,
      hp: maxHp,
      maxHp,
      fireTimer: this.cfg.enemyFireRate * (0.95 + Math.random() * 0.6),
      specialTimer: 2.2 + Math.random() * 1.4,
      dashTimer: 0,
      dashDir: fromRight ? -1 : 1,
      telegraph: 0,
      hitFlash: 0,
      shieldFlash: 0,
      jetOnly,
      highHover,
      swoop,
      swoopT: 0,
      swoopDur: 1.65 + Math.random() * 0.35,
      swP0x,
      swP0y,
      swP1x,
      swP1y,
      swP2x,
      swP2y,
      swP3x,
      swP3y,
      phase: Math.random() * Math.PI * 2,
      isOrbiting: false
    });
  }

  spawnAct2Enemy() {
    this.flightSpawnCount += 1;
    const variant = this.nextDroneVariant();
    // Parte do voo: a cada 3 drones (a partir do 3º), surge um blindado cinético que SÓ morre com o DASH!
    const dashOnly = this.flightSpawnCount >= 3 && this.flightSpawnCount % 3 === 0;
    const isTough = dashOnly || variant === 'cannon' || variant === 'drill';
    const maxHp = (isTough ? 30 : 20) * this.cfg.enemyHpScale;
    const minY = 98;
    const maxY = Math.max(minY + 120, this.groundY - 42);

    const lanes = [
      minY + (maxY - minY) * 0.16,
      minY + (maxY - minY) * 0.5,
      minY + (maxY - minY) * 0.84
    ];
    let bestLaneY = lanes[this.variantCursor % lanes.length];
    let bestScore = -Infinity;
    lanes.forEach((ly) => {
      let minDistToExisting = 9999;
      this.enemies.forEach((e) => {
        if (e.x > this.width * 0.45) {
          const d = Math.hypot(this.width + 52 - e.x, ly - e.y);
          if (d < minDistToExisting) minDistToExisting = d;
        }
      });
      if (minDistToExisting > bestScore) {
        bestScore = minDistToExisting;
        bestLaneY = ly;
      }
    });

    this.enemies.push({
      variant,
      x: this.width + 56,
      y: bestLaneY + (Math.random() - 0.5) * 16,
      vx: -(dashOnly ? 102 : variant === 'blade' ? 148 : 114 + Math.random() * 42) * this.cfg.enemySpeed,
      vy: 0,
      facing: -1,
      scale: dashOnly ? 1.08 : isTough ? 1.05 : 0.95,
      hp: maxHp,
      maxHp,
      fireTimer: this.cfg.enemyFireRate * (0.85 + Math.random() * 0.55),
      telegraph: 0,
      hitFlash: 0,
      shieldFlash: 0,
      jetOnly: false,
      dashOnly,
      phase: Math.random() * Math.PI * 2,
      isOrbiting: false
    });
  }

  spawnOrbitingSurroundDrones() {
    const count = 8;
    const cx = this.player.x;
    const cy = this.player.y - 44;
    const orbitRx = Math.min(185, Math.max(115, this.width * 0.34));
    const orbitRy = Math.min(72, Math.max(46, this.height * 0.1));

    for (let i = 0; i < count; i += 1) {
      const ang = (i / count) * Math.PI * 2;
      const spawnR = Math.max(this.width, this.height) * 0.72;
      this.enemies.push({
        variant: DRONE_VARIANTS[i % DRONE_VARIANTS.length],
        x: cx + Math.cos(ang) * spawnR,
        y: cy + Math.sin(ang) * spawnR * 0.48 - 90,
        orbitAngle: ang,
        orbitRx,
        orbitRy,
        orbitSpeed: 0.62,
        orbitPull: 0,
        depth: 0,
        facing: -1,
        scale: 1,
        hp: 999,
        maxHp: 999,
        fireTimer: 999,
        telegraph: 0,
        hitFlash: 0,
        shieldFlash: 0,
        jetOnly: false,
        phase: i * 0.9,
        isOrbiting: true
      });
    }
  }

  spawnHealOrb(x, y) {
    this.healOrbs.push({
      x,
      y,
      vy: -90,
      life: 9.5,
      phase: Math.random() * Math.PI * 2
    });
  }

  /* ========================================================================
     LOOP PRINCIPAL DE ATUALIZAÇÃO (UPDATE)
     ======================================================================== */
  update(dt) {
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      return;
    }

    this.time += dt;

    this.cam.zoom += (this.cam.targetZoom - this.cam.zoom) * Math.min(1, dt * 6.5);
    this.cam.focusX += (this.cam.targetX - this.cam.focusX) * Math.min(1, dt * 6.5);
    this.cam.focusY += (this.cam.targetY - this.cam.focusY) * Math.min(1, dt * 6.5);
    if (this.cam.shake > 0) this.cam.shake = Math.max(0, this.cam.shake - dt * 34);
    if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.85);
    if (this.tornadoFuelBlast > 0) this.tornadoFuelBlast = Math.max(0, this.tornadoFuelBlast - dt * 1.75);

    // Fases cinematográficas & descansos
    if (this.phase === 'act2_flight' || this.phase === 'act2_clear_rest') {
      this.scrollX += dt * (this.phase === 'act2_clear_rest' ? 190 : 255);
      if (this.phase === 'act2_clear_rest') {
        this.player.anim = 'fly_horiz';
        this.spawnFlamePuff(this.player.x - 38, this.player.y + 4, -150, (Math.random() - 0.5) * 35, 0.8);
      }
    } else if (this.phase === 'act1_clear_rest') {
      this.player.vy += 1260 * dt;
      this.player.y = Math.min(this.groundY, this.player.y + this.player.vy * dt);
      if (this.player.y >= this.groundY) {
        this.player.y = this.groundY;
        this.player.vy = 0;
        this.player.onGround = true;
        this.player.anim = 'stand';
      }
    } else if (this.phase === 'act2_takeoff') {
      this.scrollX += dt * 140;
      this.player.y = Math.max(this.height * 0.36, this.player.y - dt * 195);
      this.player.x = Math.min(this.width * 0.28, this.player.x + dt * 95);
      this.spawnFlamePuff(this.player.x - 10, this.player.y + 8, -40, 120, 1.1);
    } else if (this.phase === 'climax_landing') {
      this.player.y = Math.min(this.groundY, this.player.y + dt * 430);
    } else if (this.phase === 'boss_intro' && this.boss) {
      // Chama recua caminhando suavemente do centro para a esquerda enquanto o Boss cai (sem teleporte!)
      const targetX = this.player.bossIntroTargetX ?? Math.max(76, this.width * 0.24);
      const dxIntro = targetX - this.player.x;
      if (Math.abs(dxIntro) > 3) {
        const step = Math.sign(dxIntro) * Math.min(Math.abs(dxIntro), 155 * dt);
        this.player.x += step;
        this.player.facing = 1;
        this.player.anim = 'walk';
      } else {
        this.player.x = targetX;
        this.player.facing = 1;
        this.player.anim = 'stand';
      }

      if (this.boss.state === 'falling') {
        this.boss.y = Math.min(this.boss.targetY, this.boss.y + dt * 780);
        if (Math.random() < 0.85) {
          this.spawnFlamePuff(this.boss.x + (Math.random() - 0.5) * 32, this.boss.y - 36, (Math.random() - 0.5) * 55, -180, 1.2);
        }
      } else if (this.boss.state === 'unfolding') {
        this.boss.unfoldT = Math.min(1, this.boss.unfoldT + dt / 1.12);
        if (Math.random() < 0.35) {
          this.spawnBurst(this.boss.x + (Math.random() - 0.5) * 44, this.boss.y + (Math.random() - 0.5) * 56, '#ffcf24', 3);
        }
      }
    } else if (this.phase === 'intro_walk') {
      const targetX = Math.min(200, this.width * 0.28);
      if (this.player.x < targetX) {
        this.player.x += dt * 112;
        this.scrollX += dt * 26;
      } else if (this.player.anim === 'walk') {
        this.player.anim = 'idle';
      }
      this.enemies.forEach((e) => {
        if (e.targetX !== undefined) {
          e.x += (e.targetX - e.x) * Math.min(1, dt * 4);
        }
      });
    }

    this.updatePlayerAnimation(dt);

    // Lógica jogável por fase
    if (this.phase === 'act1_ground' || this.phase === 'boss_fight') {
      this.updateGroundGameplay(dt);
      if (this.phase === 'boss_fight') this.updateBossCombat(dt);
    } else if (this.phase === 'act2_flight') {
      this.updateFlightGameplay(dt);
    } else if (
      this.phase === 'climax_landing' ||
      this.phase === 'climax_surround_hold' ||
      this.phase === 'supernova_quote' ||
      this.phase === 'supernova_implode'
    ) {
      this.updateSurroundClimax(dt);
      if (this.phase === 'supernova_implode') {
        this.implosionRadius = Math.max(8, this.implosionRadius - dt * 1250);
      }
    } else if (this.phase === 'supernova_blast') {
      this.supernovaBlastRadius += dt * Math.max(this.width, this.height) * 1.9;
      this.supernovaBlastAlpha = Math.max(0, this.supernovaBlastAlpha - dt * 0.56);
    } else if (this.phase === 'boss_tornado_hold' || this.phase === 'boss_tornado_blast') {
      this.updateBossTornadoClimax(dt);
    }

    // Atualiza projéteis, ondas sísmicas do Boss, orbes de cura e VFX
    this.updateProjectiles(dt);
    this.updateEnemyShots(dt);
    this.updateBossWaves(dt);
    this.updateMeteors(dt);
    this.updateHealOrbs(dt);
    this.updateParticles(dt);
    this.updateDebris(dt);
    this.updateShockwaves(dt);
    this.updatePopTexts(dt);

    // Brasas ambientais da floresta pegando fogo
    if (Math.random() < (this.cfg.meteors ? 0.6 : 0.32)) {
      this.particles.push({
        kind: 'spark',
        x: Math.random() * this.width,
        y: this.height + 8,
        vx: (Math.random() - 0.5) * 42 - (this.phase === 'act2_flight' ? 145 : 0),
        vy: -(45 + Math.random() * 80),
        size: 2 + Math.random() * 3.2,
        life: 1.2 + Math.random() * 1.1,
        maxLife: 2.3,
        color: Math.random() > 0.4 ? '#ff7b00' : '#ffe066'
      });
    }

    this.updateHUD();
  }

  updatePlayerAnimation(dt) {
    if (
      this.phase === 'transform_closeup' ||
      this.phase === 'supernova_quote' ||
      this.phase === 'supernova_implode' ||
      this.phase === 'supernova_blast' ||
      this.phase === 'climax_surround_hold' ||
      this.phase === 'boss_tornado_hold' ||
      this.phase === 'boss_tornado_blast'
    ) {
      return;
    }

    const atlas = this.player.form === 'ben' ? BEN_ATLAS : CHAMA_ATLAS;
    const frames = atlas[this.player.anim] || atlas.stand || atlas.idle;
    if (!frames || frames.length === 0) return;

    const fps =
      this.player.form === 'ben' && this.player.anim === 'walk'
        ? 8.5
        : this.player.anim === 'walk' || this.player.anim === 'fly_horiz'
          ? 12
          : 9;
    this.player.animTimer += dt;
    if (this.player.animTimer >= 1 / fps) {
      this.player.animTimer = 0;
      this.player.frameIdx = (this.player.frameIdx + 1) % frames.length;
    }
  }

  getMoveInput() {
    let mx = 0;
    let my = 0;
    if (this.keys.ArrowLeft || this.keys.KeyA) mx -= 1;
    if (this.keys.ArrowRight || this.keys.KeyD) mx += 1;
    if (this.keys.ArrowUp || this.keys.KeyW) my -= 1;
    if (this.keys.ArrowDown || this.keys.KeyS) my += 1;

    if (this.joy.active) {
      if (Math.abs(this.joy.dx) > 0.14) mx = this.joy.dx;
      if (Math.abs(this.joy.dy) > 0.14) my = this.joy.dy;
    }
    return { mx, my };
  }

  /** Vira automaticamente para o alvo mais próximo quando o jogador ataca parado no celular */
  autoFaceNearestTarget() {
    const p = this.player;
    if (this.boss && this.phase === 'boss_fight') {
      p.facing = this.boss.x >= p.x ? 1 : -1;
      return;
    }
    let nearest = null;
    let bestDist = Infinity;
    for (const e of this.enemies) {
      const d = Math.abs(e.x - p.x);
      if (d < bestDist) {
        bestDist = d;
        nearest = e;
      }
    }
    if (nearest) {
      p.facing = nearest.x >= p.x ? 1 : -1;
    }
  }

  updateGroundGameplay(dt) {
    const p = this.player;
    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
    if (p.fireCooldown > 0) p.fireCooldown = Math.max(0, p.fireCooldown - dt);
    if (p.attackTimer > 0) p.attackTimer = Math.max(0, p.attackTimer - dt);
    if (p.doubleJumpFxTimer > 0) {
      p.doubleJumpFxTimer = Math.max(0, p.doubleJumpFxTimer - dt);
      // Chamas jorrando para baixo dos dois pés durante o impulso do pulo duplo!
      [-9, 9].forEach((fx) => {
        this.spawnFlamePuff(p.x + fx, p.y + 4, (Math.random() - 0.5) * 44, 185 + Math.random() * 110, 0.72);
      });
    }

    const { mx, my } = this.getMoveInput();
    const moveSpeed = 285;
    p.vx = mx * moveSpeed;
    if (Math.abs(mx) > 0.14) {
      p.facing = mx > 0 ? 1 : -1;
      this.scrollX += mx * dt * 45;
    }

    // Disparo por borda no analógico para permitir pulo duplo confortável também pelo joystick
    let joyFlickJump = false;
    if (this.joy.active && my < -0.64) {
      if (this.joyJumpArmed) {
        joyFlickJump = true;
        this.joyJumpArmed = false;
      }
    } else if (!this.joy.active || my > -0.32) {
      this.joyJumpArmed = true;
    }

    const wantFirstJump =
      this.jumpQueued || this.touchHeld.jump || this.keys.ArrowUp || this.keys.KeyW || joyFlickJump;
    const wantDoubleJump = this.jumpQueued || joyFlickJump;

    if (wantFirstJump && p.onGround) {
      p.vy = -515;
      p.onGround = false;
      p.jumpsUsed = 1;
      this.jumpQueued = false;
      this.spawnFireExplosion(p.x, this.groundY, 0.55);
    } else if (wantDoubleJump && !p.onGround && (p.jumpsUsed || 0) < 2 && p.form === 'chama') {
      // PULO DUPLO DO CHAMA: propulsão flamejante pelos dois pés no ar!
      p.vy = -495;
      p.jumpsUsed = 2;
      p.doubleJumpFxTimer = 0.36;
      this.jumpQueued = false;
      gameAudio.playFlameDash();
      this.spawnRing(p.x, p.y + 4, '#ffe066', 10, 62);
      this.spawnFireExplosion(p.x - 10, p.y + 6, 0.72);
      this.spawnFireExplosion(p.x + 10, p.y + 6, 0.72);
      this.spawnBurst(p.x, p.y + 8, '#fff299', 14);
    } else if (this.jumpQueued) {
      this.jumpQueued = false;
    }

    p.vy += 1260 * dt;
    p.x = Math.max(36, Math.min(this.width - 36, p.x + p.vx * dt));
    p.y += p.vy * dt;
    if (p.y >= this.groundY) {
      p.y = this.groundY;
      p.vy = 0;
      p.onGround = true;
      p.jumpsUsed = 0;
      p.doubleJumpFxTimer = 0;
    }

    // JATO DE FOGO COM LIMITE (~1.85s contínuos = suficiente para 2 robôs) + RECARGA CURTA!
    const wantsJet = Boolean(this.touchHeld.jet || this.keys.KeyK);
    if (wantsJet && !p.jetOverheated && p.jetFuel > 0) {
      p.jetActive = true;
      p.jetRechargeDelay = 0.24;
      p.jetFuel = Math.max(0, p.jetFuel - 54 * dt);
      if (p.jetFuel <= 0) {
        p.jetFuel = 0;
        p.jetOverheated = true;
        p.jetActive = false;
        gameAudio.playShieldDeflect();
      }
    } else {
      p.jetActive = false;
      if (p.jetOverheated) {
        // Recarga curta obrigatória (~1.5s) quando esgota totalmente o Jato
        p.jetFuel = Math.min(100, p.jetFuel + 66 * dt);
        if (p.jetFuel >= 100) {
          p.jetFuel = 100;
          p.jetOverheated = false;
        }
      } else if (p.jetFuel < 100) {
        if (p.jetRechargeDelay > 0) {
          p.jetRechargeDelay = Math.max(0, p.jetRechargeDelay - dt);
        } else {
          p.jetFuel = Math.min(100, p.jetFuel + 56 * dt);
        }
      }
    }

    if (p.jetActive) {
      if (Math.abs(mx) < 0.14) this.autoFaceNearestTarget();
      p.attackTimer = 0.15;
      this.jetSoundTimer -= dt;
      if (this.jetSoundTimer <= 0) {
        gameAudio.playFlameJetTick();
        this.jetSoundTimer = 0.11;
      }
      this.applyFlameJetDamage(dt);
    }

    // BOLA DE FOGO
    if ((this.touchHeld.fireball || this.fireQueued || this.keys.KeyJ) && p.fireCooldown <= 0 && !p.jetActive) {
      this.fireQueued = false;
      if (Math.abs(mx) < 0.14) this.autoFaceNearestTarget();
      this.launchFireball(false);
      p.fireCooldown = 0.26;
      p.attackTimer = 0.22;
    }

    if (p.jetActive || p.attackTimer > 0) {
      p.anim = 'attack';
      if (p.jetActive) p.frameIdx = Math.floor(this.time * 15) % 2 === 0 ? 1 : 2;
    } else if (!p.onGround) {
      p.anim = p.vy < 0 ? 'jump' : 'fall';
    } else if (Math.abs(p.vx) > 22) {
      p.anim = 'walk';
    } else {
      p.anim = 'stand';
    }

    if (this.phase === 'act1_ground') {
      this.spawnTimer -= dt;
      const remaining = this.cfg.act1Kills - this.actKills;
      const maxSlots = Math.min(this.cfg.maxAct1OnScreen, remaining);
      if (this.spawnTimer <= 0 && this.enemies.length < maxSlots) {
        const freeSlots = maxSlots - this.enemies.length;
        // Às vezes envia 2 ou 3 robôs vindo de AMBOS os lados (amontoando só um pouco!)
        if (freeSlots >= 2 && Math.random() < 0.52) {
          this.spawnAct1Enemy(false, 0);
          this.spawnAct1Enemy(true, 18);
          if (freeSlots >= 3 && Math.random() < 0.45) {
            const extraRight = Math.random() > 0.5;
            this.spawnAct1Enemy(extraRight, 76);
          }
          this.spawnTimer = this.cfg.spawnInterval1 * 1.48;
        } else {
          this.spawnAct1Enemy();
          this.spawnTimer = this.cfg.spawnInterval1;
        }
      }
      if (this.cfg.meteors) {
        this.meteorTimer -= dt;
        if (this.meteorTimer <= 0) {
          this.spawnMeteor();
          this.meteorTimer = 2.2 + Math.random() * 1.4;
        }
      }
      this.updateGroundEnemies(dt);
    }
  }

  updateFlightGameplay(dt) {
    const p = this.player;
    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
    if (p.fireCooldown > 0) p.fireCooldown = Math.max(0, p.fireCooldown - dt);
    if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    if (p.dashTimer > 0) p.dashTimer = Math.max(0, p.dashTimer - dt);

    p.jetActive = false;
    p.anim = 'fly_horiz';
    p.facing = 1;

    const { mx, my } = this.getMoveInput();

    // DASH FLAMEJANTE EXPLOSIVO: avança BEM pra frente e explode robôs no caminho!
    const wantDash = this.touchHeld.jump || this.keys.ShiftLeft || this.keys.ShiftRight;
    if (wantDash && p.dashCooldown <= 0) {
      p.dashTimer = 0.36;
      p.dashCooldown = 0.92;
      p.invuln = Math.max(p.invuln, 0.52);
      gameAudio.playFlameDash();
      this.cam.shake = Math.max(this.cam.shake, 7);
      this.spawnRing(p.x, p.y, '#fff299', 12, 72);
      this.spawnFireExplosion(p.x - 18, p.y, 1.05);
    }

    if (p.dashTimer > 0) {
      // Avanço turbo para a frente atravessando a tela como um cometa!
      p.x = Math.max(46, Math.min(this.width * 0.9, p.x + 880 * dt));
      p.y = Math.max(82, Math.min(this.groundY - 22, p.y + my * 360 * dt));
      this.spawnFlamePuff(p.x - 32, p.y + (Math.random() - 0.5) * 14, -420, (Math.random() - 0.5) * 70, 1.55);
      if (Math.random() < 0.65) {
        this.spawnBurst(p.x - 12, p.y, '#ffe885', 4);
      }
    } else {
      const flySpeed = 325;
      p.x = Math.max(46, Math.min(this.width * 0.84, p.x + mx * flySpeed * dt));
      p.y = Math.max(82, Math.min(this.groundY - 22, p.y + my * flySpeed * dt));
      this.spawnFlamePuff(p.x - 38, p.y + 4, -180, (Math.random() - 0.5) * 45, 0.95);
    }

    // Sem Jato na Parte 2 — apenas Bolas de Fogo (com fila de toque + mira assistida) + Dash Explosivo!
    const wantFire = this.touchHeld.fireball || this.fireQueued || this.keys.KeyJ || this.keys.Space;
    if (wantFire && p.fireCooldown <= 0) {
      this.fireQueued = false;
      this.launchFireball(true);
      p.fireCooldown = 0.18;
    }

    this.spawnTimer -= dt;
    const remaining = this.cfg.act2Kills - this.actKills;
    if (this.spawnTimer <= 0 && this.enemies.length < Math.min(this.cfg.maxAct2OnScreen, remaining)) {
      this.spawnAct2Enemy();
      this.spawnTimer = this.cfg.spawnInterval2;
    }

    if (this.cfg.meteors) {
      this.meteorTimer -= dt;
      if (this.meteorTimer <= 0) {
        this.spawnMeteor();
        this.meteorTimer = 2.0 + Math.random() * 1.3;
      }
    }

    for (let i = this.enemies.length - 1; i >= 0; i -= 1) {
      const e = this.enemies[i];
      if (!e) continue;
      e.phase += dt * (e.variant === 'blade' ? 4.8 : 3.4);
      e.facing = -1;
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.shieldFlash > 0) e.shieldFlash -= dt;

      e.x += e.vx * dt;
      e.y += Math.sin(e.phase) * (e.variant === 'blade' ? 82 : 46) * dt;

      for (let j = 0; j < this.enemies.length; j += 1) {
        if (i === j) continue;
        const other = this.enemies[j];
        const sx = e.x - other.x;
        const sy = e.y - other.y;
        const dist = Math.hypot(sx, sy) || 1;
        if (dist < 92) {
          const push = ((92 - dist) / 92) * 150 * dt;
          e.x += (sx / dist) * push * 0.5;
          e.y += (sy / dist) * push;
        }
      }

      e.y = Math.max(88, Math.min(this.groundY - 32, e.y));
      if (e.x < -58) e.x = this.width + 52;

      this.updateEnemyFiring(e, dt);

      const hitDist = Math.hypot(e.x - p.x, e.y - p.y);
      if (p.dashTimer > 0 && hitDist < (e.dashOnly ? 72 : 64)) {
        // Atravessou um robô no Dash -> EXPLODE na hora (e estilhaça escudos cinéticos dourados!)
        this.spawnFireExplosion(e.x, e.y, e.dashOnly ? 2.15 : 1.85);
        this.spawnRing(e.x, e.y, '#fff299', 14, e.dashOnly ? 132 : 108);
        if (e.dashOnly) {
          this.spawnBurst(e.x, e.y, '#ffe066', 24);
          this.spawnBurst(e.x, e.y, '#ffffff', 12);
          this.addScore(150);
        }
        this.cam.shake = Math.max(this.cam.shake, e.dashOnly ? 16 : 13);
        this.spawnPopText(e.x, e.y - 28, e.dashOnly ? 'DASH BREAK!' : 'DASH BOOM!', '#ffe066');
        if (this.killEnemy(i)) return;
        continue;
      }

      if (hitDist < 34) {
        this.damagePlayer(this.cfg.damageTaken);
        e.x += 65;
      }
    }
  }

  /**
   * IA do Boss Final: Robô Gigante de Vilgax
   * 4 Mecânicas:
   *  1) Laser Rasteiro Varredor (pule!)
   *  2) Escudo Térmico Hexagonal (derreta com Jato!)
   *  3) NOVA MECÂNICA — Salto Sísmico (dobra em Transport Mode, salta no ar sobre o Chama e cai gerando 2 ondas de choque no chão!)
   *  4) Rajada de Plasma (dupla, ou tripla furiosa abaixo de 55% de vida!)
   */
  updateBossCombat(dt) {
    const b = this.boss;
    const p = this.player;
    if (!b || b.state !== 'combat') return;

    if (b.hitFlash > 0) b.hitFlash -= dt;
    if (b.shieldFlash > 0) b.shieldFlash -= dt;

    const enraged = b.hp <= b.maxHp * 0.5;

    // Solta um Orbe de Fogo curativo se a vida do jogador ficar baixa
    if (!b.healDropped && p.hp < 55) {
      b.healDropped = true;
      this.spawnHealOrb(this.width * 0.5, this.groundY - 90);
    }

    // 2º ESCUDO PROGRAMADO EM 50% DE VIDA! (1º escudo já ativa em 100% no início da luta!)
    if (!b.shield2Used && !b.shieldActive && b.hp <= b.maxHp * 0.5 && b.slamPhase === 'none') {
      b.shield2Used = true;
      b.shieldActive = true;
      b.shieldHp = b.shieldMaxHp || 64;
      b.shieldTimer = 18;
      b.laserTelegraph = 0;
      b.laserActive = 0;
      this.cam.shake = Math.max(this.cam.shake, 11);
      gameAudio.playOmnitrixActivate();
      this.spawnRing(b.x, b.y - 4, '#6af6ff', 22, 150);
      this.spawnBurst(b.x, b.y - 4, '#6af6ff', 20);
    }

    // Temporizador de segurança do Escudo Térmico (18s — normalmente quebrado pelo Jato antes!)
    if (b.shieldActive) {
      b.shieldTimer -= dt;
      if (b.shieldTimer <= 0) b.shieldActive = false;
    }

    // ------------------------------------------------------------------
    // ATAQUE DE PULO: SALTO SÍSMICO (Transport Mode Leap -> Impacto + 2 Ondas de Choque!)
    // ------------------------------------------------------------------
    if (b.slamPhase && b.slamPhase !== 'none') {
      b.slamTimer -= dt;
      if (b.slamPhase === 'charge') {
        b.y = this.groundY - 68 + Math.sin(this.time * 48) * 2;
        if (Math.random() < 0.45) {
          this.spawnBurst(b.x, this.groundY - 12, '#ff6200', 2);
        }
        if (b.slamTimer <= 0) {
          b.slamPhase = 'leap_up';
          b.slamTimer = 0.5;
          b.mode = 'transport';
          b.slamTargetX = Math.max(76, Math.min(this.width - 76, p.x));
          gameAudio.playFlameDash();
          this.spawnRing(b.x, this.groundY, '#ff6a00', 14, 130);
        }
      } else if (b.slamPhase === 'leap_up') {
        b.y -= 780 * dt;
        b.x += (b.slamTargetX - b.x) * Math.min(1, dt * 6.5);
        this.spawnFlamePuff(b.x, b.y + 42, (Math.random() - 0.5) * 40, 140, 1.0);
        if (b.slamTimer <= 0) {
          b.slamPhase = 'slam_down';
          b.slamTimer = 0.62;
          b.y = -90;
          b.x = Math.max(76, Math.min(this.width - 76, p.x * 0.65 + b.slamTargetX * 0.35));
          b.slamTargetX = b.x;
        }
      } else if (b.slamPhase === 'slam_down') {
        b.y += 1100 * dt;
        this.spawnFlamePuff(b.x, b.y - 38, (Math.random() - 0.5) * 40, -180, 1.05);
        if (b.y >= this.groundY - 70) {
          b.y = this.groundY - 70;
          b.mode = 'attack';
          b.slamPhase = 'recover';
          b.slamTimer = 0.48;
          this.cam.shake = 22;
          gameAudio.playBossStomp();
          this.spawnFireExplosion(b.x, this.groundY - 8, 1.65);
          this.spawnRing(b.x, this.groundY, '#ff3244', 18, 180);
          // Dano direto se o Chama estiver exatamente debaixo do impacto
          if (Math.abs(p.x - b.x) < 60 && p.y > this.groundY - 38) {
            this.damagePlayer((this.cfg.bossDamage || this.cfg.damageTaken + 4) + 3);
          }
          // Dispara 2 ONDAS SÍSMICAS rasteiras para esquerda e direita (pule / pulo duplo por cima!)
          const waveSpeed = (enraged ? 345 : 295) * this.cfg.enemySpeed;
          [-1, 1].forEach((dir) => {
            this.bossWaves.push({
              x: b.x + dir * 32,
              y: this.groundY,
              vx: dir * waveSpeed,
              w: 44,
              h: 34,
              life: 2.2
            });
          });
        }
      } else if (b.slamPhase === 'recover') {
        b.y = this.groundY - 70;
        if (b.slamTimer <= 0) {
          b.slamPhase = 'none';
          b.actionTimer = enraged ? 1.25 : 1.55;
        }
      }

      if (b.hp <= b.maxHp * 0.18) {
        b.hp = Math.max(1, b.hp);
        this.enterBossTornadoFinisher();
      }
      return;
    }

    b.facing = p.x >= b.x ? 1 : -1;

    // Movimento pesado em 3 frames pixel-art mantendo distância de duelo
    const targetX = p.x < this.width * 0.5 ? Math.min(this.width - 82, this.width * 0.76) : Math.max(82, this.width * 0.24);
    const prevX = b.x;
    b.x += (targetX - b.x) * Math.min(1, dt * (enraged ? 1.45 : 1.2));
    b.y = this.groundY - 70 + Math.sin(this.time * 3.4) * 2.2;

    const movingSpeed = Math.abs(b.x - prevX) / Math.max(0.001, dt);
    b.walkTimer += dt * (movingSpeed > 18 ? 7.5 : 3.2);
    if (b.walkTimer >= 1) {
      b.walkTimer = 0;
      b.walkIdx = (b.walkIdx + 1) % BOSS_ATLAS.walk.length;
    }

    // Laser Rasteiro Varredor (telegrafado 0.88s -> ativo 0.58s rente ao chão!)
    if (b.laserTelegraph > 0) {
      b.laserTelegraph -= dt;
      if (b.laserTelegraph <= 0) {
        b.laserActive = 0.58;
        this.cam.shake = 12;
        gameAudio.playEnemyLaser();
      }
    } else if (b.laserActive > 0) {
      b.laserActive -= dt;
      const laserY = this.groundY - 22;
      if (p.y > laserY - 8 && Math.sign(p.x - b.x) === b.facing) {
        this.damagePlayer((this.cfg.bossDamage || this.cfg.damageTaken + 4) + 2);
      }
    } else {
      b.actionTimer -= dt;
      if (b.actionTimer <= 0) {
        // Prioriza muito mais SALTO SÍSMICO (42%) e BOLAS DE ENERGIA (38%), pontuando com LASER (20%)!
        const roll = Math.random();
        if (roll < 0.42) {
          // Ataque 1 (Alta Frequência): Salto Sísmico + 2 Ondas de Choque!
          b.slamPhase = 'charge';
          b.slamTimer = 0.45;
          this.spawnRing(b.x, this.groundY - 12, '#ff3244', 14, 96);
        } else if (roll < 0.8) {
          // Ataque 2 (Alta Frequência): Bolas de Energia de Plasma (2 orbes, ou 3 em leque <= 50% HP!)
          gameAudio.playEnemyLaser();
          const offsets = enraged ? [-0.24, 0, 0.24] : [-0.15, 0.15];
          offsets.forEach((offset) => {
            const ang = Math.atan2(p.y - 34 - (b.y - 8), p.x - b.x) + offset;
            const spd = (enraged ? 280 : 252) * this.cfg.enemySpeed;
            this.enemyShots.push({
              x: b.x + b.facing * 44,
              y: b.y - 8,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              r: 10.5,
              color: '#ff2436',
              isBossOrb: true
            });
          });
          b.actionTimer = enraged ? 1.28 : 1.58;
        } else {
          // Ataque 3: Laser Rasteiro Varredor de Plasma
          b.laserTelegraph = 0.88;
          b.actionTimer = enraged ? 1.65 : 1.95;
        }
      }
    }

    // Se HP do Boss cair para <= 18%, entra na finalização FURACÃO DE FOGO!
    if (b.hp <= b.maxHp * 0.18) {
      b.hp = Math.max(1, b.hp);
      this.enterBossTornadoFinisher();
    }
  }

  updateBossWaves(dt) {
    const p = this.player;
    for (let i = this.bossWaves.length - 1; i >= 0; i -= 1) {
      const w = this.bossWaves[i];
      w.life -= dt;
      w.x += w.vx * dt;

      if (Math.random() < 0.65) {
        this.spawnFlamePuff(w.x, w.y - 10, -w.vx * 0.18, -55, 0.7);
      }

      if (w.life <= 0 || w.x < -80 || w.x > this.width + 80) {
        this.bossWaves.splice(i, 1);
        continue;
      }

      // Colisão rasteira com o Chama (pular passa limpo por cima!)
      if (Math.abs(w.x - p.x) < 28 && p.y > this.groundY - 30) {
        this.damagePlayer(this.cfg.bossDamage || this.cfg.damageTaken + 4);
        this.bossWaves.splice(i, 1);
      }
    }
  }

  updateBossTornadoClimax(dt) {
    const p = this.player;
    const b = this.boss;
    if (!b) return;

    if (this.phase === 'boss_tornado_blast') {
      // Ergue e gira o Boss no coração do Furacão de Fogo!
      const vortexX = this.width * 0.5;
      p.x += (vortexX - p.x) * Math.min(1, dt * 6);
      b.x += (vortexX + Math.sin(this.time * 14) * 18 - b.x) * Math.min(1, dt * 5);
      b.y = Math.max(115, b.y - dt * 145);
      b.rot += dt * 8.8;
      this.cam.shake = 22;
      for (let s = 0; s < 3; s += 1) {
        const ang = this.time * 12 + s * 2.1;
        const hFrac = Math.random();
        const rad = 28 + hFrac * 125;
        this.particles.push({
          kind: s === 0 ? 'flame' : 'spark',
          x: vortexX + Math.cos(ang) * rad,
          y: this.groundY - hFrac * (this.groundY - 70),
          vx: -Math.sin(ang) * 260,
          vy: -(240 + Math.random() * 180),
          size: s === 0 ? 11 + Math.random() * 10 : 3 + Math.random() * 3.5,
          life: 0.36 + Math.random() * 0.24,
          maxLife: 0.6,
          color: Math.random() > 0.4 ? '#fff6bd' : Math.random() > 0.4 ? '#ff8800' : '#ff2e00'
        });
      }
      return;
    }

    // Fase de segurar o botão FURACÃO
    const holding = this.touchHeld.supernova || this.keys.Space;
    this.btnSupernova?.classList.toggle('is-charging', holding);

    // Boss fica faiscando no centro-direita enquanto Chama se posiciona
    b.x += (this.width * 0.58 - b.x) * Math.min(1, dt * 4);
    b.y = this.groundY - 72;
    if (Math.random() < 0.25) {
      this.spawnBurst(b.x + (Math.random() - 0.5) * 44, b.y + (Math.random() - 0.5) * 46, '#ffcf24', 3);
    }

    if (holding) {
      p.anim = 'supernova';
      this.tornadoCharge = Math.min(1, this.tornadoCharge + dt / 1.35);
      this.tornadoIntensity = 0.32 + this.tornadoCharge * 0.85;
      p.frameIdx = Math.min(3, Math.floor(this.tornadoCharge * 4));
      this.cam.shake = 5 + this.tornadoCharge * 14;
      this.updateHoldButtonProgress(this.tornadoCharge, `${Math.round(this.tornadoCharge * 100)}%`);

      this.supernovaSoundTick -= dt;
      if (this.supernovaSoundTick <= 0) {
        gameAudio.playSupernovaCharge(this.tornadoCharge);
        this.supernovaSoundTick = 0.13;
      }

      if (this.tornadoCharge >= 1) {
        this.triggerFireTornadoFinisher();
      }
    } else {
      if (this.tornadoCharge > 0) {
        this.tornadoCharge = Math.max(0, this.tornadoCharge - dt * 1.1);
        this.tornadoIntensity = this.tornadoCharge * 0.55;
        this.updateHoldButtonProgress(this.tornadoCharge, this.tornadoCharge > 0.01 ? `${Math.round(this.tornadoCharge * 100)}%` : 'FURACÃO');
      }
      p.anim = 'stand';
      p.frameIdx = Math.floor(this.time * 8) % CHAMA_ATLAS.stand.length;
    }
  }

  updateSurroundClimax(dt) {
    const p = this.player;
    const cx = p.x;
    const cy = p.y - 44;

    const isHoldPhase = this.phase === 'climax_surround_hold';
    const holding = isHoldPhase && (this.touchHeld.supernova || this.keys.Space);
    const orbitSlowdown =
      this.phase === 'supernova_quote' || this.phase === 'supernova_implode'
        ? 0.14
        : holding
          ? 1 - this.supernovaCharge * 0.45
          : 1;

    this.enemies.forEach((e) => {
      if (!e.isOrbiting) return;
      // Chegam e circulam DEVAGAR ao redor do Chama para dar tempo de ver bem!
      e.orbitPull = Math.min(1, (e.orbitPull || 0) + dt * 0.55);
      e.orbitAngle += e.orbitSpeed * orbitSlowdown * dt;

      const tight = 1 - this.supernovaCharge * 0.22;
      const targetX = cx + Math.cos(e.orbitAngle) * e.orbitRx * tight;
      const targetY = cy + Math.sin(e.orbitAngle) * e.orbitRy * tight + Math.sin(this.time * 2.8 + e.phase) * 5;

      const lerp = Math.min(1, dt * (e.orbitPull < 0.98 ? 2.1 : 5.2));
      e.x += (targetX - e.x) * lerp;
      e.y += (targetY - e.y) * lerp;

      e.depth = Math.sin(e.orbitAngle);
      e.scale = 0.78 + (e.depth + 1) * 0.19;
      e.facing = e.x >= cx ? -1 : 1;
      e.tilt = Math.cos(e.orbitAngle) * 0.06;
    });

    if (!isHoldPhase) return;

    this.btnSupernova?.classList.toggle('is-charging', holding);

    if (holding) {
      p.anim = 'supernova';
      this.supernovaCharge = Math.min(1, this.supernovaCharge + dt / 1.55);
      p.frameIdx = Math.min(3, Math.floor(this.supernovaCharge * 4));
      this.cam.targetZoom = 1 + this.supernovaCharge * 0.62;
      this.cam.targetX = p.x;
      this.cam.targetY = p.y - 42;
      this.cam.shake = 3 + this.supernovaCharge * 12;

      this.updateHoldButtonProgress(this.supernovaCharge, `${Math.round(this.supernovaCharge * 100)}%`);

      for (let k = 0; k < 3; k += 1) {
        const ang = Math.random() * Math.PI * 2;
        const r = 95 + Math.random() * 115;
        this.particles.push({
          kind: 'flame',
          x: p.x + Math.cos(ang) * r,
          y: p.y - 38 + Math.sin(ang) * r * 0.75,
          vx: -Math.cos(ang) * (240 + this.supernovaCharge * 120),
          vy: -Math.sin(ang) * (190 + this.supernovaCharge * 90),
          size: 5 + Math.random() * 6,
          life: 0.42,
          maxLife: 0.42,
          color: Math.random() > 0.35 ? '#fff6bd' : '#ff7b00'
        });
      }

      if (Math.random() < 0.25 + this.supernovaCharge * 0.35) {
        this.spawnRing(p.x, p.y - 38, this.supernovaCharge > 0.65 ? '#fff6bd' : '#ff9900', 14, 120 + this.supernovaCharge * 80);
      }

      this.supernovaSoundTick -= dt;
      if (this.supernovaSoundTick <= 0) {
        gameAudio.playSupernovaCharge(this.supernovaCharge);
        this.supernovaSoundTick = 0.13;
      }

      if (this.supernovaCharge >= 1) {
        this.triggerSupernovaClimax();
      }
    } else {
      if (this.supernovaCharge > 0) {
        this.supernovaCharge = Math.max(0, this.supernovaCharge - dt * 1.15);
        this.updateHoldButtonProgress(this.supernovaCharge, this.supernovaCharge > 0.01 ? `${Math.round(this.supernovaCharge * 100)}%` : 'SEGURE');
      }
      p.anim = 'stand';
      p.frameIdx = Math.floor(this.time * 8) % CHAMA_ATLAS.stand.length;
      this.cam.targetZoom = 1;
      this.cam.targetX = this.width * 0.5;
      this.cam.targetY = this.height * 0.5;
    }
  }

  updateHoldButtonProgress(ratio, label) {
    const clamped = Math.max(0, Math.min(1, ratio));
    if (this.supernovaRingEl) {
      this.supernovaRingEl.style.strokeDasharray = `${RING_CIRCUMFERENCE}`;
      this.supernovaRingEl.style.strokeDashoffset = `${RING_CIRCUMFERENCE * (1 - clamped)}`;
    }
    if (this.supernovaPctEl) {
      this.supernovaPctEl.textContent = label;
    }
  }

  updateGroundEnemies(dt) {
    const p = this.player;
    for (let i = this.enemies.length - 1; i >= 0; i -= 1) {
      const e = this.enemies[i];
      e.phase += dt * 3.1;
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.shieldFlash > 0) e.shieldFlash -= dt;

      // ENTRADA RODEANDO POR CIMA (curva suave vinda do alto de um lado para o outro descendo!)
      if (e.swoop) {
        e.swoopT = Math.min(1, (e.swoopT || 0) + dt / (e.swoopDur || 1.75));
        const t = e.swoopT;
        const omt = 1 - t;
        const prevX = e.x;
        // Curva Bézier cúbica: entra alto -> rodeia pelo alto para o outro lado -> desce em curva suave!
        e.x =
          omt * omt * omt * e.swP0x +
          3 * omt * omt * t * e.swP1x +
          3 * omt * t * t * e.swP2x +
          t * t * t * e.swP3x;
        e.y =
          omt * omt * omt * e.swP0y +
          3 * omt * omt * t * e.swP1y +
          3 * omt * t * t * e.swP2y +
          t * t * t * e.swP3y;
        if (Math.abs(e.x - prevX) > 0.3) {
          e.facing = e.x >= prevX ? 1 : -1;
        }
        if (t >= 1) {
          e.swoop = false;
        }
        this.updateEnemyFiring(e, dt);
        continue;
      }

      const slot = e.slotIdx ?? (i % 4);
      const dx = p.x - e.x;
      const dist = Math.abs(dx);

      // Comportamento único da variante 'drill': investida horizontal telegrafada!
      if (e.variant === 'drill' && !e.jetOnly && !e.highHover) {
        if (e.dashTimer > 0) {
          e.dashTimer -= dt;
          e.x += e.dashDir * 290 * this.cfg.enemySpeed * dt;
          e.facing = e.dashDir;
          if (Math.hypot(e.x - p.x, e.y - (p.y - 34)) < 36) {
            this.damagePlayer(this.cfg.damageTaken);
            e.dashTimer = 0;
          }
          continue;
        } else {
          e.specialTimer = (e.specialTimer ?? 2.4) - dt;
          if (e.specialTimer <= 0 && dist < 260 && dist > 90) {
            e.dashTimer = 0.52;
            e.dashDir = Math.sign(dx) || -1;
            e.specialTimer = 3.6;
            e.telegraph = 1;
            this.spawnBurst(e.x, e.y, '#ff4d4d', 6);
            continue;
          }
        }
      }

      // Um pouco mais próximos para permitir 2-3 drones por lado sem virar bagunça
      const desiredDist = e.highHover ? 72 + (slot % 3) * 34 : e.variant === 'cannon' ? 142 + slot * 40 : 94 + slot * 42;
      const speed = (e.variant === 'cannon' ? 88 : e.variant === 'blade' ? 134 : 114) * this.cfg.enemySpeed;

      e.facing = dx >= 0 ? 1 : -1;

      if (dist > desiredDist) {
        e.x += Math.sign(dx) * speed * dt;
      } else if (dist < desiredDist - 22) {
        e.x -= Math.sign(dx) * speed * 0.65 * dt;
      }

      for (let j = 0; j < this.enemies.length; j += 1) {
        if (i === j) continue;
        const other = this.enemies[j];
        const sepX = e.x - other.x;
        const sepY = Math.abs(e.y - other.y);
        if (Math.abs(sepX) < 62 && sepY < 48) {
          const dir = sepX === 0 ? (i < j ? -1 : 1) : Math.sign(sepX);
          e.x += dir * 120 * dt;
        }
      }

      const swoopOffset = e.variant === 'blade' ? Math.sin(e.phase * 1.45) * 18 : Math.sin(e.phase) * 9;
      // Drones 'highHover' ficam mais altos no ar — o jogador pula / dá pulo duplo para acertar!
      const baseAlt = e.highHover ? 132 + (slot % 2) * 24 : 48 + (slot % 2) * 24;
      const targetY = this.groundY - baseAlt + swoopOffset;
      e.y += (targetY - e.y) * Math.min(1, dt * 4);

      this.updateEnemyFiring(e, dt);
    }
  }

  updateEnemyFiring(e, dt) {
    e.fireTimer -= dt;
    if (e.fireTimer <= 0.48 && e.fireTimer > 0) {
      e.telegraph = 1;
    } else {
      e.telegraph = 0;
    }

    if (e.fireTimer <= 0) {
      e.fireTimer = this.cfg.enemyFireRate * (0.85 + Math.random() * 0.45);
      const p = this.player;
      const aimY = this.phase === 'act2_flight' ? p.y : p.y - 34;
      const ang = Math.atan2(aimY - e.y, p.x - e.x);
      const spd = (e.variant === 'cannon' ? 255 : 225) * this.cfg.enemySpeed;
      gameAudio.playEnemyLaser();
      this.enemyShots.push({
        x: e.x + (e.facing === -1 ? -18 : 18),
        y: e.y + (e.variant === 'cannon' ? -24 : 4),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: e.variant === 'cannon' ? 7 : 5.5,
        color: e.variant === 'cannon' ? '#73e8ff' : '#ff3244'
      });
    }
  }

  /* ========================================================================
     PODERES DO CHAMA (JATO DE FOGO & BOLAS DE FOGO) + DANO NO BOSS
     ======================================================================== */
  applyFlameJetDamage(dt) {
    const p = this.player;
    const jetOriginX = p.x + p.facing * 26;
    const jetOriginY = p.y - 36;
    const jetReach = 225;

    for (let k = 0; k < 3; k += 1) {
      const t = Math.random();
      this.particles.push({
        kind: k === 0 ? 'flame' : 'spark',
        x: jetOriginX + p.facing * (8 + t * 54),
        y: jetOriginY + (Math.random() - 0.5) * (14 + t * 18),
        vx: p.facing * (340 + Math.random() * 240),
        vy: (Math.random() - 0.5) * 95 - 18,
        size: k === 0 ? 9 + Math.random() * 10 : 2.5 + Math.random() * 3.5,
        life: k === 0 ? 0.28 + Math.random() * 0.14 : 0.34,
        maxLife: 0.42,
        color: Math.random() > 0.5 ? '#fff4b8' : Math.random() > 0.35 ? '#ff8800' : '#ff3300'
      });
    }

    // Dano do Jato no Boss:
    // Enquanto o Escudo Térmico estiver ativo, o Boss NÃO toma dano de HP — o Jato precisa quebrar o escudo primeiro!
    if (this.boss && this.phase === 'boss_fight' && this.boss.state === 'combat') {
      const b = this.boss;
      const dx = (b.x - jetOriginX) * p.facing;
      const dy = Math.abs(b.y - jetOriginY);
      if (dx > -24 && dx < jetReach + 36 && dy < 95) {
        if (b.shieldActive) {
          b.shieldHp = Math.max(0, (b.shieldHp ?? b.shieldMaxHp ?? 64) - 68 * dt);
          b.shieldFlash = 0.14;
          if (Math.random() < 0.65) this.spawnBurst(b.x, b.y - 4, '#6af6ff', 3);
          if (b.shieldHp <= 0) {
            b.shieldActive = false;
            b.shieldHp = 0;
            b.shieldTimer = 0;
            b.hitFlash = 0.35;
            this.cam.shake = Math.max(this.cam.shake, 14);
            gameAudio.playRobotExplode();
            this.spawnRing(b.x, b.y - 4, '#6af6ff', 24, 155);
            this.spawnBurst(b.x, b.y - 4, '#6af6ff', 28);
            this.spawnBurst(b.x, b.y - 4, '#ffffff', 12);
            this.addScore(180);
          }
        } else {
          b.hp -= 54 * dt;
          b.hitFlash = 0.1;
          if (Math.random() < 0.45) {
            this.spawnFlamePuff(b.x, b.y, p.facing * 50, -60, 0.9);
          }
        }
      }
    }

    for (let i = this.enemies.length - 1; i >= 0; i -= 1) {
      const e = this.enemies[i];
      if (!e) continue;
      const dx = (e.x - jetOriginX) * p.facing;
      const dy = Math.abs(e.y - jetOriginY);
      if (dx > -12 && dx < jetReach && dy < 78) {
        e.hp -= (e.jetOnly ? 66 : 58) * dt;
        e.hitFlash = 0.11;
        e.x += p.facing * 52 * dt;
        if (Math.random() < 0.45) {
          this.spawnFlamePuff(e.x, e.y, p.facing * 60, -70, 0.75);
          if (e.jetOnly) this.spawnBurst(e.x, e.y, '#6af6ff', 3);
        }
        if (e.hp <= 0) {
          if (this.killEnemy(i)) return;
        }
      }
    }
  }

  launchFireball(isFlight = false) {
    const p = this.player;
    gameAudio.playFireball();
    const ox = isFlight ? p.x + 36 : p.x + p.facing * 28;
    const oy = isFlight ? p.y : p.y - 38;
    const speed = isFlight ? 570 : 485;

    this.spawnFlamePuff(ox, oy, p.facing * 90, 0, 0.9);
    this.spawnBurst(ox, oy, '#ffe066', 6);

    let vy = 0;
    let bestTarget = null;
    let bestDist = Infinity;
    const candidates = this.boss && this.phase === 'boss_fight' ? [this.boss] : this.enemies;
    const minDx = isFlight ? -20 : 12;
    const maxDx = isFlight ? 620 : 480;
    // No chão parado, não mira automaticamente lá em cima (incentiva pular/pulo duplo para acertar drones altos!)
    const maxDy = isFlight ? 290 : p.onGround ? 74 : 152;
    for (const e of candidates) {
      const dx = (e.x - ox) * p.facing;
      const dy = Math.abs(e.y - oy);
      if (dx > minDx && dx < maxDx && dy < maxDy) {
        // Na fase de voo, prioriza drones vulneráveis à bola de fogo antes dos blindados de Dash
        const penalty = isFlight && e.dashOnly ? 320 : 0;
        const d = Math.hypot(dx, dy) + penalty;
        if (d < bestDist) {
          bestDist = d;
          bestTarget = e;
        }
      }
    }
    if (bestTarget) {
      const flightTime = Math.max(0.14, Math.abs(bestTarget.x - ox) / speed);
      const maxVy = isFlight ? 300 : p.onGround ? 120 : 220;
      vy = Math.max(-maxVy, Math.min(maxVy, (bestTarget.y - oy) / flightTime));
    }

    this.projectiles.push({
      x: ox,
      y: oy,
      vx: p.facing * speed,
      vy,
      r: isFlight ? 22 : 18,
      damage: isFlight ? 24 : 20,
      homing: isFlight,
      frame: 0,
      timer: 0,
      age: 0
    });
  }

  updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const b = this.projectiles[i];
      if (!b) continue;
      b.age += dt;

      // Na fase de voo, bolas de fogo corrigem levemente a altitude rumo ao drone vulnerável à frente
      if (b.homing && this.phase === 'act2_flight' && this.enemies.length > 0) {
        let target = null;
        let bestDist = Infinity;
        for (const e of this.enemies) {
          if (e.dashOnly) continue;
          const dx = e.x - b.x;
          const dy = Math.abs(e.y - b.y);
          if (dx > -10 && dx < 480 && dy < 240) {
            const d = Math.hypot(dx, dy);
            if (d < bestDist) {
              bestDist = d;
              target = e;
            }
          }
        }
        if (target) {
          const desiredVy = Math.max(-290, Math.min(290, (target.y - b.y) * 4.8));
          b.vy += (desiredVy - b.vy) * Math.min(1, dt * 6.5);
        }
      }

      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.timer += dt;
      if (b.timer > 0.055) {
        b.timer = 0;
        b.frame = (b.frame + 1) % CHAMA_ATLAS.fireball.length;
      }

      this.particles.push({
        kind: 'flame',
        x: b.x - Math.sign(b.vx) * 10 + (Math.random() - 0.5) * 6,
        y: b.y + (Math.random() - 0.5) * 6,
        vx: -b.vx * 0.14 + (Math.random() - 0.5) * 28,
        vy: (Math.random() - 0.5) * 45 - 24,
        size: 7 + Math.random() * 6,
        life: 0.24,
        maxLife: 0.24,
        color: Math.random() > 0.45 ? '#ff9900' : '#fff0a6'
      });
      if (Math.random() < 0.75) {
        this.particles.push({
          kind: 'spark',
          x: b.x,
          y: b.y + (Math.random() - 0.5) * 12,
          vx: -b.vx * 0.22 + (Math.random() - 0.5) * 60,
          vy: (Math.random() - 0.5) * 90,
          size: 2.4 + Math.random() * 2.4,
          life: 0.28,
          maxLife: 0.28,
          color: '#fff6bd'
        });
      }

      if (b.x < -60 || b.x > this.width + 60 || b.y < -60 || b.y > this.height + 60) {
        this.projectiles.splice(i, 1);
        continue;
      }

      // Colisão com o Boss!
      if (this.boss && this.phase === 'boss_fight' && this.boss.state === 'combat') {
        const boss = this.boss;
        if (Math.hypot(b.x - boss.x, b.y - boss.y) < 74) {
          if (boss.shieldActive) {
            boss.shieldFlash = 0.3;
            gameAudio.playShieldDeflect();
            this.spawnBurst(b.x, b.y, '#6af6ff', 12);
            this.spawnRing(boss.x, boss.y - 4, '#6af6ff', 28, 86);
          } else {
            boss.hp -= b.damage;
            boss.hitFlash = 0.12;
            this.spawnFireExplosion(b.x, b.y, 0.8);
            this.spawnRing(b.x, b.y, '#ffcf24', 6, 42);
            this.addScore(30);
          }
          this.projectiles.splice(i, 1);
          continue;
        }
      }

      // Colisão com drones comuns, drones de escudo térmico (Jato) e drones cinéticos (Dash)
      for (let j = this.enemies.length - 1; j >= 0; j -= 1) {
        const e = this.enemies[j];
        if (!e) continue;
        const hitRadius = (this.phase === 'act2_flight' ? 46 : e.jetOnly ? 42 : 38) * (e.scale || 1);
        if (Math.hypot(b.x - e.x, b.y - e.y) < hitRadius) {
          if (e.jetOnly) {
            e.shieldFlash = 0.3;
            gameAudio.playShieldDeflect();
            this.spawnBurst(b.x, b.y, '#6af6ff', 12);
            this.spawnRing(e.x, e.y + 4, '#6af6ff', 16, 52);
            this.projectiles.splice(i, 1);
            break;
          }
          if (e.dashOnly) {
            e.shieldFlash = 0.34;
            gameAudio.playShieldDeflect();
            this.spawnBurst(b.x, b.y, '#ffe066', 14);
            this.spawnRing(e.x, e.y + 2, '#ffcf24', 18, 60);
            this.projectiles.splice(i, 1);
            break;
          }

          e.hp -= b.damage;
          e.hitFlash = 0.14;
          this.spawnFireExplosion(b.x, b.y, 0.7);
          this.spawnRing(b.x, b.y, '#ffcf24', 5, 38);
          this.projectiles.splice(i, 1);
          if (e.hp <= 0) {
            if (this.killEnemy(j)) return;
          }
          break;
        }
      }
    }
  }

  addScore(base) {
    this.score += Math.round(base * this.cfg.scoreMult);
  }

  killEnemy(index) {
    const e = this.enemies[index];
    if (!e) return false;
    this.enemies.splice(index, 1);

    gameAudio.playRobotExplode();
    this.spawnFireExplosion(e.x, e.y, 1.2);
    this.spawnDroneDebris(e.x, e.y, e.x, e.y);
    this.spawnRing(e.x, e.y, '#ffcf24', 6, 68);
    this.cam.shake = Math.max(this.cam.shake, 6);
    this.hitStopTimer = 0.026; // Micro hit-stop de impacto!

    this.killsTotal += 1;
    this.actKills += 1;
    this.combo += 1;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.addScore(130 + this.combo * 15);

    // Dropa Orbe de Fogo Curativo periodicamente (Absorção de Fogo!)
    if ((this.killsTotal % 5 === 0 || this.player.hp < 65) && this.healOrbs.length < 2 && Math.random() < 0.65) {
      this.spawnHealOrb(e.x, e.y);
    }

    if (this.phase === 'act1_ground' && this.actKills >= this.cfg.act1Kills) {
      this.transitionToAct2();
      return true;
    }
    if (this.phase === 'act2_flight' && this.actKills >= this.cfg.act2Kills) {
      this.transitionToSurroundClimax();
      return true;
    }
    return false;
  }

  updateHealOrbs(dt) {
    const p = this.player;
    const py = this.phase === 'act2_flight' ? p.y : p.y - 34;

    for (let i = this.healOrbs.length - 1; i >= 0; i -= 1) {
      const o = this.healOrbs[i];
      o.life -= dt;
      o.phase += dt * 6;
      if (o.life <= 0) {
        this.healOrbs.splice(i, 1);
        continue;
      }

      if (this.phase !== 'act2_flight') {
        o.vy = Math.min(240, o.vy + 380 * dt);
        o.y = Math.min(this.groundY - 22, o.y + o.vy * dt);
      }

      // Sucção magnética de fogo quando o Chama chega perto!
      const dx = p.x - o.x;
      const dy = py - o.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < 130) {
        o.x += (dx / dist) * 260 * dt;
        o.y += (dy / dist) * 260 * dt;
      }

      if (dist < 34) {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 12);
        gameAudio.playHealAbsorb();
        this.spawnBurst(p.x, py, '#a4ff00', 10);
        this.spawnPopText(p.x, py - 24, '+12% HP', '#a4ff00');
        this.healOrbs.splice(i, 1);
      }
    }
  }

  updateEnemyShots(dt) {
    const p = this.player;
    const py = this.phase === 'act2_flight' ? p.y : p.y - 34;

    for (let i = this.enemyShots.length - 1; i >= 0; i -= 1) {
      const s = this.enemyShots[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;

      if (s.x < -40 || s.x > this.width + 40 || s.y < -40 || s.y > this.height + 40) {
        this.enemyShots.splice(i, 1);
        continue;
      }

      if (Math.hypot(s.x - p.x, s.y - py) < (s.isBossOrb ? 26 : 22)) {
        this.enemyShots.splice(i, 1);
        this.damagePlayer(s.isBossOrb ? (this.cfg.bossDamage || this.cfg.damageTaken + 4) : this.cfg.damageTaken);
      }
    }
  }

  spawnMeteor() {
    this.meteors.push({
      x: 120 + Math.random() * (this.width - 140),
      y: -30,
      vx: -90 - Math.random() * 55,
      vy: 220 + Math.random() * 80,
      r: 14
    });
  }

  updateMeteors(dt) {
    const p = this.player;
    const py = this.phase === 'act2_flight' ? p.y : p.y - 34;
    for (let i = this.meteors.length - 1; i >= 0; i -= 1) {
      const m = this.meteors[i];
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (Math.random() < 0.65) this.spawnFlamePuff(m.x, m.y, 25, -45, 0.65);
      if (Math.hypot(m.x - p.x, m.y - py) < 26) {
        this.spawnFireExplosion(m.x, m.y, 0.9);
        this.meteors.splice(i, 1);
        this.damagePlayer(this.cfg.damageTaken);
        continue;
      }
      if (m.y > this.groundY + 12) {
        this.spawnFireExplosion(m.x, this.groundY, 0.75);
        this.meteors.splice(i, 1);
      }
    }
  }

  damagePlayer(amount) {
    if (
      this.player.invuln > 0 ||
      this.phase.startsWith('supernova') ||
      this.phase.startsWith('climax') ||
      this.phase.startsWith('boss_tornado') ||
      this.phase === 'act1_clear_rest' ||
      this.phase === 'act2_clear_rest' ||
      this.phase === 'boss_intro' ||
      this.phase === 'detransform_ben' ||
      this.phase === 'victory_dialog'
    ) {
      return;
    }
    this.player.hp = Math.max(0, this.player.hp - amount);
    this.player.invuln = 0.85;
    this.combo = 0;
    this.cam.shake = 10;
    gameAudio.playPlayerHit();
    this.spawnBurst(this.player.x, this.player.y - 30, '#ff2436', 12);

    if (this.player.hp <= 0) {
      this.showResultOverlay(false);
    }
  }

  spawnFlamePuff(x, y, vx, vy, scale = 1) {
    this.particles.push({
      kind: 'flame',
      x: x + (Math.random() - 0.5) * 10,
      y: y + (Math.random() - 0.5) * 10,
      vx: vx + (Math.random() - 0.5) * 40,
      vy: vy + (Math.random() - 0.5) * 40,
      size: (8 + Math.random() * 8) * scale,
      life: 0.28 + Math.random() * 0.16,
      maxLife: 0.44,
      color: Math.random() > 0.45 ? '#ff8800' : '#fff0a6'
    });
  }

  spawnFireExplosion(x, y, power = 1) {
    const flameCount = Math.round(11 * power);
    const sparkCount = Math.round(14 * power);

    for (let i = 0; i < flameCount; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (35 + Math.random() * 145) * power;
      this.particles.push({
        kind: 'flame',
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        size: (10 + Math.random() * 11) * Math.min(1.8, power),
        life: 0.34 + Math.random() * 0.28,
        maxLife: 0.62,
        color: i % 3 === 0 ? '#fff8cc' : i % 3 === 1 ? '#ff9900' : '#ff3c00'
      });
    }

    for (let i = 0; i < sparkCount; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (95 + Math.random() * 260) * power;
      this.particles.push({
        kind: 'spark',
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 2.5 + Math.random() * 3.5,
        life: 0.35 + Math.random() * 0.4,
        maxLife: 0.75,
        color: Math.random() > 0.4 ? '#ffe885' : '#ff6a00'
      });
    }
  }

  spawnDroneDebris(x, y, blastOriginX, blastOriginY) {
    const baseAng = Math.atan2(y - blastOriginY, x - blastOriginX);
    for (let i = 0; i < 6; i += 1) {
      const ang = baseAng + (Math.random() - 0.5) * 1.4;
      const spd = 140 + Math.random() * 220;
      this.debris.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 90,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 16,
        w: 5 + Math.random() * 7,
        h: 3 + Math.random() * 5,
        color: i % 2 === 0 ? '#3b424a' : '#b81a24',
        life: 0.85 + Math.random() * 0.4
      });
    }
  }

  spawnBurst(x, y, color, count = 16) {
    for (let i = 0; i < count; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 65 + Math.random() * 220;
      this.particles.push({
        kind: 'spark',
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 2.5 + Math.random() * 4.5,
        life: 0.35 + Math.random() * 0.38,
        maxLife: 0.73,
        color
      });
    }
  }

  spawnRing(x, y, color, r0, rMax) {
    this.shockwaves.push({ x, y, color, r: r0, rMax, alpha: 1 });
  }

  spawnPopText(x, y, text, color = '#6af6ff') {
    const duplicate = this.popTexts.find((p) => p.text === text && Math.hypot(p.x - x, p.y - y) < 42 && p.life > 0.55);
    if (duplicate) return;
    this.popTexts.push({ x, y, text, color, life: 0.95, maxLife: 0.95 });
  }

  updateParticles(dt) {
    if (this.particles.length > 135) {
      this.particles.splice(0, this.particles.length - 135);
    }
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.kind === 'flame') {
        pt.vx *= 0.95;
        pt.vy -= 45 * dt;
      }
    }
  }

  updateDebris(dt) {
    for (let i = this.debris.length - 1; i >= 0; i -= 1) {
      const d = this.debris[i];
      d.life -= dt;
      if (d.life <= 0) {
        this.debris.splice(i, 1);
        continue;
      }
      d.vy += 520 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.rot += d.vrot * dt;
    }
  }

  updateShockwaves(dt) {
    for (let i = this.shockwaves.length - 1; i >= 0; i -= 1) {
      const s = this.shockwaves[i];
      s.r += (s.rMax - s.r) * Math.min(1, dt * 8.2);
      s.alpha -= dt * 2.0;
      if (s.alpha <= 0) this.shockwaves.splice(i, 1);
    }
  }

  updatePopTexts(dt) {
    for (let i = this.popTexts.length - 1; i >= 0; i -= 1) {
      const p = this.popTexts[i];
      p.life -= dt;
      p.y -= 36 * dt;
      if (p.life <= 0) this.popTexts.splice(i, 1);
    }
  }

  /* ========================================================================
     RENDERIZAÇÃO CANVAS 2D (60FPS + BOSS + FURACÃO DE FOGO + PARALAXE VOO)
     ======================================================================== */
  render() {
    const ctx = this.ctx;
    if (!ctx) return;

    ctx.save();
    ctx.clearRect(0, 0, this.width, this.height);

    const shakeX = this.cam.shake > 0 ? (Math.random() - 0.5) * this.cam.shake : 0;
    const shakeY = this.cam.shake > 0 ? (Math.random() - 0.5) * this.cam.shake : 0;
    ctx.translate(this.width * 0.5 + shakeX, this.height * 0.5 + shakeY);
    ctx.scale(this.cam.zoom, this.cam.zoom);
    ctx.translate(-this.cam.focusX, -this.cam.focusY);

    // 1. Floresta Pegando Fogo + Camada Aérea no Voo
    this.drawBurningForest(ctx);
    if (this.phase === 'act2_flight' || this.phase === 'act2_clear_rest') {
      this.drawFlightAtmosphere(ctx);
    }

    // 2. Linhas de Velocidade / Aura de Carga Supernova (camada traseira — cresce conforme carrega!)
    const showSupernovaAura =
      this.phase === 'supernova_quote' ||
      this.phase === 'supernova_implode' ||
      (this.phase === 'climax_surround_hold' && this.supernovaCharge > 0.03);
    if (this.phase === 'transform_closeup') {
      this.drawTransformSpeedLines(ctx, '#a4ff00');
    } else if (showSupernovaAura) {
      this.drawSupernovaChargeAura(ctx, 'back');
    }

    // 3. Solo vulcânico da floresta (exceto no voo)
    if (this.phase !== 'act2_flight' && this.phase !== 'act2_clear_rest') {
      this.drawForestGround(ctx);
    }

    // 4. Drones atrás do Chama (órbita 3D)
    const targetPos = { x: this.player.x, y: this.phase === 'act2_flight' ? this.player.y : this.player.y - 34 };
    const droneImg = this.assets.drones;
    for (let i = 0; i < this.enemies.length; i += 1) {
      const e = this.enemies[i];
      if (e.isOrbiting && e.depth < 0) drawVilgaxDrone(ctx, e, this.time, targetPos, droneImg);
    }

    // 5. Orbes de Fogo Curativos (Absorção de Fogo!)
    this.drawHealOrbs(ctx);

    // 6. Personagem (Ben ou Chama) + Aura Frontal da Supernova + Jato de Fogo
    this.drawPlayer(ctx);
    if (showSupernovaAura) {
      this.drawSupernovaChargeAura(ctx, 'front');
    }
    if (this.player.jetActive && this.player.form === 'chama') {
      this.drawFlameJet(ctx);
    }

    // 7. Furacão de Fogo (camada traseira — envolve o Boss em 3D!)
    if (this.tornadoIntensity > 0.02) {
      this.drawFireTornado(ctx, 'back');
    }

    // 8. Boss Final em Pixel Art (Robô Gigante de Vilgax) + Laser & Ondas Sísmicas
    if (this.boss) {
      this.drawBossLaser(ctx, this.boss);
      this.drawBossSprite(ctx, this.boss);
    }
    this.drawBossWaves(ctx);

    // 9. Furacão de Fogo (camada frontal — vórtice orgânico de chamas envolvendo o Boss!)
    if (this.tornadoIntensity > 0.02) {
      this.drawFireTornado(ctx, 'front');
    }

    // 9. Drones normais + metade frontal da órbita
    for (let i = 0; i < this.enemies.length; i += 1) {
      const e = this.enemies[i];
      if (!e.isOrbiting || e.depth >= 0) drawVilgaxDrone(ctx, e, this.time, targetPos, droneImg);
    }

    // 10. Bolas de Fogo, Tiros Inimigos, Meteoros, Destroços & Partículas
    this.drawProjectiles(ctx);
    this.drawEnemyShots(ctx);
    this.drawMeteors(ctx);
    this.drawDebris(ctx);
    this.drawParticles(ctx);
    this.drawShockwaves(ctx);
    this.drawPopTexts(ctx);

    // 11. Implosão & Explosão Estelar da SUPERNOVA
    if (this.phase === 'supernova_implode' && this.implosionRadius > 0) {
      this.drawSupernovaImplosion(ctx);
    }
    if (this.phase === 'supernova_blast' && this.supernovaBlastRadius > 0 && this.supernovaBlastAlpha > 0) {
      this.drawSupernovaSphere(ctx);
    }

    ctx.restore();

    if (this.flashAlpha > 0) {
      ctx.save();
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    }
  }

  drawBurningForest(ctx) {
    const bg = this.assets.forest;
    if (bg && bg.complete && bg.naturalWidth > 0) {
      ctx.imageSmoothingEnabled = false;
      const scale = Math.max(this.height / bg.naturalHeight, 1.02);
      const drawW = Math.ceil(bg.naturalWidth * scale);
      const drawH = Math.ceil(bg.naturalHeight * scale);
      const span = drawW * 2;
      const baseScroll = ((this.scrollX * 0.45) % span + span) % span;
      const startX = -baseScroll - drawW;
      const drawY = Math.floor(this.height - drawH);

      for (let idx = 0; idx < 6; idx += 1) {
        const x = Math.floor(startX + idx * drawW);
        if (x > this.width + drawW) break;
        if (x + drawW < -drawW) continue;
        ctx.save();
        if (idx % 2 === 1) {
          ctx.translate(x + drawW, drawY);
          ctx.scale(-1, 1);
          ctx.drawImage(bg, 0, 0, drawW + 2, drawH);
        } else {
          ctx.drawImage(bg, x, drawY, drawW + 2, drawH);
        }
        ctx.restore();
      }
    } else {
      ctx.fillStyle = '#1b0d09';
      ctx.fillRect(0, 0, this.width, this.height);
    }

    if (this.difficultyId === 'mestre') {
      const grad = ctx.createLinearGradient(0, 0, 0, this.height);
      grad.addColorStop(0, 'rgba(180, 24, 0, 0.28)');
      grad.addColorStop(1, 'rgba(255, 110, 0, 0.24)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
    }
  }

  /** Camada de altitude e velocidade na Parte 2 (Voo): nuvens de fumaça laranja + riscos de vento */
  drawFlightAtmosphere(ctx) {
    ctx.save();
    // Nuvens de fumaça iluminadas passando em paralaxe rápida
    for (let i = 0; i < 6; i += 1) {
      const span = this.width + 260;
      const cx = span - (((this.scrollX * (0.85 + (i % 3) * 0.25) + i * 210) % span)) - 130;
      const cy = 62 + (i % 3) * 78;
      const r = 64 + (i % 2) * 28;
      const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, r);
      g.addColorStop(0, 'rgba(255, 165, 65, 0.2)');
      g.addColorStop(1, 'rgba(40, 12, 6, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 1.65, r * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Linhas de velocidade do vento passando pelo céu
    ctx.strokeStyle = 'rgba(255, 224, 150, 0.22)';
    ctx.lineWidth = 2;
    for (let k = 0; k < 8; k += 1) {
      const span = this.width + 180;
      const lx = span - (((this.time * (520 + k * 55) + k * 170) % span)) - 60;
      const ly = 90 + (k / 8) * (this.groundY - 120);
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + 46 + (k % 3) * 22, ly);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawHealOrbs(ctx) {
    this.healOrbs.forEach((o) => {
      const bob = Math.sin(o.phase) * 5;
      const y = o.y + bob;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(o.x, y, 2, o.x, y, 24);
      g.addColorStop(0, 'rgba(255, 255, 230, 0.96)');
      g.addColorStop(0.45, 'rgba(164, 255, 0, 0.72)');
      g.addColorStop(1, 'rgba(255, 140, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(o.x, y, 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#060708';
      ctx.font = '900 11px "Orbitron", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('+', o.x, y + 0.5);
      ctx.restore();
    });
  }

  drawBossLaser(ctx, boss) {
    const laserY = this.groundY - 20;
    const startX = boss.x + boss.facing * 44;
    const endX = boss.facing === -1 ? -40 : this.width + 40;
    const beamLen = Math.abs(endX - startX);
    const dir = boss.facing === -1 ? -1 : 1;

    if (boss.laserTelegraph > 0) {
      // CARREGAMENTO DO CANHÃO DE PLASMA: mira térmica + esfera de energia crescendo + feixes convergentes!
      const charge = Math.max(0, Math.min(1, 1 - boss.laserTelegraph / 0.88));
      const pulse = 0.5 + Math.sin(this.time * 42) * 0.45;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Faixa de alerta térmico rente ao chão
      const warnGrad = ctx.createLinearGradient(0, laserY - 14, 0, laserY + 14);
      warnGrad.addColorStop(0, 'rgba(255, 24, 46, 0)');
      warnGrad.addColorStop(0.5, `rgba(255, 42, 64, ${0.22 + charge * 0.3})`);
      warnGrad.addColorStop(1, 'rgba(255, 24, 46, 0)');
      ctx.fillStyle = warnGrad;
      ctx.fillRect(Math.min(startX, endX), laserY - 14, beamLen, 28);

      // Linha de mira laser fina pulsante
      ctx.strokeStyle = `rgba(255, 110, 120, ${0.5 + pulse * 0.45})`;
      ctx.lineWidth = 2.5 + charge * 2;
      ctx.setLineDash([14, 8]);
      ctx.beginPath();
      ctx.moveTo(startX, laserY);
      ctx.lineTo(endX, laserY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Esfera de plasma se concentrando na boca do canhão do Boss
      const orbR = 12 + charge * 24;
      const orbGrad = ctx.createRadialGradient(startX, laserY, 2, startX, laserY, orbR * 1.6);
      orbGrad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
      orbGrad.addColorStop(0.35, 'rgba(255, 92, 92, 0.86)');
      orbGrad.addColorStop(0.72, 'rgba(220, 16, 48, 0.48)');
      orbGrad.addColorStop(1, 'rgba(180, 0, 30, 0)');
      ctx.fillStyle = orbGrad;
      ctx.beginPath();
      ctx.arc(startX, laserY, orbR * 1.6, 0, Math.PI * 2);
      ctx.fill();

      // 6 arcos convergentes puxando energia para o canhão
      ctx.strokeStyle = 'rgba(255, 224, 180, 0.82)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i += 1) {
        const ang = (i / 6) * Math.PI * 2 + this.time * 7;
        const rOut = 48 * (1 - charge * 0.55);
        const rIn = 8 + charge * 8;
        ctx.beginPath();
        ctx.moveTo(startX + Math.cos(ang) * rOut, laserY + Math.sin(ang) * rOut);
        ctx.lineTo(startX + Math.cos(ang) * rIn, laserY + Math.sin(ang) * rIn);
        ctx.stroke();
      }
      ctx.restore();
    } else if (boss.laserActive > 0) {
      // FEIXE DE PLASMA CARMESIM DE ALTA POTÊNCIA (Multi-camadas + Hélice de Energia + Brilho no Chão!)
      const lifeRatio = Math.max(0.25, Math.min(1, boss.laserActive / 0.58));
      const flicker = 1 + Math.sin(this.time * 75) * 0.14;
      const minX = Math.min(startX, endX);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // 1) Halo carmesim externo amplo (gradiente vertical suave — zero shadowBlur!)
      const outerH = 38 * flicker * lifeRatio;
      const beamGrad = ctx.createLinearGradient(0, laserY - outerH, 0, laserY + outerH);
      beamGrad.addColorStop(0, 'rgba(200, 0, 40, 0)');
      beamGrad.addColorStop(0.24, 'rgba(255, 22, 58, 0.55)');
      beamGrad.addColorStop(0.5, 'rgba(255, 118, 64, 0.92)');
      beamGrad.addColorStop(0.76, 'rgba(255, 22, 58, 0.55)');
      beamGrad.addColorStop(1, 'rgba(200, 0, 40, 0)');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(minX, laserY - outerH, beamLen, outerH * 2);

      // 2) Corpo principal de plasma vermelho-laranja pulsante
      ctx.strokeStyle = 'rgba(255, 52, 62, 0.92)';
      ctx.lineWidth = 20 * flicker * lifeRatio;
      ctx.beginPath();
      ctx.moveTo(startX, laserY);
      ctx.lineTo(endX, laserY);
      ctx.stroke();

      // 3) Duas ondas helicoidais de energia correndo em alta velocidade ao longo do feixe!
      const steps = 18;
      for (let w = 0; w < 2; w += 1) {
        ctx.strokeStyle = w === 0 ? 'rgba(255, 232, 145, 0.88)' : 'rgba(255, 95, 135, 0.78)';
        ctx.lineWidth = w === 0 ? 3.2 : 2.4;
        ctx.beginPath();
        for (let s = 0; s <= steps; s += 1) {
          const t = s / steps;
          const bx = startX + dir * t * beamLen;
          const amp = (11 + Math.sin(t * Math.PI) * 5) * lifeRatio;
          const by = laserY + Math.sin(t * 16 - this.time * 38 + w * Math.PI) * amp;
          if (s === 0) ctx.moveTo(bx, by);
          else ctx.lineTo(bx, by);
        }
        ctx.stroke();
      }

      // 4) Núcleo branco incandescente central
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 8.5 * flicker * lifeRatio;
      ctx.beginPath();
      ctx.moveTo(startX, laserY);
      ctx.lineTo(endX, laserY);
      ctx.stroke();

      // 5) Explosão na boca do canhão + 2 anéis de recuo de energia
      const muzzleR = 46 * flicker;
      const muzzle = ctx.createRadialGradient(startX, laserY, 4, startX, laserY, muzzleR);
      muzzle.addColorStop(0, 'rgba(255, 255, 255, 1)');
      muzzle.addColorStop(0.36, 'rgba(255, 212, 120, 0.92)');
      muzzle.addColorStop(0.7, 'rgba(255, 28, 52, 0.65)');
      muzzle.addColorStop(1, 'rgba(180, 0, 20, 0)');
      ctx.fillStyle = muzzle;
      ctx.beginPath();
      ctx.arc(startX, laserY, muzzleR, 0, Math.PI * 2);
      ctx.fill();

      for (let rIdx = 0; rIdx < 2; rIdx += 1) {
        const ringOff = ((this.time * 240 + rIdx * 54) % 110) * dir;
        ctx.strokeStyle = rIdx === 0 ? 'rgba(255, 255, 235, 0.85)' : 'rgba(255, 85, 95, 0.72)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(startX + ringOff, laserY, 9, 24 * lifeRatio, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 6) Brilho de solo chamuscado + faíscas sob o feixe!
      ctx.fillStyle = 'rgba(255, 130, 42, 0.34)';
      ctx.fillRect(minX, this.groundY - 4, beamLen, 8);
      ctx.fillStyle = '#fff3b8';
      for (let sp = 0; sp < 8; sp += 1) {
        const sx = minX + ((sp * 97 + this.time * 420) % Math.max(40, beamLen));
        const sy = laserY + (Math.sin(this.time * 48 + sp * 3) * 14);
        ctx.fillRect(sx, sy, 5, 2.5);
      }

      ctx.restore();
    }
  }

  /**
   * BOSS FINAL EM PIXEL ART AUTÊNTICO (assets/sprites/vilgax-boss-atlas.png)
   * Renderizado com imageSmoothingEnabled = false na mesma escala pixel-art do Chama!
   */
  drawBossSprite(ctx, boss) {
    const img = this.assets.boss;
    if (!img || !img.complete || !boss) return;

    const isTransport =
      boss.mode === 'transport' ||
      boss.state === 'falling' ||
      boss.slamPhase === 'leap_up' ||
      boss.slamPhase === 'slam_down' ||
      (boss.mode === 'unfold' && (boss.unfoldT || 0) < 0.42);
    const isFrontPose =
      (boss.mode === 'unfold' && (boss.unfoldT || 0) >= 0.42 && (boss.unfoldT || 0) < 0.85) ||
      boss.state === 'staggered' ||
      boss.state === 'tornado_lifted' ||
      boss.slamPhase === 'charge' ||
      boss.shieldActive;

    let frame = BOSS_ATLAS.walk[boss.walkIdx % BOSS_ATLAS.walk.length];
    if (isTransport) {
      frame = BOSS_ATLAS.transport[0];
    } else if (isFrontPose) {
      frame = BOSS_ATLAS.front[0];
    }

    const scale = 1.78; // Exatamente a mesma densidade pixel-art do Chama!
    const dw = frame.w * scale;
    const dh = frame.h * scale;
    const facing = boss.facing === -1 ? -1 : 1;

    // Alvo vermelho pulsante no chão durante o Salto Sísmico (telegrafando onde o Boss vai cair!)
    if (boss.slamPhase === 'slam_down' || boss.slamPhase === 'leap_up') {
      ctx.save();
      const tx = boss.slamTargetX || boss.x;
      const pulse = 0.55 + Math.sin(this.time * 28) * 0.35;
      ctx.strokeStyle = `rgba(255, 42, 54, ${pulse})`;
      ctx.fillStyle = `rgba(255, 42, 54, ${pulse * 0.25})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(tx, this.groundY, 54, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(Math.round(boss.x), Math.round(boss.y));

    // Sombra no solo quando no chão
    if (!boss.lifted && boss.state !== 'falling' && boss.slamPhase !== 'leap_up' && boss.slamPhase !== 'slam_down') {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
      ctx.beginPath();
      ctx.ellipse(0, dh * 0.49, dw * 0.48, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rastro de fogo atmosférico caindo/saltando em Transport Mode!
    if (boss.state === 'falling' || boss.slamPhase === 'slam_down' || boss.slamPhase === 'leap_up') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const up = boss.slamPhase === 'leap_up';
      const g = ctx.createLinearGradient(0, up ? -30 : 48, 0, up ? 145 : -145);
      g.addColorStop(0, 'rgba(255, 248, 195, 0.92)');
      g.addColorStop(0.35, 'rgba(255, 115, 0, 0.72)');
      g.addColorStop(1, 'rgba(210, 18, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, up ? 40 : -35, 34, 88, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (boss.rot) ctx.rotate(boss.rot);

    // Vibração e flash mecânico durante a transformação Transport -> Attack Mode
    const vibX = boss.state === 'unfolding' || boss.slamPhase === 'charge' ? Math.sin(this.time * 58) * 3 : 0;
    const morphScaleX = boss.mode === 'unfold' ? 0.84 + (boss.unfoldT || 0) * 0.16 : 1;
    ctx.translate(vibX, 0);
    ctx.scale(facing * morphScaleX, 1);

    // Brilho vermelho ameaçador quando furioso (< 55% HP) ou telegrafando ataque
    if (boss.hp < boss.maxHp * 0.55 || boss.laserTelegraph > 0 || boss.slamPhase === 'charge') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const aura = ctx.createRadialGradient(0, -10, 8, 0, -10, 74);
      aura.addColorStop(0, boss.laserTelegraph > 0 ? 'rgba(255, 70, 82, 0.45)' : 'rgba(255, 50, 20, 0.28)');
      aura.addColorStop(1, 'rgba(255, 20, 0, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -10, 74, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Desenho Pixel Art nítido (nearest-neighbor, ZERO ctx.filter para 60 FPS estáveis!)
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, frame.x, frame.y, frame.w, frame.h, -dw * 0.5, -dh * 0.5, dw, dh);
    if (boss.hitFlash > 0 || (boss.mode === 'unfold' && Math.floor(this.time * 24) % 2 === 0)) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = boss.hitFlash > 0 ? 0.72 : 0.38;
      ctx.drawImage(img, frame.x, frame.y, frame.w, frame.h, -dw * 0.5, -dh * 0.5, dw, dh);
    }

    ctx.restore();

    // Escudo Térmico Hexagonal puro (sem texto!) com rachaduras progressivas enquanto o Jato o derrete
    if (boss.shieldActive && boss.state === 'combat') {
      drawThermalShield(
        ctx,
        {
          x: boss.x,
          y: boss.y - 4,
          shieldFlash: boss.shieldFlash,
          shieldHp: boss.shieldHp,
          shieldMaxHp: boss.shieldMaxHp
        },
        this.time,
        2.15
      );
    }
  }

  /** Ondas sísmicas flamejantes disparadas pelo Salto Sísmico do Boss (pule por cima!) */
  drawBossWaves(ctx) {
    this.bossWaves.forEach((w) => {
      const dir = Math.sign(w.vx) || 1;
      ctx.save();
      ctx.translate(w.x, w.y);
      ctx.scale(dir, 1);
      ctx.globalCompositeOperation = 'lighter';

      const g = ctx.createRadialGradient(4, -14, 3, 4, -14, 36);
      g.addColorStop(0, 'rgba(255, 250, 210, 0.96)');
      g.addColorStop(0.42, 'rgba(255, 92, 24, 0.85)');
      g.addColorStop(1, 'rgba(210, 12, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(4, -14, 36, 0, Math.PI * 2);
      ctx.fill();

      // Crista curvada tipo onda de choque energética
      ctx.fillStyle = '#ff3844';
      ctx.strokeStyle = '#fff4b8';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.quadraticCurveTo(4, -6, 20, -34 + Math.sin(this.time * 32) * 3);
      ctx.quadraticCurveTo(26, -10, 18, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
  }

  /**
   * VÓRTEX ORGÂNICO DE CINEMA DO FURACÃO DE FOGO (Camadas 3D 'back' e 'front' envolvendo o Boss!)
   * Nuvens de plasma/fogo turbulentas em rotação, curvas Bézier incandescentes suaves,
   * colar de tempestade de magma no chão, arcos de relâmpago térmico dourado e brasas giratórias!
   */
  drawFireTornado(ctx, layer = 'front') {
    const intensity = Math.min(1.3, this.tornadoIntensity);
    const fuel = Math.max(0, Math.min(1.2, this.tornadoFuelBlast || 0));
    const cx = this.boss ? (this.boss.x + this.player.x) * 0.5 : this.width * 0.5;
    const baseY = this.groundY + 10;
    const funnelH = Math.min(this.height + 70, 310 + intensity * (this.height * 0.74));
    const topY = baseY - funnelH;
    const tNow = this.time;
    const flameImg = this.assets.verticalFlame;
    const hasFlameAtlas = Boolean(flameImg && flameImg.complete && flameImg.naturalWidth > 0 && VERTICAL_FLAME_ATLAS.length > 0);

    // Funil orgânico serpenteando em S suave
    const spineX = (u) => cx + Math.sin(u * 3.8 - tNow * 7.8) * (12 + u * 28) * intensity;
    const radiusAt = (u) => (24 + Math.pow(u, 1.24) * 155) * (0.64 + intensity * 0.46);

    const drawVerticalFuelFlames = (pillars) => {
      if (!hasFlameAtlas) return;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.imageSmoothingEnabled = true;
      for (let i = 0; i < pillars.length; i += 1) {
        const p = pillars[i];
        const frameIdx = Math.floor((tNow * p.fps + p.phase) % VERTICAL_FLAME_ATLAS.length);
        const f = VERTICAL_FLAME_ATLAS[frameIdx];
        if (!f) continue;
        const boost = 1 + fuel * p.fuelBoost;
        const drawH = p.h * (0.72 + intensity * 0.36) * boost;
        const drawW = (f.w / f.h) * drawH * p.wScale;
        const px = cx + p.dx * (0.78 + intensity * 0.28);
        const py = baseY + p.dy;

        ctx.save();
        ctx.globalAlpha = Math.min(1, p.alpha * (0.78 + intensity * 0.24 + fuel * 0.28));
        ctx.translate(px, py);
        if (p.flip) ctx.scale(-1, 1);
        ctx.drawImage(flameImg, f.x, f.y, f.w, f.h, -drawW * 0.5, -drawH, drawW, drawH);
        ctx.restore();
      }
      ctx.restore();
    };

    ctx.save();

    if (layer === 'back') {
      // 1) Vinheta atmosférica escura-avermelhada para o fogo brilhar com contraste épico!
      const vig = ctx.createRadialGradient(cx, baseY - funnelH * 0.45, 70, cx, baseY - funnelH * 0.45, Math.max(this.width, this.height) * 0.85);
      vig.addColorStop(0, 'rgba(35, 8, 2, 0)');
      vig.addColorStop(1, `rgba(12, 3, 1, ${0.52 * Math.min(1, intensity)})`);
      ctx.fillStyle = vig;
      ctx.fillRect(-this.width, -this.height, this.width * 3, this.height * 3);

      // 2) Camada escura de fumaça vulcânica quente nas bordas traseiras do funil (dá volume real!)
      const smokePuffs = 26;
      for (let i = 0; i < smokePuffs; i += 1) {
        const u = ((tNow * 0.55 + i / smokePuffs) % 1);
        const ang = u * Math.PI * 5 - tNow * 8.5 + i * 1.3;
        const r = radiusAt(u) * 1.12;
        const px = spineX(u) + Math.cos(ang) * r * 0.82;
        const py = baseY - u * funnelH;
        const puffR = (26 + u * 54) * intensity;
        const sg = ctx.createRadialGradient(px, py, 4, px, py, puffR);
        sg.addColorStop(0, `rgba(125, 22, 4, ${0.58 * Math.min(1, intensity)})`);
        sg.addColorStop(0.6, `rgba(48, 10, 4, ${0.42 * Math.min(1, intensity)})`);
        sg.addColorStop(1, 'rgba(18, 4, 2, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(px, py, puffR, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalCompositeOperation = 'lighter';

      // 3) Clarão solar infernal no topo e cratera de magma pulsante no chão
      const skyGlow = ctx.createRadialGradient(spineX(1), topY + 28, 14, spineX(1), topY + 28, 290 * intensity);
      skyGlow.addColorStop(0, `rgba(255, 232, 130, ${0.55 * intensity})`);
      skyGlow.addColorStop(0.45, `rgba(255, 85, 0, ${0.35 * intensity})`);
      skyGlow.addColorStop(1, 'rgba(180, 12, 0, 0)');
      ctx.fillStyle = skyGlow;
      ctx.beginPath();
      ctx.ellipse(spineX(1), topY + 28, 320 * intensity, 125 * intensity, 0, 0, Math.PI * 2);
      ctx.fill();

      const baseGlow = ctx.createRadialGradient(cx, baseY, 8, cx, baseY, (195 + fuel * 85) * intensity);
      baseGlow.addColorStop(0, `rgba(255, 255, 235, ${Math.min(1, (0.88 + fuel * 0.2) * intensity)})`);
      baseGlow.addColorStop(0.32, `rgba(255, 140, 0, ${0.72 * intensity})`);
      baseGlow.addColorStop(0.7, `rgba(220, 28, 0, ${0.36 * intensity})`);
      baseGlow.addColorStop(1, 'rgba(160, 0, 0, 0)');
      ctx.fillStyle = baseGlow;
      ctx.beginPath();
      ctx.ellipse(cx, baseY, (195 + fuel * 80) * intensity, (38 + fuel * 20) * intensity, 0, 0, Math.PI * 2);
      ctx.fill();

      // 3B) EXPLOSÃO VERTICAL DE COMBUSTÍVEL (Coluna de detonação subindo do solo para alimentar o furacão!)
      const pillarPulse = 0.38 + fuel * 0.92 + Math.sin(tNow * 22) * 0.08;
      const outerW = (44 + fuel * 92) * intensity;
      const blastGrad = ctx.createLinearGradient(cx - outerW, baseY, cx + outerW, baseY);
      blastGrad.addColorStop(0, 'rgba(255, 50, 0, 0)');
      blastGrad.addColorStop(0.24, `rgba(255, 118, 0, ${Math.min(0.85, 0.42 * pillarPulse)})`);
      blastGrad.addColorStop(0.5, `rgba(255, 252, 215, ${Math.min(0.98, 0.72 * pillarPulse)})`);
      blastGrad.addColorStop(0.76, `rgba(255, 118, 0, ${Math.min(0.85, 0.42 * pillarPulse)})`);
      blastGrad.addColorStop(1, 'rgba(255, 50, 0, 0)');
      ctx.fillStyle = blastGrad;
      ctx.beginPath();
      ctx.moveTo(cx - outerW * 0.56, baseY);
      ctx.lineTo(cx - outerW * 1.15, topY);
      ctx.lineTo(cx + outerW * 1.15, topY);
      ctx.lineTo(cx + outerW * 0.56, baseY);
      ctx.closePath();
      ctx.fill();

      // Línguas verticais gigantes (18 frames) irrompendo da base atrás do Boss como combustível do vórtice!
      drawVerticalFuelFlames([
        { dx: -44, dy: 8, h: funnelH * 0.56, wScale: 1.45, fps: 18, phase: 2, flip: false, alpha: 0.78, fuelBoost: 0.34 },
        { dx: 44, dy: 8, h: funnelH * 0.54, wScale: 1.45, fps: 19, phase: 9, flip: true, alpha: 0.78, fuelBoost: 0.34 },
        { dx: 0, dy: 12, h: funnelH * 0.76, wScale: 1.75, fps: 22, phase: 0, flip: false, alpha: 0.88, fuelBoost: 0.42 }
      ]);

      // 4) Nuvens de fogo volumétricas girando na metade TRASEIRA do vórtice!
      const backPuffs = 34;
      for (let i = 0; i < backPuffs; i += 1) {
        const u = ((tNow * 0.85 + i / backPuffs) % 1);
        const ang = u * Math.PI * 6.2 - tNow * 10.5 + i * 2.1;
        if (Math.sin(ang) > 0.2) continue;
        const r = radiusAt(u) * (0.72 + (i % 3) * 0.14);
        const px = spineX(u) + Math.cos(ang) * r;
        const py = baseY - u * funnelH + Math.sin(ang) * (8 + u * 16);
        const puffR = (22 + u * 44) * (0.7 + intensity * 0.35);
        const fg = ctx.createRadialGradient(px, py, 2, px, py, puffR);
        fg.addColorStop(0, `rgba(255, 242, 165, ${0.65 * intensity})`);
        fg.addColorStop(0.42, `rgba(255, 118, 0, ${0.56 * intensity})`);
        fg.addColorStop(0.78, `rgba(215, 26, 0, ${0.32 * intensity})`);
        fg.addColorStop(1, 'rgba(160, 8, 0, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.ellipse(px, py, puffR * 1.25, puffR * 0.72, -0.25 * Math.cos(ang), 0, Math.PI * 2);
        ctx.fill();
      }

      // 5) Corrente interna incandescente suave no coração do funil
      const coreGrad = ctx.createLinearGradient(cx, baseY, cx, topY);
      coreGrad.addColorStop(0, `rgba(255, 255, 240, ${0.9 * intensity})`);
      coreGrad.addColorStop(0.5, `rgba(255, 200, 65, ${0.62 * intensity})`);
      coreGrad.addColorStop(1, `rgba(255, 85, 0, ${0.18 * intensity})`);
      ctx.strokeStyle = coreGrad;
      ctx.lineWidth = (22 + fuel * 18) * intensity;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= 20; i += 1) {
        const u = i / 20;
        const x = spineX(u) + Math.sin(u * 9 - tNow * 20) * (4 + u * 10);
        const y = baseY - u * funnelH;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // 6) Fitas suaves Bézier traseiras
      drawHelicalRibbons(ctx, 'back', spineX, radiusAt, baseY, funnelH, tNow, intensity);
    } else {
      ctx.globalCompositeOperation = 'lighter';

      // CAMADA FRONTAL: Nuvens flamejantes volumétricas + fitas suaves Bézier passando NA FRENTE do Boss!
      const frontPuffs = 32;
      for (let i = 0; i < frontPuffs; i += 1) {
        const u = ((tNow * 0.92 + i / frontPuffs) % 1);
        const ang = u * Math.PI * 6.5 - tNow * 11.5 + i * 2.4;
        if (Math.sin(ang) < -0.05) continue;
        const r = radiusAt(u) * (0.76 + (i % 3) * 0.14);
        const px = spineX(u) + Math.cos(ang) * r;
        const py = baseY - u * funnelH + Math.sin(ang) * (9 + u * 16);
        const puffR = (18 + u * 38) * (0.68 + intensity * 0.35);
        const fg = ctx.createRadialGradient(px, py, 2, px, py, puffR);
        fg.addColorStop(0, i % 3 === 0 ? `rgba(255, 255, 225, ${0.72 * intensity})` : `rgba(255, 225, 115, ${0.58 * intensity})`);
        fg.addColorStop(0.45, `rgba(255, 125, 0, ${0.48 * intensity})`);
        fg.addColorStop(1, 'rgba(215, 22, 0, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.ellipse(px, py, puffR * 1.4, puffR * 0.58, -0.22, 0, Math.PI * 2);
        ctx.fill();
      }

      // Fitas helicoidais Bézier orgânicas frontais
      drawHelicalRibbons(ctx, 'front', spineX, radiusAt, baseY, funnelH, tNow, intensity);

      // EXPLOSÃO VERTICAL DE COMBUSTÍVEL (Camada frontal: 5 chamas verticais animadas de 18 frames + anéis ascendentes!)
      drawVerticalFuelFlames([
        { dx: -74, dy: 10, h: funnelH * 0.34, wScale: 1.25, fps: 21, phase: 4, flip: false, alpha: 0.72, fuelBoost: 0.38 },
        { dx: 74, dy: 10, h: funnelH * 0.34, wScale: 1.25, fps: 20, phase: 11, flip: true, alpha: 0.72, fuelBoost: 0.38 },
        { dx: -28, dy: 6, h: funnelH * 0.48, wScale: 1.38, fps: 23, phase: 7, flip: true, alpha: 0.84, fuelBoost: 0.46 },
        { dx: 28, dy: 6, h: funnelH * 0.48, wScale: 1.38, fps: 22, phase: 14, flip: false, alpha: 0.84, fuelBoost: 0.46 },
        { dx: 0, dy: 4, h: funnelH * 0.62, wScale: 1.52, fps: 25, phase: 1, flip: false, alpha: 0.92, fuelBoost: 0.58 }
      ]);

      // Pulso de ignição vertical (jato branco-dourado + 3 anéis de choque subindo pelo funil!)
      if (fuel > 0.02) {
        const coreW = (18 + fuel * 46) * intensity;
        const jetGrad = ctx.createLinearGradient(cx, baseY, cx, topY);
        jetGrad.addColorStop(0, `rgba(255, 255, 250, ${0.95 * fuel})`);
        jetGrad.addColorStop(0.45, `rgba(255, 232, 115, ${0.78 * fuel})`);
        jetGrad.addColorStop(1, 'rgba(255, 95, 0, 0)');
        ctx.fillStyle = jetGrad;
        ctx.beginPath();
        ctx.moveTo(cx - coreW * 0.5, baseY);
        ctx.lineTo(cx - coreW * 1.2, topY);
        ctx.lineTo(cx + coreW * 1.2, topY);
        ctx.lineTo(cx + coreW * 0.5, baseY);
        ctx.closePath();
        ctx.fill();

        for (let rIdx = 0; rIdx < 3; rIdx += 1) {
          const rise = Math.max(0, Math.min(1, (1 - fuel) * 1.25 - rIdx * 0.16));
          if (rise <= 0 || rise >= 1) continue;
          const ry = baseY - rise * funnelH * 0.92;
          const rx = (52 + rise * 145) * intensity;
          const ringAlpha = (1 - rise) * fuel * 0.92;
          ctx.strokeStyle = rIdx === 0 ? `rgba(255, 255, 230, ${ringAlpha})` : `rgba(255, 165, 30, ${ringAlpha})`;
          ctx.lineWidth = (7 - rIdx * 1.6) * (1 - rise * 0.45);
          ctx.beginPath();
          ctx.ellipse(spineX(rise), ry, rx, rx * 0.24, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Relâmpagos térmicos dourados estalando pelo corpo do furacão!
      for (let bolt = 0; bolt < 3; bolt += 1) {
        if (Math.sin(tNow * 18 + bolt * 2.3) < 0.1) continue;
        ctx.strokeStyle = bolt === 0 ? `rgba(255, 255, 235, ${0.88 * intensity})` : `rgba(255, 210, 70, ${0.72 * intensity})`;
        ctx.lineWidth = bolt === 0 ? 3 : 2;
        ctx.beginPath();
        for (let s = 0; s <= 10; s += 1) {
          const u = s / 10;
          const jitter = Math.sin(tNow * 55 + s * 4.7 + bolt * 3) * (16 + u * 44);
          const x = spineX(u) + jitter;
          const y = baseY - u * funnelH;
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Colar tempestuoso de nuvens de fogo fervendo na base no chão!
      for (let c = 0; c < 10; c += 1) {
        const ang = (c / 10) * Math.PI * 2 + tNow * 6.2;
        const bx = cx + Math.cos(ang) * (54 + Math.sin(tNow * 12 + c) * 14) * intensity;
        const by = baseY - 6 + Math.sin(ang) * 14;
        const br = (22 + (c % 3) * 8) * intensity;
        const bg = ctx.createRadialGradient(bx, by, 2, bx, by, br);
        bg.addColorStop(0, `rgba(255, 250, 210, ${0.78 * intensity})`);
        bg.addColorStop(0.5, `rgba(255, 118, 0, ${0.58 * intensity})`);
        bg.addColorStop(1, 'rgba(200, 18, 0, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.ellipse(bx, by, br * 1.45, br * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 36 faíscas incandescentes girando em alta velocidade na frente do furacão
      for (let k = 0; k < 36; k += 1) {
        const u = ((tNow * (1.0 + (k % 4) * 0.24) + k * 0.137) % 1);
        const ang = u * Math.PI * 6 - tNow * (12 + (k % 3) * 2.5) + k * 1.7;
        if (Math.sin(ang) < -0.1) continue;
        const y = baseY - u * funnelH;
        const r = radiusAt(u) * (0.85 + (k % 3) * 0.16);
        const px = spineX(u) + Math.cos(ang) * r;
        const py = y + Math.sin(ang) * (10 + u * 16);
        ctx.strokeStyle = k % 3 === 0 ? `rgba(255, 255, 230, ${0.95 * intensity})` : `rgba(255, 188, 52, ${0.86 * intensity})`;
        ctx.lineWidth = (2.2 + (k % 3) * 1.2) * (1 - u * 0.25);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - Math.sin(ang) * 22, py + 15);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  drawTransformSpeedLines(ctx, accent) {
    ctx.save();
    ctx.translate(this.player.x, this.player.y - 38);
    ctx.fillStyle = 'rgba(8, 22, 10, 0.52)';
    ctx.fillRect(-this.width, -this.height, this.width * 2, this.height * 2);

    const rays = 24;
    for (let i = 0; i < rays; i += 1) {
      const ang = (i / rays) * Math.PI * 2 + this.time * 2.4;
      ctx.strokeStyle = i % 2 === 0 ? accent : 'rgba(240, 255, 180, 0.35)';
      ctx.globalAlpha = i % 2 === 0 ? 0.58 : 0.32;
      ctx.lineWidth = i % 2 === 0 ? 4 : 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * 42, Math.sin(ang) * 42);
      ctx.lineTo(Math.cos(ang) * 340, Math.sin(ang) * 340);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawSupernovaChargeAura(ctx, layer = 'back') {
    const intensity =
      this.phase === 'supernova_quote' || this.phase === 'supernova_implode'
        ? 1
        : Math.max(0, Math.min(1, this.supernovaCharge));
    if (intensity <= 0.02) return;

    const cx = this.player.x;
    const cy = this.player.y - 38;
    const baseY = this.player.y + 10;
    const auraImg = this.assets.supernovaAura;
    const hasAura = Boolean(auraImg && auraImg.complete && auraImg.naturalWidth > 0 && SUPERNOVA_AURA_ATLAS.length > 0);
    // Cresce suavemente de 0.78x até 2.05x e fica cada vez mais brilhante conforme carrega!
    const auraScale = 0.78 + intensity * 1.27 + Math.sin(this.time * 22) * (0.04 * intensity);
    const fps = 16 + intensity * 12;
    const frameIdx = Math.floor(this.time * fps) % SUPERNOVA_AURA_ATLAS.length;
    const fr = SUPERNOVA_AURA_ATLAS[frameIdx];

    ctx.save();

    if (layer === 'back') {
      // Escurecimento dramático ao redor para destacar o brilho solar crescente da Supernova
      ctx.fillStyle = `rgba(24, 5, 0, ${0.48 * intensity})`;
      ctx.fillRect(-this.width, -this.height, this.width * 3, this.height * 3);

      ctx.globalCompositeOperation = 'lighter';

      // Raios solares expansivos atrás do Chama
      ctx.save();
      ctx.translate(cx, cy);
      const rays = 18;
      for (let i = 0; i < rays; i += 1) {
        const ang = (i / rays) * Math.PI * 2 + this.time * (1.8 + intensity * 4.2);
        const len = (75 + intensity * 245) + Math.sin(this.time * 18 + i) * 24;
        const g = ctx.createLinearGradient(0, 0, Math.cos(ang) * len, Math.sin(ang) * len);
        g.addColorStop(0, `rgba(255, 255, 230, ${0.42 + intensity * 0.45})`);
        g.addColorStop(0.5, `rgba(255, 145, 0, ${0.25 + intensity * 0.35})`);
        g.addColorStop(1, 'rgba(255, 45, 0, 0)');
        ctx.strokeStyle = g;
        ctx.lineWidth = 3 + intensity * 8;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(ang) * len, Math.sin(ang) * len);
        ctx.stroke();
      }
      ctx.restore();

      // Clarão solar crescente (brilha muito mais perto de 100%!)
      const coreR = 46 + intensity * 125;
      const coreGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, coreR);
      coreGrad.addColorStop(0, `rgba(255, 255, 245, ${0.55 + intensity * 0.45})`);
      coreGrad.addColorStop(0.42, `rgba(255, 212, 62, ${0.38 + intensity * 0.48})`);
      coreGrad.addColorStop(0.78, `rgba(255, 86, 0, ${0.22 + intensity * 0.34})`);
      coreGrad.addColorStop(1, 'rgba(255, 40, 0, 0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
      ctx.fill();

      // Cratera luminosa pulsando nos pés do Chama
      const groundGlow = ctx.createRadialGradient(cx, baseY - 4, 4, cx, baseY - 4, (65 + intensity * 115));
      groundGlow.addColorStop(0, `rgba(255, 255, 230, ${0.5 + intensity * 0.48})`);
      groundGlow.addColorStop(0.5, `rgba(255, 130, 0, ${0.36 + intensity * 0.38})`);
      groundGlow.addColorStop(1, 'rgba(220, 25, 0, 0)');
      ctx.fillStyle = groundGlow;
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 4, 65 + intensity * 115, 18 + intensity * 24, 0, 0, Math.PI * 2);
      ctx.fill();

      // Domo animado "FIREY AURA" traseiro crescendo ao redor do Chama!
      if (hasAura && fr) {
        const dw = fr.w * auraScale;
        const dh = fr.h * auraScale;
        ctx.imageSmoothingEnabled = true;
        ctx.globalAlpha = Math.min(1, 0.55 + intensity * 0.45);
        ctx.drawImage(auraImg, fr.x, fr.y, fr.w, fr.h, cx - dw * 0.5, baseY - dh * 0.94, dw, dh);
      }
    } else {
      // CAMADA FRONTAL: fitas de fogo envolvendo a frente do Chama + brilho incandescente conforme sobe a carga!
      ctx.globalCompositeOperation = 'lighter';
      if (hasAura && fr) {
        const fr2 = SUPERNOVA_AURA_ATLAS[(frameIdx + 3) % SUPERNOVA_AURA_ATLAS.length];
        const dw = fr.w * auraScale * 1.04;
        const dh = fr.h * auraScale * 1.04;
        ctx.imageSmoothingEnabled = true;
        ctx.globalAlpha = Math.min(1, 0.32 + intensity * 0.56);
        ctx.drawImage(auraImg, fr2.x, fr2.y, fr2.w, fr2.h, cx - dw * 0.5, baseY - dh * 0.94, dw, dh);

        // Acima de 45% de carga, duplica o brilho solar aditivo para o Chama ficar radiante!
        if (intensity > 0.45) {
          const overdrive = (intensity - 0.45) / 0.55;
          ctx.globalAlpha = overdrive * 0.68;
          ctx.drawImage(auraImg, fr.x, fr.y, fr.w, fr.h, cx - dw * 0.54, baseY - dh * 0.97, dw * 1.08, dh * 1.08);
        }
      }

      // Halo branco-dourado ofuscante sobre o Chama próximo de 100%
      if (intensity > 0.55) {
        const over = (intensity - 0.55) / 0.45;
        const flareR = 44 + over * 78;
        const fg = ctx.createRadialGradient(cx, cy, 2, cx, cy, flareR);
        fg.addColorStop(0, `rgba(255, 255, 250, ${0.68 * over})`);
        fg.addColorStop(0.5, `rgba(255, 224, 108, ${0.38 * over})`);
        fg.addColorStop(1, 'rgba(255, 110, 0, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(cx, cy, flareR, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  drawForestGround(ctx) {
    const topEdge = this.groundY - 18;
    const frontLip = this.groundY + 18;

    // 1) Superfície de chão caminhável da floresta chamuscada (Ben e Chama pisam SOBRE este plano!)
    const turfGrad = ctx.createLinearGradient(0, topEdge, 0, frontLip);
    turfGrad.addColorStop(0, '#2c1710');
    turfGrad.addColorStop(0.28, '#4a2617');
    turfGrad.addColorStop(0.68, '#381b11');
    turfGrad.addColorStop(1, '#1f0d09');
    ctx.fillStyle = turfGrad;
    ctx.fillRect(-this.width, topEdge, this.width * 3, frontLip - topEdge);

    // Transição pixelada suave entre a mata queimada ao fundo e a trilha de terra
    const scrollPx = Math.floor((this.scrollX * 1.15) % 48);
    ctx.fillStyle = '#1b0d09';
    for (let x = -this.width - scrollPx; x < this.width * 2; x += 24) {
      const h = ((Math.abs(Math.floor(x / 24)) * 7) % 3) * 2 + 2;
      ctx.fillRect(Math.floor(x), topEdge - h, 14, h + 2);
    }

    // Textura pixel-art de terra batida, pedras chamuscadas e brasas na trilha (dá noção real de chão!)
    const tileW = 64;
    const offset = ((this.scrollX * 1.35) % tileW + tileW) % tileW;
    for (let x = -tileW - offset; x < this.width + tileW * 2; x += tileW) {
      const px = Math.floor(x);
      // Manchas de solo mais claro/quente
      ctx.fillStyle = 'rgba(116, 62, 34, 0.42)';
      ctx.fillRect(px + 6, Math.floor(this.groundY - 9), 22, 5);
      ctx.fillRect(px + 36, Math.floor(this.groundY + 1), 18, 4);

      // Pedrinhas escuras e raízes carbonizadas
      ctx.fillStyle = '#190b08';
      ctx.fillRect(px + 14, Math.floor(this.groundY - 2), 9, 4);
      ctx.fillRect(px + 44, Math.floor(this.groundY - 12), 11, 4);
      ctx.fillRect(px + 28, Math.floor(this.groundY + 7), 12, 4);

      // Pequenas brasas acesas na terra da floresta em chamas
      ctx.fillStyle = 'rgba(255, 112, 18, 0.55)';
      ctx.fillRect(px + 20, Math.floor(this.groundY - 6), 4, 2);
      ctx.fillRect(px + 52, Math.floor(this.groundY + 5), 5, 2);
    }

    // Borda frontal escura de rocha/barranco separando o chão da área inferior dos controles
    ctx.fillStyle = '#5c2b16';
    ctx.fillRect(-this.width, frontLip - 3, this.width * 3, 3);
    ctx.fillStyle = '#0c0504';
    ctx.fillRect(-this.width, frontLip, this.width * 3, 4);

    // Subsolo escuro abaixo do barranco (área dos controles touch)
    const subGrad = ctx.createLinearGradient(0, frontLip + 4, 0, this.height + 200);
    subGrad.addColorStop(0, '#180b08');
    subGrad.addColorStop(0.35, '#100706');
    subGrad.addColorStop(1, '#070303');
    ctx.fillStyle = subGrad;
    ctx.fillRect(-this.width, frontLip + 4, this.width * 3, this.height - frontLip + 240);
  }

  drawFlameJet(ctx) {
    const p = this.player;
    const ox = p.x + p.facing * 26;
    const oy = p.y - 36;
    const reach = 224 + Math.sin(this.time * 42) * 16;
    const flameAtlasImg = this.assets.verticalFlame;
    const hasAtlas = Boolean(flameAtlasImg && flameAtlasImg.complete && flameAtlasImg.naturalWidth > 0);
    const flameStamp = this.fxStamps?.flame;

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(p.facing, 1);
    ctx.globalCompositeOperation = 'lighter';

    // 1) Envelope volumétrico amplo de calor incandescente
    const haze = ctx.createLinearGradient(0, 0, reach + 24, 0);
    haze.addColorStop(0, 'rgba(255, 195, 48, 0.62)');
    haze.addColorStop(0.48, 'rgba(255, 78, 0, 0.42)');
    haze.addColorStop(1, 'rgba(200, 10, 0, 0)');
    ctx.fillStyle = haze;
    ctx.beginPath();
    ctx.moveTo(-6, -15);
    ctx.quadraticCurveTo(reach * 0.48, -58 + Math.sin(this.time * 28) * 10, reach + 18, -32);
    ctx.quadraticCurveTo(reach + 34, 0, reach + 18, 32);
    ctx.quadraticCurveTo(reach * 0.48, 58 + Math.cos(this.time * 28) * 10, -6, 15);
    ctx.closePath();
    ctx.fill();

    // 2) Línguas de fogo orgânicas animadas (atlas de chama rotacionado horizontalmente!)
    if (hasAtlas && VERTICAL_FLAME_ATLAS.length > 0) {
      ctx.imageSmoothingEnabled = true;
      for (let k = 0; k < 4; k += 1) {
        const prog = (this.time * 4.6 + k / 4) % 1;
        const fIdx = Math.floor((this.time * 24 + k * 5) % VERTICAL_FLAME_ATLAS.length);
        const f = VERTICAL_FLAME_ATLAS[fIdx];
        if (!f) continue;
        const px = 14 + prog * (reach * 0.72);
        const py = Math.sin(prog * 8 - this.time * 26 + k * 2) * (5 + prog * 11);
        const len = (58 + prog * 72);
        const thick = (f.w / f.h) * len * 1.45;

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(Math.PI * 0.5 + Math.sin(this.time * 22 + k) * 0.08);
        ctx.globalAlpha = Math.max(0.18, (1 - prog * 0.65) * 0.85);
        ctx.drawImage(flameAtlasImg, f.x, f.y, f.w, f.h, -thick * 0.5, -len, thick, len);
        ctx.restore();
      }
    }

    // 3) 4 rajadas curvas de chama contínua de alta pressão
    for (let i = 0; i < 4; i += 1) {
      const frac = i / 4;
      const tReach = reach * (0.76 + (i % 2) * 0.24);
      const wave1 = Math.sin(this.time * 34 + i * 1.9) * (13 + frac * 11);
      const wave2 = Math.cos(this.time * 29 + i * 2.3) * (17 + frac * 13);
      const spread = 13 + (i % 3) * 8;

      const grad = ctx.createLinearGradient(0, 0, tReach, 0);
      grad.addColorStop(0, 'rgba(255, 250, 205, 0.92)');
      grad.addColorStop(0.32, 'rgba(255, 152, 0, 0.84)');
      grad.addColorStop(0.75, 'rgba(235, 42, 0, 0.62)');
      grad.addColorStop(1, 'rgba(180, 12, 0, 0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -6.5);
      ctx.bezierCurveTo(tReach * 0.33, -spread + wave1 * 0.5, tReach * 0.68, -spread * 1.35 + wave2 * 0.6, tReach, wave2 * 0.42);
      ctx.bezierCurveTo(tReach * 0.68, spread * 1.35 + wave1 * 0.5, tReach * 0.33, spread + wave2 * 0.4, 0, 6.5);
      ctx.closePath();
      ctx.fill();
    }

    // 4) Bolhas incandescentes voando rápido no centro do jato (usando fxStamps pré-renderizado!)
    if (flameStamp) {
      for (let k = 0; k < 6; k += 1) {
        const progress = (this.time * 5.0 + k / 6) % 1;
        const px = progress * reach * 0.92;
        const py = Math.sin(progress * 10 - this.time * 26 + k) * (5 + progress * 15);
        const pr = (11 + progress * 16) * (1 - progress * 0.3);
        ctx.globalAlpha = Math.max(0.2, (1 - progress * 0.55) * 0.9);
        ctx.drawImage(flameStamp, px - pr, py - pr, pr * 2, pr * 2);
      }
      ctx.globalAlpha = 1;
    }

    // 5) Duas hélices de plasma branco-dourado espiralando dentro do jato
    for (let h = 0; h < 2; h += 1) {
      ctx.strokeStyle = h === 0 ? 'rgba(255, 252, 215, 0.85)' : 'rgba(255, 190, 42, 0.72)';
      ctx.lineWidth = h === 0 ? 3 : 2.2;
      ctx.beginPath();
      for (let s = 0; s <= 12; s += 1) {
        const u = s / 12;
        const sx = u * reach * 0.86;
        const sy = Math.sin(u * 13 - this.time * 36 + h * Math.PI) * (5 + u * 16);
        if (s === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }

    // 6) Núcleo branco-quente de maçarico + anéis de propulsão saindo das palmas do Chama!
    const core = ctx.createLinearGradient(0, 0, reach * 0.76, 0);
    core.addColorStop(0, 'rgba(255, 255, 250, 0.98)');
    core.addColorStop(0.45, 'rgba(255, 236, 138, 0.88)');
    core.addColorStop(1, 'rgba(255, 130, 0, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.quadraticCurveTo(reach * 0.36, -14 + Math.sin(this.time * 48) * 3.5, reach * 0.76, 0);
    ctx.quadraticCurveTo(reach * 0.36, 14 + Math.cos(this.time * 48) * 3.5, 0, 6.5);
    ctx.closePath();
    ctx.fill();

    for (let rIdx = 0; rIdx < 2; rIdx += 1) {
      const rp = (this.time * 4.2 + rIdx * 0.5) % 1;
      const rx = 10 + rp * 76;
      ctx.strokeStyle = `rgba(255, 244, 185, ${(1 - rp) * 0.82})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(rx, 0, 6 + rp * 5, 11 + rp * 18, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const muzzle = ctx.createRadialGradient(2, 0, 2, 2, 0, 32);
    muzzle.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
    muzzle.addColorStop(0.45, 'rgba(255, 220, 82, 0.82)');
    muzzle.addColorStop(1, 'rgba(255, 80, 0, 0)');
    ctx.fillStyle = muzzle;
    ctx.beginPath();
    ctx.arc(2, 0, 32, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawPlayer(ctx) {
    const p = this.player;
    const isBen = p.form === 'ben';
    const img = isBen ? this.assets.ben : this.assets.chama;
    const atlas = isBen ? BEN_ATLAS : CHAMA_ATLAS;
    const frames = atlas[p.anim] || atlas.stand || atlas.idle;
    if (!img || !img.complete || !frames || !frames.length) return;

    const frame = frames[p.frameIdx % frames.length];
    const scale = isBen ? 1.12 : 1.78;
    const dw = frame.w * scale;
    const dh = frame.h * scale;

    ctx.save();
    if (p.invuln > 0 && p.dashTimer <= 0 && Math.floor(this.time * 20) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    const inFlightPose = this.phase === 'act2_flight' || this.phase === 'act2_clear_rest';

    // Sombra de contato firme no chão (elimina qualquer sensação de "voar" sobre o solo e encolhe no pulo!)
    if (!inFlightPose) {
      const airH = Math.max(0, this.groundY - p.y);
      const shadowScale = Math.max(0.32, 1 - airH / 260);
      const shadowAlpha = Math.max(0.16, 0.58 - airH / 340);
      ctx.save();
      ctx.fillStyle = `rgba(6, 3, 2, ${shadowAlpha})`;
      ctx.beginPath();
      ctx.ellipse(Math.round(p.x), Math.round(this.groundY + 3), (isBen ? 21 : 24) * shadowScale, 6.2 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();
      if (!isBen && airH < 24) {
        ctx.fillStyle = `rgba(255, 118, 0, ${0.24 * shadowScale})`;
        ctx.beginPath();
        ctx.ellipse(Math.round(p.x), Math.round(this.groundY + 3), 26 * shadowScale, 7 * shadowScale, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (!isBen) {
      const cy = inFlightPose ? p.y : p.y - dh * 0.5;
      const auraR = p.dashTimer > 0 ? 64 : p.anim === 'supernova' ? 84 : p.doubleJumpFxTimer > 0 ? 58 : 46;
      const g = ctx.createRadialGradient(p.x, cy, 4, p.x, cy, auraR);
      if (this.detransformPulse > 0) {
        g.addColorStop(0, 'rgba(255, 50, 68, 0.72)');
        g.addColorStop(1, 'rgba(255, 20, 40, 0)');
      } else {
        g.addColorStop(0, p.anim === 'supernova' || p.dashTimer > 0 ? 'rgba(255, 252, 210, 0.88)' : 'rgba(255, 165, 25, 0.42)');
        g.addColorStop(1, 'rgba(255, 70, 0, 0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, cy, auraR, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(p.x), Math.round(p.y));
    ctx.scale(p.facing, 1);

    // PROPULSÃO DUPLA DE CHAMAS NOS PÉS (Pulo Duplo do Chama!)
    if (!isBen && !inFlightPose && p.doubleJumpFxTimer > 0) {
      const tRatio = Math.min(1, p.doubleJumpFxTimer / 0.36);
      const jetLen = (36 + Math.sin(this.time * 58) * 7) * (0.45 + tRatio * 0.72);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      [-10, 10].forEach((footX, idx) => {
        const sway = Math.sin(this.time * 52 + idx * 2.1) * 3.5;
        const outerGrad = ctx.createLinearGradient(footX, -4, footX, jetLen);
        outerGrad.addColorStop(0, `rgba(255, 255, 235, ${0.98 * tRatio})`);
        outerGrad.addColorStop(0.32, `rgba(255, 212, 62, ${0.88 * tRatio})`);
        outerGrad.addColorStop(0.7, `rgba(255, 88, 0, ${0.65 * tRatio})`);
        outerGrad.addColorStop(1, 'rgba(210, 16, 0, 0)');
        ctx.fillStyle = outerGrad;
        ctx.beginPath();
        ctx.moveTo(footX - 8, -2);
        ctx.quadraticCurveTo(footX - 11 + sway * 0.5, jetLen * 0.55, footX + sway, jetLen);
        ctx.quadraticCurveTo(footX + 11 + sway * 0.5, jetLen * 0.55, footX + 8, -2);
        ctx.closePath();
        ctx.fill();

        const coreGrad = ctx.createLinearGradient(footX, -2, footX, jetLen * 0.65);
        coreGrad.addColorStop(0, `rgba(255, 255, 255, ${0.98 * tRatio})`);
        coreGrad.addColorStop(0.6, `rgba(255, 240, 150, ${0.8 * tRatio})`);
        coreGrad.addColorStop(1, 'rgba(255, 160, 20, 0)');
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.moveTo(footX - 4, -2);
        ctx.lineTo(footX + sway * 0.4, jetLen * 0.65);
        ctx.lineTo(footX + 4, -2);
        ctx.closePath();
        ctx.fill();
      });
      ctx.restore();
    }

    // Cone de cometa flamejante rasgando o ar durante o Dash Explosivo no voo!
    if (!isBen && inFlightPose && p.dashTimer > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const cometGrad = ctx.createLinearGradient(58, 0, -135, 0);
      cometGrad.addColorStop(0, 'rgba(255, 255, 240, 0.96)');
      cometGrad.addColorStop(0.28, 'rgba(255, 215, 70, 0.85)');
      cometGrad.addColorStop(0.65, 'rgba(255, 92, 0, 0.55)');
      cometGrad.addColorStop(1, 'rgba(210, 18, 0, 0)');
      ctx.fillStyle = cometGrad;
      ctx.beginPath();
      ctx.moveTo(62, 0);
      ctx.quadraticCurveTo(8, -36, -135, -14 + Math.sin(this.time * 42) * 5);
      ctx.lineTo(-108, 0);
      ctx.lineTo(-135, 14 + Math.cos(this.time * 42) * 5);
      ctx.quadraticCurveTo(8, 36, 62, 0);
      ctx.closePath();
      ctx.fill();

      // Arco de choque branco-quente na ponta do avanço
      ctx.strokeStyle = 'rgba(255, 255, 240, 0.92)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(36, 0, 28, -Math.PI * 0.44, Math.PI * 0.44);
      ctx.stroke();
      ctx.restore();
    }

    // Pés firmemente plantados na superfície de terra (+4px dentro do plano de chão)
    const drawY = inFlightPose ? -dh * 0.5 : -dh + 4;
    ctx.drawImage(img, frame.x, frame.y, frame.w, frame.h, -dw * 0.5, drawY, dw, dh);
    ctx.restore();
  }

  drawProjectiles(ctx) {
    const img = this.assets.chama;
    if (!img || !img.complete) return;

    this.projectiles.forEach((b) => {
      const f = CHAMA_ATLAS.fireball[b.frame % CHAMA_ATLAS.fireball.length];
      const ang = Math.atan2(b.vy, b.vx);
      const s = 2.25;

      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(ang);
      ctx.globalCompositeOperation = 'lighter';

      const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
      halo.addColorStop(0, 'rgba(255, 244, 175, 0.85)');
      halo.addColorStop(0.42, 'rgba(255, 120, 0, 0.55)');
      halo.addColorStop(1, 'rgba(220, 20, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.fill();

      const tailLen = 54 + Math.sin(this.time * 42 + b.age * 14) * 10;
      const tailGrad = ctx.createLinearGradient(8, 0, -tailLen, 0);
      tailGrad.addColorStop(0, 'rgba(255, 238, 130, 0.92)');
      tailGrad.addColorStop(0.4, 'rgba(255, 110, 0, 0.78)');
      tailGrad.addColorStop(1, 'rgba(200, 18, 0, 0)');
      ctx.fillStyle = tailGrad;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.quadraticCurveTo(-tailLen * 0.25, -17 + Math.sin(this.time * 36) * 4, -tailLen, Math.sin(this.time * 28) * 5);
      ctx.quadraticCurveTo(-tailLen * 0.25, 17 + Math.cos(this.time * 36) * 4, 10, 0);
      ctx.closePath();
      ctx.fill();

      const innerTail = ctx.createLinearGradient(6, 0, -tailLen * 0.62, 0);
      innerTail.addColorStop(0, 'rgba(255, 255, 240, 0.96)');
      innerTail.addColorStop(0.55, 'rgba(255, 210, 60, 0.72)');
      innerTail.addColorStop(1, 'rgba(255, 120, 0, 0)');
      ctx.fillStyle = innerTail;
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.quadraticCurveTo(-tailLen * 0.22, -8, -tailLen * 0.62, 0);
      ctx.quadraticCurveTo(-tailLen * 0.22, 8, 8, 0);
      ctx.closePath();
      ctx.fill();

      ctx.globalCompositeOperation = 'source-over';
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, f.x, f.y, f.w, f.h, -(f.w * s) / 2, -(f.h * s) / 2, f.w * s, f.h * s);

      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255, 255, 235, 0.78)';
      ctx.beginPath();
      ctx.arc(2, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  drawEnemyShots(ctx) {
    if (!this.enemyShots.length) return;
    const stamps = this.fxStamps;
    ctx.save();
    for (let i = 0; i < this.enemyShots.length; i += 1) {
      const s = this.enemyShots[i];
      if (s.isBossOrb) {
        // Bola de Energia do Boss: rastro flamejante + esfera de plasma giratória de alto impacto!
        const ang = Math.atan2(s.vy, s.vx);
        const pulse = 1 + Math.sin(this.time * 24 + i) * 0.14;
        const size = s.r * 5.2 * pulse;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(stamps.bossOrb, s.x - size * 0.5, s.y - size * 0.5, size, size);
        // Rastro energético atrás da bola de energia do Boss
        ctx.translate(s.x, s.y);
        ctx.rotate(ang);
        ctx.fillStyle = 'rgba(255, 68, 42, 0.55)';
        ctx.beginPath();
        ctx.moveTo(s.r * 0.6, 0);
        ctx.lineTo(-s.r * 2.8, -s.r * 0.72);
        ctx.lineTo(-s.r * 2.8, s.r * 0.72);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 240, 185, 0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, s.r * 1.15, this.time * 12 + i, this.time * 12 + i + 2.2);
        ctx.stroke();
        ctx.restore();
      } else {
        const stamp = s.color === '#73e8ff' ? stamps.cyanOrb : stamps.redOrb;
        const size = s.r * 4.4;
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(stamp, s.x - size * 0.5, s.y - size * 0.5, size, size);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * 0.62, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawMeteors(ctx) {
    if (!this.meteors.length) return;
    const flameStamp = this.fxStamps.flame;
    ctx.save();
    for (let i = 0; i < this.meteors.length; i += 1) {
      const m = this.meteors[i];
      const glowSize = m.r * 4.6;
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(flameStamp, m.x - glowSize * 0.5, m.y - glowSize * 0.5, glowSize, glowSize);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#2d1410';
      ctx.strokeStyle = '#ff7b00';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  drawDebris(ctx) {
    if (!this.debris.length) return;
    ctx.save();
    ctx.strokeStyle = '#060708';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < this.debris.length; i += 1) {
      const d = this.debris[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, d.life * 1.4));
      ctx.translate(d.x, d.y);
      ctx.rotate(d.rot);
      ctx.fillStyle = d.color;
      ctx.fillRect(-d.w * 0.5, -d.h * 0.5, d.w, d.h);
      ctx.strokeRect(-d.w * 0.5, -d.h * 0.5, d.w, d.h);
      ctx.restore();
    }
    ctx.restore();
  }

  drawParticles(ctx) {
    if (!this.particles.length) return;
    const flameStamp = this.fxStamps.flame;

    // Passo 1: Chamas em batch único additive com sprite pré-renderizado (15x mais rápido que createRadialGradient!)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < this.particles.length; i += 1) {
      const pt = this.particles[i];
      if (pt.kind !== 'flame') continue;
      const ratio = Math.max(0, pt.life / pt.maxLife);
      const r = pt.size * (0.5 + ratio * 0.85);
      ctx.globalAlpha = ratio;
      ctx.drawImage(flameStamp, pt.x - r, pt.y - r, r * 2, r * 2);
    }
    ctx.restore();

    // Passo 2: Faíscas quadradas nítidas em batch único (sem save/restore por partícula!)
    ctx.save();
    for (let i = 0; i < this.particles.length; i += 1) {
      const pt = this.particles[i];
      if (pt.kind === 'flame') continue;
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size * 0.5, pt.y - pt.size * 0.5, pt.size, pt.size);
    }
    ctx.restore();
  }

  drawShockwaves(ctx) {
    if (!this.shockwaves.length) return;
    ctx.save();
    ctx.lineWidth = 5;
    for (let i = 0; i < this.shockwaves.length; i += 1) {
      const s = this.shockwaves[i];
      ctx.globalAlpha = Math.max(0, s.alpha);
      ctx.strokeStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawPopTexts(ctx) {
    if (!this.popTexts.length) return;
    ctx.save();
    ctx.font = '900 12px "Orbitron", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#060708';
    for (let i = 0; i < this.popTexts.length; i += 1) {
      const p = this.popTexts[i];
      ctx.globalAlpha = Math.max(0, Math.min(1, (p.life / p.maxLife) * 1.4));
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.restore();
  }

  drawSupernovaImplosion(ctx) {
    const cx = this.player.x;
    const cy = this.player.y - 42;
    const r = this.implosionRadius;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(255, 190, 42, 0.45)';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 252, 215, 0.96)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    const core = ctx.createRadialGradient(cx, cy, 2, cx, cy, 56);
    core.addColorStop(0, 'rgba(255, 255, 255, 1)');
    core.addColorStop(0.5, 'rgba(255, 224, 110, 0.85)');
    core.addColorStop(1, 'rgba(255, 90, 0, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawSupernovaSphere(ctx) {
    const p = this.player;
    const cx = p.x;
    const cy = p.y - 38;
    const r = this.supernovaBlastRadius;

    ctx.save();
    ctx.globalAlpha = this.supernovaBlastAlpha;
    ctx.globalCompositeOperation = 'lighter';

    const outer = ctx.createRadialGradient(cx, cy, r * 0.45, cx, cy, r * 1.18);
    outer.addColorStop(0, 'rgba(255, 120, 0, 0)');
    outer.addColorStop(0.65, 'rgba(255, 72, 0, 0.65)');
    outer.addColorStop(0.88, 'rgba(255, 215, 70, 0.78)');
    outer.addColorStop(1, 'rgba(255, 30, 0, 0)');
    ctx.fillStyle = outer;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.18, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(cx, cy);
    const spikes = 36;
    const coronaGrad = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r);
    coronaGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    coronaGrad.addColorStop(0.32, 'rgba(255, 244, 160, 0.98)');
    coronaGrad.addColorStop(0.62, 'rgba(255, 140, 12, 0.9)');
    coronaGrad.addColorStop(0.88, 'rgba(225, 36, 0, 0.68)');
    coronaGrad.addColorStop(1, 'rgba(180, 10, 0, 0)');
    ctx.fillStyle = coronaGrad;
    ctx.beginPath();
    for (let i = 0; i <= spikes; i += 1) {
      const ang = (i / spikes) * Math.PI * 2 + this.time * 0.8;
      const wobble = 1 + Math.sin(i * 3.7 + this.time * 18) * 0.14 + Math.cos(i * 6.2 - this.time * 24) * 0.08;
      const rr = r * wobble;
      const x = Math.cos(ang) * rr;
      const y = Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();

    const rays = 24;
    for (let i = 0; i < rays; i += 1) {
      const ang = (i / rays) * Math.PI * 2 + this.time * (i % 2 === 0 ? 1.5 : -0.9);
      const rayLen = r * (i % 3 === 0 ? 1.45 : 1.15);
      const rg = ctx.createLinearGradient(0, 0, Math.cos(ang) * rayLen, Math.sin(ang) * rayLen);
      rg.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
      rg.addColorStop(0.45, 'rgba(255, 215, 70, 0.65)');
      rg.addColorStop(1, 'rgba(255, 70, 0, 0)');
      ctx.strokeStyle = rg;
      ctx.lineWidth = i % 3 === 0 ? 16 : 7;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(ang) * rayLen, Math.sin(ang) * rayLen);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(255, 255, 240, 0.9)';
    ctx.lineWidth = Math.max(4, 14 * this.supernovaBlastAlpha);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
    ctx.restore();
  }

  /* ========================================================================
     HUD, BOSS BAR, VITÓRIA + SALVAMENTO DE RECORDE & CONTROLES
     ======================================================================== */
  updateHUD() {
    const c = this._hudCache || (this._hudCache = {});

    const hpPct = Math.max(0, Math.round(this.player.hp));
    if (c.hpPct !== hpPct) {
      c.hpPct = hpPct;
      if (this.hpBarEl) this.hpBarEl.style.width = `${hpPct}%`;
      if (this.hpTextEl) this.hpTextEl.textContent = `${hpPct}%`;
    }

    if (this.comboPillEl) {
      const showCombo = this.combo >= 3 && (this.phase === 'act1_ground' || this.phase === 'act2_flight');
      const comboKey = showCombo ? `1_${this.combo}` : '0';
      if (c.comboKey !== comboKey) {
        c.comboKey = comboKey;
        this.comboPillEl.classList.toggle('is-visible', showCombo);
        if (showCombo) this.comboPillEl.textContent = `COMBO ×${this.combo}`;
      }
    }

    if (this.boss && this.bossHpFillEl && this.bossHpTextEl) {
      const pct = Math.max(0, Math.min(100, Math.round((this.boss.hp / this.boss.maxHp) * 100)));
      if (c.bossPct !== pct) {
        c.bossPct = pct;
        this.bossHpFillEl.style.width = `${pct}%`;
        this.bossHpTextEl.textContent = `${pct}%`;
      }
    }

    // Atualiza o anel de limite e recarga curta do botão de Jato de Fogo (apenas quando muda!)
    if (this.jetRingEl && this.btnJet) {
      const fuelStep = Math.round(Math.max(0, Math.min(100, this.player.jetFuel ?? 100)));
      const overheated = Boolean(this.player.jetOverheated);
      if (c.fuelStep !== fuelStep) {
        c.fuelStep = fuelStep;
        if (!c.jetDashSet) {
          c.jetDashSet = true;
          this.jetRingEl.style.strokeDasharray = `${JET_RING_CIRCUMFERENCE}`;
        }
        this.jetRingEl.style.strokeDashoffset = `${(JET_RING_CIRCUMFERENCE * (1 - fuelStep / 100)).toFixed(1)}`;
      }
      if (c.overheated !== overheated) {
        c.overheated = overheated;
        this.btnJet.classList.toggle('is-recharging', overheated);
        if (this.jetLabelEl) {
          this.jetLabelEl.textContent = overheated ? 'Recarga' : 'Jato';
        }
      }
    }

    if (this.actLabelEl && this.goalLabelEl) {
      let actText = '';
      let goalText = '';
      if (this.phase === 'act1_ground' || this.phase === 'act1_clear_rest') {
        actText = 'PARTE 1 • CHÃO';
        goalText = this.phase === 'act1_clear_rest' ? 'ÁREA LIMPA!' : `Drones: ${this.actKills}/${this.cfg.act1Kills}`;
      } else if (this.phase === 'act2_flight' || this.phase === 'act2_takeoff' || this.phase === 'act2_clear_rest') {
        actText = 'PARTE 2 • VOO';
        goalText = this.phase === 'act2_clear_rest' ? 'CÉU LIMPO!' : `Aéreos: ${this.actKills}/${this.cfg.act2Kills}`;
      } else if (this.phase === 'climax_landing' || this.phase === 'climax_surround_hold') {
        actText = 'CERCO FINAL';
        goalText = 'SEGURE O FOGO!';
      } else if (this.phase === 'boss_fight' || this.phase === 'boss_intro') {
        actText = 'BOSS FINAL';
        goalText = 'ROBÔ VILGAX';
      } else if (this.phase === 'boss_tornado_hold' || this.phase === 'boss_tornado_blast') {
        actText = 'FINALIZAÇÃO!';
        goalText = 'FURACÃO DE FOGO!';
      } else if (this.phase.startsWith('supernova') || this.phase === 'detransform_ben' || this.phase === 'victory_dialog') {
        actText = 'SUPERNOVA!';
        goalText = 'VITÓRIA!';
      }
      if (actText && c.actText !== actText) {
        c.actText = actText;
        this.actLabelEl.textContent = actText;
      }
      if (goalText && c.goalText !== goalText) {
        c.goalText = goalText;
        this.goalLabelEl.textContent = goalText;
      }
    }
  }

  showActBanner() {
    this.actBannerEl?.classList.remove('is-visible');
  }

  showResultOverlay(victory) {
    this.paused = true;
    gameAudio.stopBgm();
    this.screenEl?.classList.remove('is-cutscene', 'is-supernova-cinematic', 'is-supernova-ready', 'is-flight-mode', 'is-tornado-mode');
    this.bossHudEl?.classList.remove('is-visible');
    this.btnSupernova?.classList.remove('is-ready', 'is-charging');

    const rank = !victory ? 'C' : this.player.hp >= 75 ? 'S' : this.player.hp >= 40 ? 'A' : 'B';
    const stars = !victory ? '☆☆☆' : rank === 'S' ? '★★★' : rank === 'A' ? '★★☆' : '★☆☆';

    if (victory) {
      gameAudio.playVictoryFanfare();
      const record = saveChamaRecord({
        rank,
        score: this.score,
        difficultyLabel: this.cfg.label.split(' ')[0]
      });
      if (typeof this.onRecordUpdated === 'function') {
        this.onRecordUpdated(record);
      }
    }

    const rankEl = document.getElementById('result-rank');
    const starsEl = document.getElementById('result-stars');
    const badgeEl = document.getElementById('result-badge');
    const titleEl = document.getElementById('result-title');
    const subEl = document.getElementById('result-subtitle');
    const scoreEl = document.getElementById('result-score');
    const killsEl = document.getElementById('result-kills');
    const diffEl = document.getElementById('result-diff');
    const cardEl = document.getElementById('result-card');

    if (cardEl) cardEl.classList.toggle('is-defeat', !victory);
    if (badgeEl) {
      badgeEl.textContent = victory ? 'MISSÃO CONCLUÍDA • SETOR YOSEMITE' : 'ALERTA DO OMNITRIX • RECARREGANDO';
    }
    if (rankEl) rankEl.textContent = rank;
    if (starsEl) starsEl.textContent = stars;
    if (titleEl) titleEl.textContent = victory ? 'VITÓRIA HEROICA!' : 'Omnitrix Descarregado';
    if (subEl) {
      subEl.textContent = victory
        ? `A Supernova e o Furacão de Fogo destruíram o Colosso de Vilgax! (Bônus ${this.cfg.scoreMult.toFixed(1)}x • Combo máx. ×${this.maxCombo})`
        : 'As forças de Vilgax foram intensas desta vez — tente novamente!';
    }
    if (scoreEl) scoreEl.textContent = String(this.score);
    if (killsEl) killsEl.textContent = String(this.killsTotal);
    if (diffEl) diffEl.textContent = this.cfg.label.split(' ')[0];

    this.resultOverlay?.classList.add('is-open');
  }

  togglePause() {
    if (!this.running || this.resultOverlay?.classList.contains('is-open')) return;
    this.paused = !this.paused;
    audio.playSelect();
    this.pauseOverlay?.classList.toggle('is-open', this.paused);
    if (this.paused) {
      gameAudio.stopBgm();
    } else if (this.phase === 'act1_ground') {
      gameAudio.startBgm('normal');
    } else if (this.phase === 'act2_flight') {
      gameAudio.startBgm('flight');
    } else if (this.phase === 'boss_fight') {
      gameAudio.startBgm('boss');
    }
  }

  bindControls() {
    window.addEventListener('keydown', (e) => {
      if (!this.running) return;
      if (e.code === 'KeyP') {
        this.togglePause();
        return;
      }
      if (e.code === 'Escape') {
        if (this.dialog.resolveFn) {
          this.dialog.handleTap();
        } else {
          this.togglePause();
        }
        return;
      }
      if (e.code === 'Enter' && this.dialog.resolveFn) {
        this.dialog.handleTap();
        return;
      }
      if (e.code === 'KeyJ' || e.code === 'Space') {
        this.fireQueued = true;
      }
      if ((e.code === 'ArrowUp' || e.code === 'KeyW') && !e.repeat) {
        this.jumpQueued = true;
      }
      this.keys[e.code] = true;
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    const updateJoyFromPointer = (clientX, clientY) => {
      if (!this.joystickEl || !this.knobEl) return;
      const rect = this.joystickEl.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const maxR = rect.width * 0.36;
      const rawX = clientX - cx;
      const rawY = clientY - cy;
      const dist = Math.hypot(rawX, rawY) || 1;
      const clamped = Math.min(dist, maxR);
      const nx = (rawX / dist) * (clamped / maxR);
      const ny = (rawY / dist) * (clamped / maxR);

      this.joy.dx = nx;
      this.joy.dy = ny;
      this.knobEl.style.transform = `translate(${nx * maxR}px, ${ny * maxR}px)`;
    };

    this.joystickEl?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.joystickEl.setPointerCapture(e.pointerId);
      this.joy.active = true;
      this.joy.pointerId = e.pointerId;
      updateJoyFromPointer(e.clientX, e.clientY);
    });

    this.joystickEl?.addEventListener('pointermove', (e) => {
      if (!this.joy.active || e.pointerId !== this.joy.pointerId) return;
      e.preventDefault();
      updateJoyFromPointer(e.clientX, e.clientY);
    });

    const resetJoy = (e) => {
      if (e.pointerId !== this.joy.pointerId) return;
      this.joy.active = false;
      this.joy.pointerId = null;
      this.joy.dx = 0;
      this.joy.dy = 0;
      if (this.knobEl) this.knobEl.style.transform = 'translate(0px, 0px)';
    };
    this.joystickEl?.addEventListener('pointerup', resetJoy);
    this.joystickEl?.addEventListener('pointercancel', resetJoy);

    const bindHoldBtn = (el, key) => {
      if (!el) return;
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        el.setPointerCapture(e.pointerId);
        this.touchHeld[key] = true;
        if (key === 'fireball') this.fireQueued = true;
        if (key === 'jump') this.jumpQueued = true;
        el.classList.add('is-held');
      });
      const release = () => {
        this.touchHeld[key] = false;
        el.classList.remove('is-held');
      };
      el.addEventListener('pointerup', release);
      el.addEventListener('pointercancel', release);
    };

    bindHoldBtn(this.btnFireball, 'fireball');
    bindHoldBtn(this.btnJet, 'jet');
    bindHoldBtn(this.btnJump, 'jump');
    bindHoldBtn(this.btnSupernova, 'supernova');

    this.skipIntroBtn?.addEventListener('click', () => this.skipIntroNow());
    document.getElementById('btn-game-pause')?.addEventListener('click', () => this.togglePause());
    document.getElementById('btn-pause-resume')?.addEventListener('click', () => this.togglePause());
    document.getElementById('btn-pause-restart')?.addEventListener('click', () => {
      audio.playSelect();
      this.start(this.difficultyId);
    });
    document.getElementById('btn-pause-exit')?.addEventListener('click', () => {
      audio.playBack();
      this.stop();
      if (typeof this.onExit === 'function') this.onExit();
    });

    document.getElementById('btn-result-replay')?.addEventListener('click', () => {
      audio.playSelect();
      this.start(this.difficultyId);
    });
    document.getElementById('btn-result-exit')?.addEventListener('click', () => {
      audio.playBack();
      this.stop();
      if (typeof this.onExit === 'function') this.onExit();
    });
  }

  wait(ms) {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }
}

/**
 * Desenha 5 fitas helicoidais 3D orgânicas (curvas Bézier suaves) subindo pelo funil do Furacão de Fogo.
 * Separa segmentos traseiros (layer === 'back') e frontais (layer === 'front') para envolver o Boss!
 */
function drawHelicalRibbons(ctx, layer, spineX, radiusAt, baseY, funnelH, tNow, intensity) {
  const ribbons = 5;
  const segs = 44;
  const isFront = layer === 'front';

  for (let rIdx = 0; rIdx < ribbons; rIdx += 1) {
    const phase = (rIdx / ribbons) * Math.PI * 2;
    const turns = 2.2 + (rIdx % 2) * 0.35;
    const spinSpeed = 10.5 + (rIdx % 3) * 1.2;
    const radScale = 0.84 + (rIdx % 3) * 0.1;

    // Coleta blocos contínuos de pontos visíveis para traçar curvas Bézier suaves (sem quinas retas!)
    const chunks = [];
    let current = [];
    for (let s = 0; s <= segs; s += 1) {
      const u = s / segs;
      const ang = phase + u * Math.PI * 2 * turns - tNow * spinSpeed;
      const depth = Math.sin(ang);
      const visible = isFront ? depth >= -0.04 : depth <= 0.04;
      if (visible) {
        const r = radiusAt(u) * radScale;
        current.push({
          x: spineX(u) + Math.cos(ang) * r,
          y: baseY - u * funnelH + depth * (10 + u * 16),
          u
        });
      } else if (current.length > 2) {
        chunks.push(current);
        current = [];
      } else {
        current = [];
      }
    }
    if (current.length > 2) chunks.push(current);

    const passes = isFront
      ? [
          { wBase: 16, color: `rgba(255, 110, 0, ${0.42 * intensity})` },
          { wBase: 7, color: `rgba(255, 224, 115, ${0.58 * intensity})` },
          { wBase: 2.5, color: `rgba(255, 252, 225, ${0.65 * intensity})` }
        ]
      : [
          { wBase: 15, color: `rgba(205, 32, 0, ${0.38 * intensity})` },
          { wBase: 6, color: `rgba(255, 130, 15, ${0.42 * intensity})` }
        ];

    passes.forEach(({ wBase, color }) => {
      ctx.strokeStyle = color;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      chunks.forEach((pts) => {
        const midU = pts[Math.floor(pts.length * 0.5)].u;
        ctx.lineWidth = Math.max(2, wBase * (0.55 + midU * 0.72) * Math.min(1.1, intensity));
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let k = 1; k < pts.length - 1; k += 1) {
          const mx = (pts[k].x + pts[k + 1].x) * 0.5;
          const my = (pts[k].y + pts[k + 1].y) * 0.5;
          ctx.quadraticCurveTo(pts[k].x, pts[k].y, mx, my);
        }
        const last = pts[pts.length - 1];
        ctx.lineTo(last.x, last.y);
        ctx.stroke();
      });
    });
  }
}
