/**
 * BEN 10 - HERO TIME! — PONTO DE ENTRADA PRINCIPAL
 * Conecta Menu Principal, Tela das Fases (Omnitrix V3), Fase Jogável do Chama (3 Atos),
 * flash do Omnitrix, partículas, áudio e atalhos de teclado.
 */

import { audio } from './modules/audio.js';
import { AmbientFx } from './modules/particles.js';
import { OmnitrixStageController } from './modules/omnitrixStage.js';
import { ChamaStageGame } from './modules/chamaGame.js';

function initHeroTime() {
  const appShell = document.getElementById('app-shell');
  const screenMenu = document.getElementById('screen-menu');
  const screenStages = document.getElementById('screen-stages');
  const flashEl = document.getElementById('omni-flash');
  const fxCanvas = document.getElementById('fx-canvas');

  const fx = new AmbientFx(fxCanvas);
  let activeScreen = 'menu'; // 'menu' | 'stages' | 'game'
  let isTransitioning = false;

  function triggerFlash(variant = 'green') {
    if (!flashEl) return;
    flashEl.classList.remove('is-playing', 'omni-flash--chama');
    if (variant === 'chama') {
      flashEl.classList.add('omni-flash--chama');
    }
    void flashEl.offsetWidth;
    flashEl.classList.add('is-playing');
    window.setTimeout(() => {
      flashEl.classList.remove('is-playing', 'omni-flash--chama');
    }, 500);
  }

  let stageController = null;

  const chamaGame = new ChamaStageGame({
    onExitToStageSelect: () => {
      activeScreen = 'stages';
      fx.start();
      stageController?.renderRecordBadge();
    },
    onRecordUpdated: (record) => {
      stageController?.renderRecordBadge(record);
    }
  });
  if (appShell) appShell._chamaGame = chamaGame;

  stageController = new OmnitrixStageController({
    appShell,
    fx,
    onTriggerFlash: triggerFlash,
    onStartChamaStage: (difficultyId) => {
      if (isTransitioning) return;
      isTransitioning = true;
      triggerFlash('chama');
      window.setTimeout(() => {
        activeScreen = 'game';
        fx.stop();
        chamaGame.start(difficultyId);
      }, 210);
      window.setTimeout(() => {
        isTransitioning = false;
      }, 520);
    }
  });

  function goToScreen(target) {
    if (target === activeScreen || isTransitioning) return;
    isTransitioning = true;

    if (target === 'stages') {
      audio.playOmnitrixActivate();
      triggerFlash('green');
    } else {
      audio.playBack();
      triggerFlash('green');
    }

    window.setTimeout(() => {
      activeScreen = target;
      screenMenu?.classList.toggle('is-active', target === 'menu');
      screenStages?.classList.toggle('is-active', target === 'stages');

      if (target === 'stages') {
        stageController.resetToEmpty(true);
      } else {
        appShell?.classList.remove('theme-chama', 'diff-recruta', 'diff-heroi', 'diff-mestre');
        fx.setMode('omnitrix');
      }

      window.scrollTo({ top: 0, behavior: 'instant' });
    }, 180);

    window.setTimeout(() => {
      isTransitioning = false;
    }, 520);
  }

  // Botões do Menu Principal -> Tela das Fases
  const triggerMenuShockwave = () => {
    const sw = document.getElementById('menu-omnitrix-shockwave');
    if (!sw) return;
    sw.classList.remove('is-burst-green');
    void sw.offsetWidth;
    sw.classList.add('is-burst-green');
  };

  document.getElementById('btn-play-game')?.addEventListener('click', () => {
    triggerMenuShockwave();
    goToScreen('stages');
  });

  // No menu inicial, tocar no Omnitrix apenas faz um pulso visual/sonoro — somente o botão JOGAR entra!
  document.getElementById('btn-menu-omnitrix')?.addEventListener('click', () => {
    const menuStage = document.getElementById('menu-omnitrix');
    audio.playHoverTick();
    triggerMenuShockwave();
    menuStage?.classList.add('is-slapping');
    window.setTimeout(() => {
      menuStage?.classList.remove('is-slapping');
    }, 180);
  });

  // Botão Voltar ao Menu
  document.getElementById('btn-back-menu')?.addEventListener('click', () => goToScreen('menu'));

  // Micro-som sutil de hover em dispositivos com mouse (desktop)
  if (window.matchMedia?.('(hover: hover)')?.matches) {
    document.querySelectorAll('.play-omni-btn, .omni-side-btn, .lava-play-btn, .top-pill-btn').forEach((el) => {
      el.addEventListener('mouseenter', () => audio.playHoverTick());
    });
  }

  // Sincronização dos botões de áudio (incluindo estado salvo em localStorage)
  const audioButtons = Array.from(document.querySelectorAll('.js-audio-toggle'));
  const syncAudioUI = (enabled) => {
    audioButtons.forEach((b) => {
      b.classList.toggle('is-muted', !enabled);
      b.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    });
  };
  syncAudioUI(audio.enabled);

  audioButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const enabled = audio.toggle();
      syncAudioUI(enabled);
    });
  });

  // Atalhos de Teclado para Desktop (fora da tela de jogo, que tem seu próprio controle)
  window.addEventListener('keydown', (event) => {
    if (activeScreen === 'game') return;

    if (event.key === 'Escape') {
      if (stageController.isModalOpen()) {
        stageController.closeLaunchModal();
      } else if (activeScreen === 'stages') {
        goToScreen('menu');
      }
      return;
    }

    if (stageController.isModalOpen()) return;

    if (activeScreen === 'stages') {
      if (event.key === 'ArrowLeft') {
        stageController.handleSideMove(-1);
      } else if (event.key === 'ArrowRight') {
        stageController.handleSideMove(1);
      } else if (event.key === 'Enter' && stageController.state === 'chama_preview') {
        stageController.confirmChama();
      }
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initHeroTime);
} else {
  initHeroTime();
}
