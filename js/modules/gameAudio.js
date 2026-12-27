/**
 * BEN 10 - HERO TIME! — EFEITOS SONOROS DE COMBATE E CUTSCENE (Web Audio API)
 * Reutiliza o contexto e preferência de áudio do módulo principal audio.js.
 */

import { audio } from './audio.js';

export const gameAudio = {
  /** Disparo de Bola de Fogo do Chama */
  playFireball() {
    const ctx = audio.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.14);

    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);

    if (audio.noiseBuffer) {
      const n = ctx.createBufferSource();
      n.buffer = audio.noiseBuffer;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(980, now);
      f.frequency.exponentialRampToValueAtTime(340, now + 0.14);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.11, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      n.connect(f);
      f.connect(ng);
      ng.connect(ctx.destination);
      n.start(now);
      n.stop(now + 0.16);
    }
  },

  /** Pulso curto do Jato de Fogo contínuo (chamado periodicamente enquanto segura) */
  playFlameJetTick() {
    const ctx = audio.ensureContext();
    if (!ctx || !audio.noiseBuffer) return;
    const now = ctx.currentTime;

    const n = ctx.createBufferSource();
    n.buffer = audio.noiseBuffer;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(620 + Math.random() * 260, now);
    f.Q.value = 1.1;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(0.12, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    n.connect(f);
    f.connect(g);
    g.connect(ctx.destination);
    n.start(now);
    n.stop(now + 0.14);
  },

  /** Explosão metálica de robô de Vilgax derrotado */
  playRobotExplode() {
    audio.vibrate(24);
    const ctx = audio.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const boom = ctx.createOscillator();
    const bg = ctx.createGain();
    boom.type = 'triangle';
    boom.frequency.setValueAtTime(140, now);
    boom.frequency.exponentialRampToValueAtTime(36, now + 0.28);
    bg.gain.setValueAtTime(0.16, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    boom.connect(bg);
    bg.connect(ctx.destination);
    boom.start(now);
    boom.stop(now + 0.31);

    if (audio.noiseBuffer) {
      const n = ctx.createBufferSource();
      n.buffer = audio.noiseBuffer;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(1600, now);
      f.frequency.exponentialRampToValueAtTime(220, now + 0.28);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.18, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      n.connect(f);
      f.connect(ng);
      ng.connect(ctx.destination);
      n.start(now);
      n.stop(now + 0.31);
    }
  },

  /** Laser de drone inimigo */
  playEnemyLaser() {
    const ctx = audio.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.exponentialRampToValueAtTime(380, now + 0.11);
    g.gain.setValueAtTime(0.045, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  },

  /** Dano recebido pelo Chama */
  playPlayerHit() {
    audio.vibrate([30, 20, 30]);
    const ctx = audio.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(70, now + 0.16);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  },

  /** Carga crescente da Supernova: turbina de plasma + pulso subgrave + brilho harmônico */
  playSupernovaCharge(progress) {
    const ctx = audio.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Turbina solar subindo de afinação
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc2.type = 'triangle';
    const baseFreq = 190 + progress * 940;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.22, now + 0.12);
    osc2.frequency.setValueAtTime(baseFreq * 1.5, now);
    osc2.frequency.exponentialRampToValueAtTime(baseFreq * 1.82, now + 0.12);

    const lp = ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.setValueAtTime(600 + progress * 2400, now);
    lp.Q.value = 1.6;

    g.gain.setValueAtTime(0.055 + progress * 0.04, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    osc.connect(lp);
    osc2.connect(lp);
    lp.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.14);
    osc2.stop(now + 0.14);

    // 2. Pulso cardíaco de energia (sub-throb)
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(68 + progress * 52, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.11);
    sg.gain.setValueAtTime(0.08 + progress * 0.05, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    sub.connect(sg);
    sg.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.13);
  },

  /** EXPLOSÃO COLOSSAL DA SUPERNOVA (Implosão -> Sub-Boom -> Rugido Solar -> Acorde Estelar) */
  playSupernovaBlast() {
    audio.vibrate([40, 30, 90, 25, 160, 40, 90]);
    const ctx = audio.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // FASE 1 (0.00s - 0.13s): Sucção / Implosão rápida puxando o ar para o núcleo!
    if (audio.noiseBuffer) {
      const suck = ctx.createBufferSource();
      suck.buffer = audio.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(280, now);
      hp.frequency.exponentialRampToValueAtTime(3400, now + 0.12);
      hp.Q.value = 2.2;
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.01, now);
      sg.gain.exponentialRampToValueAtTime(0.22, now + 0.11);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      suck.connect(hp);
      hp.connect(sg);
      sg.connect(ctx.destination);
      suck.start(now);
      suck.stop(now + 0.15);
    }

    const boomT = now + 0.13;

    // FASE 2: Impacto Sísmico Duplo (Sub-grave + Onda de Choque)
    [
      { f0: 190, f1: 24, dur: 1.35, gain: 0.34, type: 'sine' },
      { f0: 98, f1: 28, dur: 1.05, gain: 0.2, type: 'triangle' }
    ].forEach((cfg) => {
      const sub = ctx.createOscillator();
      const subG = ctx.createGain();
      sub.type = cfg.type;
      sub.frequency.setValueAtTime(cfg.f0, boomT);
      sub.frequency.exponentialRampToValueAtTime(cfg.f1, boomT + cfg.dur);
      subG.gain.setValueAtTime(0.001, boomT);
      subG.gain.linearRampToValueAtTime(cfg.gain, boomT + 0.025);
      subG.gain.exponentialRampToValueAtTime(0.001, boomT + cfg.dur);
      sub.connect(subG);
      subG.connect(ctx.destination);
      sub.start(boomT);
      sub.stop(boomT + cfg.dur + 0.05);
    });

    // FASE 3: Rugido de Plasma + Estalo Incandescente de Estrela (Dual Noise Sweep)
    if (audio.noiseBuffer) {
      // Rugido profundo de fogo solar
      const roar = ctx.createBufferSource();
      roar.buffer = audio.noiseBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(3800, boomT);
      lp.frequency.exponentialRampToValueAtTime(240, boomT + 1.65);
      const rg = ctx.createGain();
      rg.gain.setValueAtTime(0.001, boomT);
      rg.gain.linearRampToValueAtTime(0.36, boomT + 0.03);
      rg.gain.exponentialRampToValueAtTime(0.001, boomT + 1.7);
      roar.connect(lp);
      lp.connect(rg);
      rg.connect(ctx.destination);
      roar.start(boomT);
      roar.stop(boomT + 1.75);

      // Vento estelar agudo / crepitar de brasas
      const crackle = ctx.createBufferSource();
      crackle.buffer = audio.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2600, boomT + 0.04);
      bp.frequency.exponentialRampToValueAtTime(720, boomT + 1.45);
      bp.Q.value = 1.4;
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.22, boomT + 0.04);
      cg.gain.exponentialRampToValueAtTime(0.001, boomT + 1.5);
      crackle.connect(bp);
      bp.connect(cg);
      cg.connect(ctx.destination);
      crackle.start(boomT + 0.04);
      crackle.stop(boomT + 1.55);
    }

    // FASE 4: Acorde Solar Pyronita Brilhante (expansão luminosa cinematográfica!)
    [220, 329.63, 440, 659.25, 880, 1318.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq * 0.92, boomT + 0.02);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.32, boomT + 1.25);

      const peak = idx < 3 ? 0.052 : 0.036;
      g.gain.setValueAtTime(0.001, boomT + 0.02);
      g.gain.linearRampToValueAtTime(peak, boomT + 0.14);
      g.gain.exponentialRampToValueAtTime(0.001, boomT + 1.55);

      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(boomT + 0.02);
      osc.stop(boomT + 1.6);
    });
  },

  /** Fanfarra heróica de vitória */
  playVictoryFanfare() {
    const ctx = audio.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const t = now + i * 0.11;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.exponentialRampToValueAtTime(0.11, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + (i === 3 ? 0.55 : 0.16));
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + (i === 3 ? 0.58 : 0.18));
    });
  },

  /** Bips vermelhos clássicos + destransformação do Omnitrix de volta para o Ben */
  playOmnitrixTimeout() {
    audio.vibrate([25, 40, 25, 40, 50]);
    const ctx = audio.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 3 bips clássicos de alerta vermelho
    [0, 0.17, 0.34].forEach((offset) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(760, t);
      osc.frequency.setValueAtTime(540, t + 0.06);
      g.gain.setValueAtTime(0.075, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.13);
    });

    // Descida de energia (power-down da destransformação)
    const pd = ctx.createOscillator();
    const pdG = ctx.createGain();
    pd.type = 'sawtooth';
    pd.frequency.setValueAtTime(520, now + 0.52);
    pd.frequency.exponentialRampToValueAtTime(95, now + 1.05);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1400, now + 0.52);
    lp.frequency.exponentialRampToValueAtTime(220, now + 1.05);

    pdG.gain.setValueAtTime(0.11, now + 0.52);
    pdG.gain.exponentialRampToValueAtTime(0.001, now + 1.08);

    pd.connect(lp);
    lp.connect(pdG);
    pdG.connect(ctx.destination);
    pd.start(now + 0.52);
    pd.stop(now + 1.1);
  },

  /** Som metálico/energético de ricochete quando Bola de Fogo bate em drone com Escudo Térmico (só morre com Jato!) */
  playShieldDeflect() {
    const ctx = audio.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    [1180, 1760].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.45, now + 0.11);
      g.gain.setValueAtTime(0.065, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.14);
    });
  },

  /** Som de Dash Flamejante (esquiva rápida no voo) */
  playFlameDash() {
    audio.vibrate(14);
    const ctx = audio.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (audio.noiseBuffer) {
      const n = ctx.createBufferSource();
      n.buffer = audio.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1600, now);
      bp.frequency.exponentialRampToValueAtTime(420, now + 0.18);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.14, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      n.connect(bp);
      bp.connect(ng);
      ng.connect(ctx.destination);
      n.start(now);
      n.stop(now + 0.21);
    }

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.16);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  },

  /** Som cristalino-quente de Absorção de Fogo (cura de HP) */
  playHealAbsorb() {
    const ctx = audio.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 659.25, 880].forEach((f, i) => {
      const t = now + i * 0.055;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.12, t + 0.14);
      g.gain.setValueAtTime(0.075, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  },

  /** Impacto sísmico da chegada do Boss (Colosso de Vilgax) */
  playBossStomp() {
    audio.vibrate([45, 25, 65]);
    const ctx = audio.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(26, now + 0.45);
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.5);
  },

  /** Rugido espiralado do FURACÃO DE FOGO finalizando o Boss! */
  playFireTornado() {
    audio.vibrate([30, 20, 40, 20, 90]);
    const ctx = audio.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (audio.noiseBuffer) {
      const n = ctx.createBufferSource();
      n.buffer = audio.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(340, now);
      bp.frequency.exponentialRampToValueAtTime(1950, now + 0.65);
      bp.frequency.exponentialRampToValueAtTime(480, now + 1.35);
      bp.Q.value = 1.9;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.01, now);
      ng.gain.linearRampToValueAtTime(0.28, now + 0.18);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 1.38);
      n.connect(bp);
      bp.connect(ng);
      ng.connect(ctx.destination);
      n.start(now);
      n.stop(now + 1.4);
    }

    [260, 390, 520].forEach((f) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 2.1, now + 1.15);
      g.gain.setValueAtTime(0.032, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.25);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.3);
    });
  },

  /* ========================================================================
     TRILHA DE AÇÃO PROCEDURAL LEVE (ESTILO BEN 10 CLÁSSICO — WEB AUDIO)
     ======================================================================== */
  _bgmTimer: null,
  _bgmStep: 0,
  _bgmIntensity: 'normal', // 'normal' | 'flight' | 'boss'

  startBgm(intensity = 'normal') {
    this._bgmIntensity = intensity;
    if (this._bgmTimer) return;
    this._bgmStep = 0;
    const bassLine = [110, 110, 130.81, 146.83, 110, 110, 164.81, 146.83];
    const leadLine = [440, 0, 523.25, 0, 587.33, 523.25, 440, 392];

    const tick = () => {
      if (!this._bgmTimer) return;
      const intervalMs = this._bgmIntensity === 'boss' ? 175 : this._bgmIntensity === 'flight' ? 195 : 225;
      if (audio.enabled) {
        const ctx = audio.ensureContext();
        if (ctx && ctx.state === 'running') {
          const now = ctx.currentTime;
          const idx = this._bgmStep % bassLine.length;

          // Baixo eletrônico pulsante
          const bass = ctx.createOscillator();
          const bg = ctx.createGain();
          const blp = ctx.createBiquadFilter();
          bass.type = 'sawtooth';
          bass.frequency.setValueAtTime(
            bassLine[idx] * (this._bgmIntensity === 'boss' ? 0.89 : 1),
            now
          );
          blp.type = 'lowpass';
          blp.frequency.value = this._bgmIntensity === 'boss' ? 540 : 420;
          bg.gain.setValueAtTime(0.032, now);
          bg.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
          bass.connect(blp);
          blp.connect(bg);
          bg.connect(ctx.destination);
          bass.start(now);
          bass.stop(now + 0.16);

          // Destaque rítmico agudo suave (estilo tema sci-fi Ben 10)
          const leadFreq = leadLine[idx];
          if (leadFreq > 0 && (this._bgmIntensity !== 'normal' || idx % 2 === 0)) {
            const lead = ctx.createOscillator();
            const lg = ctx.createGain();
            lead.type = 'triangle';
            lead.frequency.setValueAtTime(leadFreq, now);
            lg.gain.setValueAtTime(0.015, now);
            lg.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
            lead.connect(lg);
            lg.connect(ctx.destination);
            lead.start(now);
            lead.stop(now + 0.13);
          }

          // Batida percussiva leve nos tempos pares
          if (idx % 2 === 0) {
            const kick = ctx.createOscillator();
            const kg = ctx.createGain();
            kick.type = 'sine';
            kick.frequency.setValueAtTime(125, now);
            kick.frequency.exponentialRampToValueAtTime(42, now + 0.08);
            kg.gain.setValueAtTime(0.055, now);
            kg.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
            kick.connect(kg);
            kg.connect(ctx.destination);
            kick.start(now);
            kick.stop(now + 0.1);
          }
        }
      }
      this._bgmStep += 1;
      this._bgmTimer = window.setTimeout(tick, intervalMs);
    };

    this._bgmTimer = window.setTimeout(tick, 180);
  },

  setBgmIntensity(intensity) {
    this._bgmIntensity = intensity;
  },

  stopBgm() {
    if (this._bgmTimer) {
      window.clearTimeout(this._bgmTimer);
      this._bgmTimer = null;
    }
  }
};
