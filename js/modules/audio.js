/**
 * BEN 10 - HERO TIME! — SINTETIZADOR DE ÁUDIO AVANÇADO V3 (Web Audio API)
 * Novos sons exclusivos para movimentação fluida do Omnitrix (ir ao Chama / voltar ao Padrão),
 * erupção vulcânica na dificuldade Mestre, pop-up pneumático e alerta vermelho.
 */

const AUDIO_STORAGE_KEY = 'ben10_herotime_audio';

class HeroTimeAudio {
  constructor() {
    this.ctx = null;
    this.noiseBuffer = null;
    this.enabled = this.loadPreference();
    this.lastHoverAt = 0;
  }

  loadPreference() {
    try {
      const saved = window.localStorage.getItem(AUDIO_STORAGE_KEY);
      if (saved !== null) return saved === '1';
    } catch {
      // Ignora erro de storage
    }
    return true;
  }

  ensureContext() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.noiseBuffer && this.ctx) {
      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
    }
    return this.ctx;
  }

  createNoiseBuffer(ctx) {
    const length = ctx.sampleRate * 1.4;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.06 * white) / 1.06;
      data[i] = last * 3.3;
    }
    return buffer;
  }

  vibrate(pattern) {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignora caso o navegador restrinja vibração
      }
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    try {
      window.localStorage.setItem(AUDIO_STORAGE_KEY, this.enabled ? '1' : '0');
    } catch {
      // Ignora erro de storage
    }
    if (this.enabled) this.playSelect();
    return this.enabled;
  }

  /** Micro-pulso sutil ao passar o mouse em botões */
  playHoverTick() {
    const nowMs = performance.now();
    if (nowMs - this.lastHoverAt < 95) return;
    this.lastHoverAt = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(1240, now + 0.024);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.02, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.032);
  }

  /** NOVO SOM: Giro fluido do Omnitrix clássico indo para o Chama (servo + pulso cristalino + abertura da placa) */
  playOmnitrixTwistForward() {
    this.vibrate([12, 14, 18]);
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 1. Trava mecânica inicial do anel (duplo estalo de precisão)
    [0, 0.038].forEach((offset, i) => {
      const tick = ctx.createOscillator();
      const g = ctx.createGain();
      tick.type = 'triangle';
      tick.frequency.setValueAtTime(i === 0 ? 1680 : 2120, now + offset);
      tick.frequency.exponentialRampToValueAtTime(640, now + offset + 0.028);
      g.gain.setValueAtTime(0.075, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.032);
      tick.connect(g);
      g.connect(ctx.destination);
      tick.start(now + offset);
      tick.stop(now + offset + 0.036);
    });

    // 2. Deslizamento holográfico clássico (som característico da ampulheta abrindo em losango!)
    const main = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    main.type = 'sawtooth';
    main.frequency.setValueAtTime(340, now + 0.02);
    main.frequency.exponentialRampToValueAtTime(920, now + 0.14);
    main.frequency.exponentialRampToValueAtTime(1280, now + 0.22);

    harm.type = 'sine';
    harm.frequency.setValueAtTime(680, now + 0.03);
    harm.frequency.exponentialRampToValueAtTime(1920, now + 0.22);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, now + 0.02);
    filter.frequency.exponentialRampToValueAtTime(2600, now + 0.22);
    filter.Q.value = 2.2;

    gain.gain.setValueAtTime(0.001, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.11, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    main.connect(filter);
    harm.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    main.start(now + 0.02);
    harm.start(now + 0.03);
    main.stop(now + 0.26);
    harm.stop(now + 0.26);
  }

  /** NOVO SOM: Giro reverso do Omnitrix voltando do Chama para o Padrão (fechamento da ampulheta) */
  playOmnitrixReturnDefault() {
    this.vibrate([14, 16]);
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 1. Varredura descendente suave (losango recolhendo para ampulheta)
    const sweep = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const gain = ctx.createGain();

    sweep.type = 'triangle';
    sweep.frequency.setValueAtTime(1120, now);
    sweep.frequency.exponentialRampToValueAtTime(420, now + 0.17);

    sub.type = 'sine';
    sub.frequency.setValueAtTime(560, now);
    sub.frequency.exponentialRampToValueAtTime(240, now + 0.19);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.1, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);

    sweep.connect(gain);
    sub.connect(gain);
    gain.connect(ctx.destination);
    sweep.start(now);
    sub.start(now);
    sweep.stop(now + 0.22);
    sub.stop(now + 0.22);

    // 2. Clique de encaixe final na posição padrão
    const latch = ctx.createOscillator();
    const lGain = ctx.createGain();
    latch.type = 'square';
    latch.frequency.setValueAtTime(840, now + 0.14);
    latch.frequency.exponentialRampToValueAtTime(320, now + 0.19);
    lGain.gain.setValueAtTime(0.045, now + 0.14);
    lGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    latch.connect(lGain);
    lGain.connect(ctx.destination);
    latch.start(now + 0.14);
    latch.stop(now + 0.21);
  }

  /** Ativação / pop-up pneumático do Omnitrix ao clicar em JOGAR */
  playOmnitrixActivate() {
    this.vibrate([18, 25, 32]);
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(3400, now + 0.14);
      filter.Q.value = 2.4;

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.exponentialRampToValueAtTime(0.1, now + 0.025);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.18);
    }

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(195, now);
    osc1.frequency.exponentialRampToValueAtTime(880, now + 0.24);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(390, now + 0.04);
    osc2.frequency.exponentialRampToValueAtTime(1320, now + 0.3);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2800, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.095, now + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    osc1.connect(lp);
    osc2.connect(lp);
    lp.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now + 0.04);
    osc1.stop(now + 0.37);
    osc2.stop(now + 0.37);
  }

  /** Confirmação épica no Chama: batida no Omnitrix + carga de plasma + chama solar */
  playSlapConfirm() {
    this.vibrate([26, 22, 50]);
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    const punch = ctx.createOscillator();
    const punchGain = ctx.createGain();
    punch.type = 'sine';
    punch.frequency.setValueAtTime(185, now);
    punch.frequency.exponentialRampToValueAtTime(44, now + 0.19);
    punchGain.gain.setValueAtTime(0.18, now);
    punchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    punch.connect(punchGain);
    punchGain.connect(ctx.destination);
    punch.start(now);
    punch.stop(now + 0.23);

    [330, 495, 660].forEach((baseFreq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(baseFreq, now + 0.04);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.9, now + 0.38);

      g.gain.setValueAtTime(0.001, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.052, now + 0.09);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + 0.04);
      osc.stop(now + 0.46);
    });

    if (this.noiseBuffer) {
      const fire = ctx.createBufferSource();
      fire.buffer = this.noiseBuffer;

      const fireFilter = ctx.createBiquadFilter();
      fireFilter.type = 'bandpass';
      fireFilter.frequency.setValueAtTime(280, now + 0.06);
      fireFilter.frequency.exponentialRampToValueAtTime(1450, now + 0.24);
      fireFilter.frequency.exponentialRampToValueAtTime(420, now + 0.62);
      fireFilter.Q.value = 1.2;

      const fireGain = ctx.createGain();
      fireGain.gain.setValueAtTime(0.001, now + 0.06);
      fireGain.gain.exponentialRampToValueAtTime(0.18, now + 0.18);
      fireGain.gain.exponentialRampToValueAtTime(0.001, now + 0.66);

      fire.connect(fireFilter);
      fireFilter.connect(fireGain);
      fireGain.connect(ctx.destination);
      fire.start(now + 0.06);
      fire.stop(now + 0.68);
    }
  }

  /** Alarme vermelho clássico de "Controle bloqueado" */
  playRedBlocked() {
    this.vibrate([28, 30, 28, 30, 35]);
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [245, 195, 155];
    notes.forEach((freq, i) => {
      const start = now + i * 0.095;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, start);
      filter.type = 'lowpass';
      filter.frequency.value = 1100;

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.085, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.082);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.09);
    });
  }

  /** Ignição vulcânica de magma ao apertar JOGAR FASE */
  playLavaIgnite() {
    this.vibrate([20, 25, 45]);
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    const rumble = ctx.createOscillator();
    const rumbleGain = ctx.createGain();
    rumble.type = 'triangle';
    rumble.frequency.setValueAtTime(92, now);
    rumble.frequency.exponentialRampToValueAtTime(38, now + 0.42);
    rumbleGain.gain.setValueAtTime(0.16, now);
    rumbleGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    rumble.connect(rumbleGain);
    rumbleGain.connect(ctx.destination);
    rumble.start(now);
    rumble.stop(now + 0.46);

    if (this.noiseBuffer) {
      const blaze = ctx.createBufferSource();
      blaze.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(340, now);
      filter.frequency.exponentialRampToValueAtTime(1900, now + 0.22);
      filter.frequency.exponentialRampToValueAtTime(520, now + 0.56);
      filter.Q.value = 1.4;

      const bGain = ctx.createGain();
      bGain.gain.setValueAtTime(0.001, now);
      bGain.gain.exponentialRampToValueAtTime(0.22, now + 0.1);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);

      blaze.connect(filter);
      filter.connect(bGain);
      bGain.connect(ctx.destination);
      blaze.start(now);
      blaze.stop(now + 0.6);
    }

    const flare = ctx.createOscillator();
    const flareGain = ctx.createGain();
    flare.type = 'sine';
    flare.frequency.setValueAtTime(520, now + 0.08);
    flare.frequency.exponentialRampToValueAtTime(1040, now + 0.34);
    flareGain.gain.setValueAtTime(0.001, now + 0.08);
    flareGain.gain.exponentialRampToValueAtTime(0.07, now + 0.14);
    flareGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    flare.connect(flareGain);
    flareGain.connect(ctx.destination);
    flare.start(now + 0.08);
    flare.stop(now + 0.4);
  }

  /** Som dinâmico de dificuldade: calmo (Recruta), aquecendo (Herói) e ERUPÇÃO (Mestre)! */
  playDifficultySelect(levelIndex = 1) {
    this.vibrate(levelIndex === 2 ? [24, 24, 42] : 14);
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const base = [420, 560, 740][levelIndex] || 560;

    [0, 0.045].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = levelIndex === 2 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(idx === 0 ? base : base * 1.28, now + offset);

      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.08, now + offset + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.11);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.12);
    });

    // No nível Mestre (Erupção), dispara também um estrondo vulcânico curto!
    if (levelIndex === 2 && this.noiseBuffer) {
      const erupt = ctx.createBufferSource();
      erupt.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(980, now);
      filter.frequency.exponentialRampToValueAtTime(240, now + 0.48);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.24, now + 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.52);

      erupt.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      erupt.start(now);
      erupt.stop(now + 0.54);
    }
  }

  playSelect() {
    this.vibrate(12);
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(540, now);
    osc.frequency.exponentialRampToValueAtTime(810, now + 0.065);

    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  playBack() {
    this.vibrate(10);
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(380, now);
    osc.frequency.exponentialRampToValueAtTime(200, now + 0.1);

    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }
}

export const audio = new HeroTimeAudio();
