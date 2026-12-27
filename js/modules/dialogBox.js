/**
 * BEN 10 - HERO TIME! — CONTROLADOR DE CAIXAS DE DIÁLOGO ESTILOSAS
 * Efeito typewriter rápido, retrato em pixel-art do Ben ou Chama, tema Omnitrix/Chama/Supernova.
 */

import { audio } from './audio.js';

export class DialogController {
  constructor() {
    this.wrapEl = document.getElementById('game-dialog-wrap');
    this.boxEl = document.getElementById('game-dialog-box');
    this.speakerEl = document.getElementById('game-dialog-speaker');
    this.portraitEl = document.getElementById('game-dialog-portrait');
    this.textEl = document.getElementById('game-dialog-text');
    this.ctaEl = document.getElementById('game-dialog-cta');

    this.fullText = '';
    this.shownChars = 0;
    this.typeTimer = null;
    this.autoTimer = null;
    this.resolveFn = null;
    this.isTyping = false;

    this.boxEl?.addEventListener('click', () => this.handleTap());
  }

  /**
   * Exibe um diálogo estiloso e retorna uma Promise que resolve ao concluir ou tocar.
   * @param {Object} opts
   * @param {string} opts.speaker - Nome exibido na aba superior (ex.: "BEN TENNYSON", "CHAMA")
   * @param {string} opts.text - Texto da fala
   * @param {'ben'|'chama'|'supernova'} opts.theme - Estilo visual da caixa
   * @param {string} opts.portraitHtml - HTML/img/canvas para o retrato
   * @param {number} [opts.autoMs=0] - Tempo automático após terminar digitação (0 = espera toque)
   * @param {boolean} [opts.allowTap=true] - Permite avançar tocando na caixa
   */
  show({ speaker, text, theme = 'chama', portraitHtml = '', autoMs = 0, totalAutoMs = 0, allowTap = true }) {
    this.clearTimers();

    return new Promise((resolve) => {
      this.resolveFn = resolve;
      this.fullText = text;
      this.shownChars = 0;
      this.allowTap = allowTap;
      this.autoMs = totalAutoMs > 0 ? 0 : autoMs;
      this.isTyping = true;

      const themeClass = theme === 'supernova' ? 'theme-supernova' : theme === 'chama' ? 'theme-chama' : '';
      if (this.wrapEl) {
        this.wrapEl.className = `b10-dialog-wrap is-visible ${themeClass}`.trim();
      }
      if (this.boxEl) {
        this.boxEl.className = `b10-dialog-box ${themeClass}`.trim();
      }
      if (this.speakerEl) this.speakerEl.textContent = speaker;
      if (this.portraitEl) this.portraitEl.innerHTML = portraitHtml;
      if (this.textEl) this.textEl.textContent = '';
      if (this.ctaEl) {
        this.ctaEl.textContent = allowTap ? 'Toque para continuar ▶' : '⚡ SUPERNOVA ATIVADA ⚡';
      }

      const charMs = totalAutoMs > 0 ? 18 : 24;
      this.typeTimer = window.setInterval(() => {
        this.shownChars += 1;
        if (this.textEl) {
          this.textEl.textContent = this.fullText.slice(0, this.shownChars);
        }
        if (this.shownChars % 4 === 0) {
          audio.playHoverTick();
        }
        if (this.shownChars >= this.fullText.length) {
          this.finishTyping();
        }
      }, charMs);

      if (totalAutoMs > 0) {
        this.autoTimer = window.setTimeout(() => this.hide(), totalAutoMs);
      }
    });
  }

  finishTyping() {
    window.clearInterval(this.typeTimer);
    this.typeTimer = null;
    this.isTyping = false;
    if (this.textEl) this.textEl.textContent = this.fullText;

    if (this.autoMs > 0) {
      this.autoTimer = window.setTimeout(() => this.hide(), this.autoMs);
    }
  }

  handleTap() {
    if (!this.resolveFn || !this.allowTap) return;
    if (this.isTyping) {
      this.finishTyping();
      return;
    }
    audio.playSelect();
    this.hide();
  }

  hide() {
    this.clearTimers();
    this.wrapEl?.classList.remove('is-visible');
    const done = this.resolveFn;
    this.resolveFn = null;
    if (typeof done === 'function') done();
  }

  clearTimers() {
    window.clearInterval(this.typeTimer);
    window.clearTimeout(this.autoTimer);
    this.typeTimer = null;
    this.autoTimer = null;
  }
}
