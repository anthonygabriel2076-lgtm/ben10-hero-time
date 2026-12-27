/**
 * BEN 10 - HERO TIME! — MOTOR DE PARTÍCULAS AMBIENTAIS V3 (Canvas 2D)
 * Adapta quantidade, velocidade e intensidade das partículas conforme a dificuldade:
 * - 'omnitrix': energia verde do Omnitrix
 * - 'chama_calm' (Fácil): poucas fagulhas calmas e suaves
 * - 'chama_heating' (Padrão): brasas douradas e laranjas aquecendo o ar
 * - 'chama_eruption' (Difícil): tempestade vulcânica intensa de erupção!
 */

export class AmbientFx {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.mode = 'omnitrix';
    this.particles = [];
    this.width = 0;
    this.height = 0;
    this.rafId = null;

    if (this.canvas && this.ctx) {
      this.prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches || false;
      window.addEventListener('resize', () => this.resize(), { passive: true });
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.stop();
        } else if (!this.prefersReduced) {
          this.start();
        }
      });
      this.resize();
      this.seed();
      if (!this.prefersReduced) {
        this.start();
      }
    }
  }

  resize() {
    if (!this.canvas || !this.ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  setMode(mode) {
    if (this.mode === mode) return;
    this.mode = mode;
    this.seed();
  }

  createParticle(randomY = false) {
    const isEruption = this.mode === 'chama_eruption';
    const isHeating = this.mode === 'chama_heating';
    const isCalm = this.mode === 'chama_calm';
    const isChama = isEruption || isHeating || isCalm;

    let color = '#a4ff00';
    if (isEruption) {
      const r = Math.random();
      color = r > 0.65 ? '#fff4b8' : r > 0.25 ? '#ff7300' : '#ff2a00';
    } else if (isHeating) {
      color = Math.random() > 0.35 ? '#ff7b00' : '#ffcf24';
    } else if (isCalm) {
      color = Math.random() > 0.45 ? '#ffb84d' : '#d96b27';
    }

    return {
      x: Math.random() * this.width,
      y: randomY ? Math.random() * this.height : this.height + Math.random() * 55,
      size: isEruption
        ? 2.2 + Math.random() * 4.2
        : isHeating
          ? 1.8 + Math.random() * 3.1
          : isCalm
            ? 1.3 + Math.random() * 2.1
            : 1.4 + Math.random() * 2.4,
      speedY: isEruption
        ? 1.45 + Math.random() * 2.85
        : isHeating
          ? 0.62 + Math.random() * 1.4
          : isCalm
            ? 0.22 + Math.random() * 0.48
            : 0.25 + Math.random() * 0.55,
      driftX: (Math.random() - 0.5) * (isEruption ? 1.8 : isChama ? 0.85 : 0.35),
      alpha: isEruption ? 0.45 + Math.random() * 0.52 : isCalm ? 0.16 + Math.random() * 0.4 : 0.24 + Math.random() * 0.6,
      phase: Math.random() * Math.PI * 2,
      color,
      isChama
    };
  }

  seed() {
    const isMobile = this.width < 600;
    let count = isMobile ? 20 : 38;
    if (this.mode === 'chama_calm') count = isMobile ? 12 : 22;
    else if (this.mode === 'chama_heating') count = isMobile ? 24 : 44;
    else if (this.mode === 'chama_eruption') count = isMobile ? 42 : 76;

    this.particles = Array.from({ length: count }, () => this.createParticle(true));
  }

  start() {
    if (!this.ctx || this.rafId !== null || this.prefersReduced) return;
    const tick = () => {
      this.render();
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  stop() {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  render() {
    if (!this.ctx) return;
    this.ctx.clearRect(0, 0, this.width, this.height);

    for (let i = 0; i < this.particles.length; i += 1) {
      const p = this.particles[i];
      p.phase += this.mode === 'chama_eruption' ? 0.055 : 0.025;
      p.y -= p.speedY;
      p.x += p.driftX + Math.sin(p.phase) * (this.mode === 'chama_eruption' ? 0.55 : 0.25);

      if (p.y < -25 || p.x < -35 || p.x > this.width + 35) {
        this.particles[i] = this.createParticle(false);
        continue;
      }

      this.ctx.save();
      this.ctx.globalAlpha = p.alpha;
      this.ctx.fillStyle = p.color;
      this.ctx.shadowBlur = this.mode === 'chama_eruption' ? 14 : 10;
      this.ctx.shadowColor = p.color;

      if (p.isChama) {
        this.ctx.beginPath();
        this.ctx.moveTo(p.x, p.y - p.size * 1.45);
        this.ctx.lineTo(p.x + p.size * 0.72, p.y);
        this.ctx.lineTo(p.x, p.y + p.size * 1.45);
        this.ctx.lineTo(p.x - p.size * 0.72, p.y);
        this.ctx.closePath();
        this.ctx.fill();
      } else {
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        this.ctx.fill();
      }

      this.ctx.restore();
    }
  }
}
