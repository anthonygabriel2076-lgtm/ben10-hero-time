/**
 * BEN 10 - HERO TIME! — CONTROLADOR V3 DO OMNITRIX E FASE PYROS DO CHAMA
 * - Navegação fluida bidirecional: Modo Padrão (Ampulheta) ⇄ Chama (Losango)
 * - Movendo além das bordas (esquerda no Padrão ou direita no Chama): alerta vermelho "Controle bloqueado"
 * - Ao confirmar no Chama, o fundo da Estrela Pyros e as partículas mudam ao vivo conforme a dificuldade:
 *   Recruta (Normal) -> Herói (Aquecendo) -> Mestre do Omnitrix (ERUPÇÃO!)
 */

import { CHAMA_STAGE, CHAMA_LORE } from '../data/chamaData.js';
import { audio } from './audio.js';

const STORAGE_DIFF_KEY = 'ben10_herotime_difficulty';

export class OmnitrixStageController {
  constructor({ appShell, fx, onTriggerFlash, onStartChamaStage }) {
    this.appShell = appShell;
    this.fx = fx;
    this.onTriggerFlash = onTriggerFlash;
    this.onStartChamaStage = onStartChamaStage;

    // Estados: 'empty' (Padrão/Ampulheta) | 'chama_preview' (Chama no losango) | 'chama_confirmed' (Fase aberta)
    this.state = 'empty';
    this.bezelAngle = 0;
    this.alertTimer = null;
    this.turnTimer = null;
    this.difficultyId = this.loadDifficulty();
    this.touchStartX = null;

    // Elementos do Omnitrix
    this.stageEl = document.getElementById('stage-omnitrix-stage');
    this.assemblyEl = document.getElementById('stage-omnitrix-assembly');
    this.bezelEl = document.getElementById('stage-omnitrix-bezel');
    this.morphEl = document.getElementById('stage-omnitrix-morph');
    this.shockwaveEl = document.getElementById('stage-omnitrix-shockwave');
    this.coreContentEl = document.getElementById('stage-omnitrix-core-content');
    this.leftBtn = document.getElementById('btn-omni-left');
    this.rightBtn = document.getElementById('btn-omni-right');
    this.leftLabel = document.getElementById('omni-left-label');
    this.rightLabel = document.getElementById('omni-right-label');
    this.coreBtn = document.getElementById('btn-omni-core');
    this.lockAlertPill = document.getElementById('omni-lock-alert-pill');
    this.resetBtn = document.getElementById('btn-reset-omnitrix');

    // Legenda e Painel Standby
    this.captionTag = document.getElementById('omni-caption-tag');
    this.captionName = document.getElementById('omni-caption-name');
    this.captionHint = document.getElementById('omni-caption-hint');
    this.standbyPanel = document.getElementById('standby-panel');
    this.standbyStatusText = document.getElementById('standby-status-text');
    this.standbyTitle = document.getElementById('standby-title');
    this.standbyDesc = document.getElementById('standby-desc');
    this.standbyConfirmBtn = document.getElementById('btn-standby-confirm');
    this.dnaSlot1 = document.getElementById('dna-slot-1');

    // Área da Fase do Chama (Estrela Pyros)
    this.chamaArea = document.getElementById('chama-stage-area');
    this.lavaPlayBtn = document.getElementById('btn-play-chama-stage');
    this.lavaSubEl = document.getElementById('lava-btn-difficulty-sub');
    this.difficultyListEl = document.getElementById('difficulty-list');

    // Indicadores climáticos reativos da Estrela Pyros + Recorde salvo
    this.pyrosTitleEl = document.getElementById('pyros-env-title');
    this.pyrosSubEl = document.getElementById('pyros-env-sub');
    this.pyrosStatusEl = document.getElementById('pyros-env-status');
    this.pyrosTempEl = document.getElementById('pyros-temp-pill');
    this.recordPillEl = document.getElementById('pyros-record-pill');
    this.recordValEl = document.getElementById('pyros-record-val');

    this.populateStageAndLore();
    this.renderDifficulties();
    this.renderRecordBadge();
    this.bindEvents();
    this.syncUI();
  }

  loadDifficulty() {
    try {
      const saved = window.localStorage.getItem(STORAGE_DIFF_KEY);
      if (CHAMA_STAGE.difficulties.some((d) => d.id === saved)) return saved;
    } catch {
      // Fallback para Herói
    }
    return 'heroi';
  }

  saveDifficulty(id) {
    try {
      window.localStorage.setItem(STORAGE_DIFF_KEY, id);
    } catch {
      // Ignora erro de storage
    }
  }

  triggerShockwave(variant = 'green') {
    if (!this.shockwaveEl) return;
    this.shockwaveEl.classList.remove('is-burst-green', 'is-burst-pyros', 'is-burst-red');
    void this.shockwaveEl.offsetWidth;
    this.shockwaveEl.classList.add(`is-burst-${variant}`);
  }

  playPopUpAnim() {
    if (!this.stageEl) return;
    this.stageEl.classList.remove('is-popup');
    void this.stageEl.offsetWidth;
    this.stageEl.classList.add('is-popup');
    this.triggerShockwave('green');
    window.setTimeout(() => {
      this.stageEl?.classList.remove('is-popup');
    }, 520);
  }

  pulseTurningGlow() {
    this.stageEl?.classList.add('is-turning');
    window.clearTimeout(this.turnTimer);
    this.turnTimer = window.setTimeout(() => {
      this.stageEl?.classList.remove('is-turning');
    }, 420);
  }

  /** Aplica o tema de fundo dinâmico (Normal / Aquecendo / Erupção) e partículas conforme a dificuldade */
  applyDifficultyAtmosphere() {
    if (!this.appShell) return;
    this.appShell.classList.remove('diff-recruta', 'diff-heroi', 'diff-mestre');

    const selected = CHAMA_STAGE.difficulties.find((d) => d.id === this.difficultyId) || CHAMA_STAGE.difficulties[1];
    if (!selected) return;

    if (this.state === 'chama_confirmed') {
      this.appShell.classList.add(`diff-${selected.id}`);
      if (selected.env) {
        this.fx?.setMode(selected.env.fxMode);
        if (this.pyrosTitleEl) this.pyrosTitleEl.textContent = selected.env.title;
        if (this.pyrosSubEl) this.pyrosSubEl.textContent = selected.env.sub;
        if (this.pyrosStatusEl) this.pyrosStatusEl.textContent = selected.env.status;
        if (this.pyrosTempEl) this.pyrosTempEl.textContent = selected.env.temp;
      }
    } else {
      this.fx?.setMode('omnitrix');
    }
  }

  populateStageAndLore() {
    const storyBody = document.getElementById('stage-story-body');
    if (storyBody) {
      storyBody.innerHTML = CHAMA_STAGE.storyParagraphs
        .map((p) => `<p class="story-text" style="margin-bottom:10px;">${p}</p>`)
        .join('');
    }
    const locEl = document.getElementById('story-meta-location');
    const threatEl = document.getElementById('story-meta-threat');
    if (locEl) locEl.textContent = CHAMA_STAGE.location;
    if (threatEl) threatEl.textContent = CHAMA_STAGE.threat;

    const speciesEl = document.getElementById('lore-species');
    const homeEl = document.getElementById('lore-homeworld');
    const debutEl = document.getElementById('lore-debut');
    const bioEl = document.getElementById('lore-bio');
    const pyrosWorldEl = document.getElementById('lore-pyros-world');
    const powersList = document.getElementById('lore-powers-list');
    const weakList = document.getElementById('lore-weaknesses-list');
    const triviaEl = document.getElementById('lore-trivia');

    if (speciesEl) speciesEl.textContent = CHAMA_LORE.species;
    if (homeEl) homeEl.textContent = CHAMA_LORE.homeworld;
    if (debutEl) debutEl.textContent = CHAMA_LORE.firstAppearance;
    if (bioEl) bioEl.textContent = CHAMA_LORE.bio;
    if (pyrosWorldEl) {
      pyrosWorldEl.innerHTML = `<strong>Estrela Pyros (Mundo Natal):</strong> ${CHAMA_LORE.pyrosWorld}`;
    }

    if (powersList) {
      powersList.innerHTML = CHAMA_LORE.powers
        .map((item) => `<li><strong>${item.title}:</strong> ${item.detail}</li>`)
        .join('');
    }

    if (weakList) {
      weakList.innerHTML = CHAMA_LORE.weaknesses
        .map((item) => `<li><strong>${item.title}:</strong> ${item.detail}</li>`)
        .join('');
    }

    if (triviaEl) {
      triviaEl.innerHTML = `<strong>Curiosidade Oficial:</strong> ${CHAMA_LORE.trivia.replace('Curiosidade clássica: ', '')}`;
    }
  }

  renderDifficulties() {
    if (!this.difficultyListEl) return;

    // Constrói os 3 botões de dificuldade UMA única vez (evita recriar DOM, piscar ou pular scroll ao trocar!)
    if (!this.diffButtons || this.diffButtons.length === 0) {
      this.difficultyListEl.innerHTML = '';
      this.diffButtons = CHAMA_STAGE.difficulties.map((diff, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'diff-option';
        btn.dataset.diffId = diff.id;
        btn.innerHTML = `
          <span>
            <span class="diff-option__name">${diff.label}</span>
            <span class="diff-option__desc">${diff.description}</span>
          </span>
          <span class="diff-option__tag">${diff.tag}</span>
        `;
        btn.addEventListener('click', () => {
          if (this.difficultyId === diff.id) return;
          this.difficultyId = diff.id;
          this.saveDifficulty(diff.id);
          audio.playDifficultySelect(idx);
          this.renderDifficulties();
          this.applyDifficultyAtmosphere();
        });
        this.difficultyListEl.appendChild(btn);
        return btn;
      });
    }

    // Atualiza apenas o estado ativo (aria-pressed) sem destruir os botões!
    this.diffButtons.forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.diffId === this.difficultyId ? 'true' : 'false');
    });

    const selected = CHAMA_STAGE.difficulties.find((d) => d.id === this.difficultyId);
    if (selected) {
      if (this.lavaSubEl) {
        this.lavaSubEl.textContent = `${CHAMA_STAGE.stageTitle} • Dificuldade: ${selected.label}`;
      }
      const chargeEl = document.getElementById('diff-metric-charge');
      const dronesEl = document.getElementById('diff-metric-drones');
      const bonusEl = document.getElementById('diff-metric-bonus');
      if (chargeEl && selected.metrics) chargeEl.textContent = selected.metrics.charge;
      if (dronesEl && selected.metrics) dronesEl.textContent = selected.metrics.drones;
      if (bonusEl && selected.metrics) bonusEl.textContent = selected.metrics.bonus;
    }
  }

  bindEvents() {
    this.leftBtn?.addEventListener('click', () => this.handleSideMove(-1));
    this.rightBtn?.addEventListener('click', () => this.handleSideMove(1));
    this.coreBtn?.addEventListener('click', () => this.handleCorePress());
    this.standbyConfirmBtn?.addEventListener('click', () => this.confirmChama());
    this.resetBtn?.addEventListener('click', () => {
      this.returnToDefault(true);
    });

    this.lavaPlayBtn?.addEventListener('click', () => {
      this.launchChamaStage();
    });

    // Compartimentos de DNA clicáveis no painel de varredura
    document.querySelectorAll('#dna-slots-bar .dna-slot').forEach((slotBtn) => {
      slotBtn.addEventListener('click', () => {
        const slotNum = Number(slotBtn.dataset.slot);
        if (slotNum === 1) {
          if (this.state === 'empty') {
            this.handleSideMove(1);
          } else if (this.state === 'chama_preview') {
            this.confirmChama();
          }
        } else {
          this.triggerRedBlockedAlert();
        }
      });
    });

    // Suporte a gesto swipe horizontal sobre o Omnitrix em celulares/tablets
    this.assemblyEl?.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length === 1) {
          this.touchStartX = e.touches[0].clientX;
        }
      },
      { passive: true }
    );

    this.assemblyEl?.addEventListener(
      'touchend',
      (e) => {
        if (this.touchStartX === null) return;
        const dx = e.changedTouches[0].clientX - this.touchStartX;
        this.touchStartX = null;
        if (Math.abs(dx) > 40) {
          this.handleSideMove(dx > 0 ? -1 : 1);
        }
      },
      { passive: true }
    );
  }

  /** Reinicia o Omnitrix para o Modo Padrão (Ampulheta ativa sem ícone) */
  resetToEmpty(animatePopUp = false) {
    this.state = 'empty';
    this.clearRedAlert();
    this.stageEl?.classList.remove('is-confirmed', 'is-slapping', 'is-turning');
    this.appShell?.classList.remove('theme-chama', 'diff-recruta', 'diff-heroi', 'diff-mestre');
    this.fx?.setMode('omnitrix');
    this.syncUI();
    if (animatePopUp) {
      this.playPopUpAnim();
    }
  }

  /** Volta fluidamente do Chama para o Modo Padrão (gira aro de volta + fecha losango na ampulheta) */
  returnToDefault(playSound = true) {
    this.bezelAngle -= 90;
    this.updateBezelRotation();
    this.pulseTurningGlow();
    this.triggerShockwave('green');
    if (playSound) audio.playOmnitrixReturnDefault();

    this.state = 'empty';
    this.clearRedAlert();
    this.stageEl?.classList.remove('is-confirmed', 'is-slapping');
    this.appShell?.classList.remove('theme-chama', 'diff-recruta', 'diff-heroi', 'diff-mestre');
    this.fx?.setMode('omnitrix');
    this.syncUI();
  }

  /** Clique nas laterais do relógio: PADRÃO (0) ⇄ CHAMA (1); além disso -> CONTROLE BLOQUEADO */
  handleSideMove(direction) {
    // Estando no Modo Padrão (0):
    if (this.state === 'empty') {
      if (direction > 0) {
        // Direita -> gira suavemente para o CHAMA!
        this.bezelAngle += 90;
        this.updateBezelRotation();
        this.pulseTurningGlow();
        this.triggerShockwave('green');
        audio.playOmnitrixTwistForward();

        this.state = 'chama_preview';
        this.clearRedAlert();
        this.syncUI();
        return;
      }

      // Esquerda no Padrão -> limite bloqueado!
      this.nudgeBlocked(-1);
      return;
    }

    // Estando no Chama (preview OU confirmado):
    if (direction < 0) {
      // Esquerda -> VOLTA fluidamente para o Modo Padrão!
      this.returnToDefault(true);
      return;
    }

    // Direita além do Chama -> próximos aliens bloqueados!
    this.nudgeBlocked(1);
  }

  nudgeBlocked(direction) {
    this.bezelAngle += direction * 22;
    this.updateBezelRotation();
    window.setTimeout(() => {
      this.bezelAngle -= direction * 22;
      this.updateBezelRotation();
    }, 180);
    this.triggerRedBlockedAlert();
  }

  /** Clique no centro do Omnitrix */
  handleCorePress() {
    if (this.state === 'empty') {
      this.handleSideMove(1);
      return;
    }

    if (this.state === 'chama_preview') {
      this.confirmChama();
      return;
    }

    // Já confirmado no Chama: apertar no Omnitrix também inicia a fase com batida + ignição!
    this.stageEl?.classList.add('is-slapping');
    this.triggerShockwave('pyros');
    window.setTimeout(() => {
      this.stageEl?.classList.remove('is-slapping');
      this.launchChamaStage();
    }, 170);
  }

  /** Inicia a fase do Chama (chamado pelo botão JOGAR FASE ou apertando o Omnitrix confirmado) */
  launchChamaStage() {
    audio.playLavaIgnite();
    if (typeof this.onStartChamaStage === 'function') {
      this.onStartChamaStage(this.difficultyId);
    }
  }

  /** Confirma/trava no Chama e revela a interface Pyros com o tema da dificuldade ativa */
  confirmChama() {
    if (this.state === 'chama_confirmed') return;

    this.clearRedAlert();
    audio.playSlapConfirm();
    this.stageEl?.classList.add('is-slapping');
    this.triggerShockwave('pyros');

    if (typeof this.onTriggerFlash === 'function') {
      this.onTriggerFlash('chama');
    }

    window.setTimeout(() => {
      this.stageEl?.classList.remove('is-slapping');
      this.stageEl?.classList.add('is-confirmed');
      this.state = 'chama_confirmed';
      this.appShell?.classList.add('theme-chama');
      this.syncUI();
      this.applyDifficultyAtmosphere();
    }, 200);
  }

  triggerRedBlockedAlert() {
    audio.playRedBlocked();
    this.triggerShockwave('red');
    this.stageEl?.classList.remove('is-red-alert');
    void this.stageEl?.offsetWidth;
    this.stageEl?.classList.add('is-red-alert');
    this.lockAlertPill?.classList.add('is-visible');

    window.clearTimeout(this.alertTimer);
    this.alertTimer = window.setTimeout(() => {
      this.clearRedAlert();
    }, 1900);
  }

  clearRedAlert() {
    window.clearTimeout(this.alertTimer);
    this.stageEl?.classList.remove('is-red-alert');
    this.lockAlertPill?.classList.remove('is-visible');
  }

  updateBezelRotation() {
    if (this.bezelEl) {
      this.bezelEl.style.transform = `rotate(${this.bezelAngle}deg)`;
    }
  }

  syncUI() {
    if (this.state === 'empty') {
      // Ampulheta fechada (Modo Padrão)
      this.morphEl?.classList.remove('is-diamond-open');
      if (this.coreContentEl) this.coreContentEl.innerHTML = '';

      if (this.leftLabel) this.leftLabel.textContent = 'Girar';
      if (this.rightLabel) this.rightLabel.textContent = 'Chama';

      if (this.captionTag) this.captionTag.textContent = 'Omnitrix Ativo • Modo Padrão';
      if (this.captionName) this.captionName.textContent = 'Aguardando DNA';
      if (this.captionHint) {
        this.captionHint.textContent = 'Gire para a direita para ir ao Chama';
      }
      if (this.standbyStatusText) this.standbyStatusText.textContent = 'Núcleo Ativo • Modo Padrão';
      if (this.standbyTitle) this.standbyTitle.textContent = 'Nenhum Alien Selecionado no Mostrador';
      if (this.standbyDesc) {
        this.standbyDesc.textContent =
          'Toque na lateral direita do Omnitrix (ou deslize) para ir ao Chama. Você pode voltar ao Padrão a qualquer momento pela esquerda.';
      }
      this.standbyConfirmBtn?.classList.add('is-hidden');
      this.dnaSlot1?.classList.remove('is-chama-preview');
      this.standbyPanel?.classList.remove('is-hidden');
      this.chamaArea?.classList.remove('is-revealed');
      if (this.resetBtn) this.resetBtn.style.display = 'none';
      return;
    }

    // Abre o losango verde suavemente e exibe a silhueta centralizada do Chama!
    this.morphEl?.classList.add('is-diamond-open');
    if (this.coreContentEl && !this.coreContentEl.querySelector('.omnitrix-alien-silhouette')) {
      this.coreContentEl.innerHTML = `
        <img
          src="assets/images/chama-silhouette.png"
          alt="Silhueta do Chama no Omnitrix"
          class="omnitrix-alien-silhouette"
        >
      `;
    }

    if (this.leftLabel) this.leftLabel.textContent = 'Padrão';
    if (this.rightLabel) this.rightLabel.textContent = 'Girar';

    if (this.state === 'chama_preview') {
      if (this.captionTag) this.captionTag.textContent = 'DNA-01 • Pyronita';
      if (this.captionName) this.captionName.textContent = 'CHAMA';
      if (this.captionHint) {
        this.captionHint.textContent = 'Aperte no Chama para confirmar • Esquerda volta ao Padrão';
      }
      if (this.standbyStatusText) this.standbyStatusText.textContent = 'Sinal Pyronita Localizado';
      if (this.standbyTitle) this.standbyTitle.textContent = 'Chama Pronto para Confirmação';
      if (this.standbyDesc) {
        this.standbyDesc.textContent =
          'Pressione a silhueta do Chama no centro do Omnitrix para abrir a fase, ou gire para a esquerda para voltar ao Modo Padrão.';
      }
      this.standbyConfirmBtn?.classList.remove('is-hidden');
      this.dnaSlot1?.classList.add('is-chama-preview');
      this.standbyPanel?.classList.remove('is-hidden');
      this.chamaArea?.classList.remove('is-revealed');
      if (this.resetBtn) this.resetBtn.style.display = 'none';
      return;
    }

    // state === 'chama_confirmed'
    if (this.captionTag) this.captionTag.textContent = 'DNA Confirmado • Estrela Pyros';
    if (this.captionName) this.captionName.textContent = 'CHAMA — FLORESTA EM BRASAS';
    if (this.captionHint) {
      this.captionHint.textContent = 'Aperte no Omnitrix ou em JOGAR FASE para iniciar • Esquerda volta ao Padrão';
    }
    this.standbyPanel?.classList.add('is-hidden');
    this.chamaArea?.classList.add('is-revealed');
    if (this.resetBtn) this.resetBtn.style.display = 'inline-flex';
  }

  renderRecordBadge(record = null) {
    const rec = record || (() => {
      try {
        const raw = window.localStorage.getItem('ben10_herotime_chama_record');
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    })();

    if (!this.recordPillEl || !this.recordValEl) return;
    if (rec && rec.completed) {
      this.recordValEl.textContent = `${rec.bestRank} • ${rec.bestScore}`;
      this.recordPillEl.classList.remove('is-hidden');
    } else {
      this.recordPillEl.classList.add('is-hidden');
    }
  }

  isModalOpen() {
    return false;
  }
}
