/**
 * BLUE HORIZON — Main Application Bootstrap
 */

import { SHOOTING_STAR_WISHES } from './data/wishes.js';
import { store } from './core/state.js';
import { perfManager } from './core/perf.js';
import { SkyEngine } from './core/skyEngine.js';
import { SceneRouter } from './core/router.js';
import { AmbientAudioController } from './core/audio.js';
import { mountHud } from './components/hud.js';
import { mountOpeningScene } from './scenes/opening.js';
import { mountSkyMapScene } from './scenes/skyMap.js';
import { mountTheSunScene } from './scenes/theSun.js';
import { mountWishStarsScene } from './scenes/wishStars.js';
import { mountCloudNineScene } from './scenes/cloudNine.js';
import { mountLuckyPlanetScene } from './scenes/luckyPlanet.js';
import { mountTheHorizonScene } from './scenes/theHorizon.js';
import { mountSecretStarScene } from './scenes/secretStar.js';

function createToastController() {
  const toastEl = document.getElementById('sky-toast');
  const eyebrowEl = document.getElementById('sky-toast-eyebrow');
  const textEl = document.getElementById('sky-toast-text');
  let hideTimer = null;

  return {
    show(eyebrow, message, durationMs = 5200) {
      eyebrowEl.textContent = eyebrow;
      textEl.textContent = message;
      toastEl.classList.add('is-visible');
      clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => {
        toastEl.classList.remove('is-visible');
      }, durationMs);
    },
  };
}

function initApp() {
  const toast = createToastController();
  const audioController = new AmbientAudioController();

  let lastShootingWishIdx = -1;
  const skyEngine = new SkyEngine(document.getElementById('sky-canvas'), {
    onShootingStarCatch() {
      audioController.playClickSfx();
      store.recordShootingStar();
      let idx = Math.floor(Math.random() * SHOOTING_STAR_WISHES.length);
      if (SHOOTING_STAR_WISHES.length > 1 && idx === lastShootingWishIdx) {
        idx = (idx + 1) % SHOOTING_STAR_WISHES.length;
      }
      lastShootingWishIdx = idx;
      toast.show('BẮT ĐƯỢC SAO BĂNG', SHOOTING_STAR_WISHES[idx], 5600);
    },
  });

  // Sync perfManager attributes on body
  perfManager.applyBodyAttributes();

  let hudApi = null;
  const router = new SceneRouter({
    skyEngine,
    onSceneChange(sceneId) {
      hudApi?.updateScene(sceneId);
    },
  });

  const handleSecretUnlocked = () => {
    toast.show(
      'ĐÃ MỞ KHÓA NGÔI SAO BÍ MẬT',
      'Một ngôi sao bí mật vừa xuất hiện trên Bản đồ bầu trời! Mở Tiến trình hành trình hoặc quay lại Bản đồ để ghé thăm nhé.',
      7000
    );
    window.setTimeout(() => {
      skyEngine.spawnBurst(window.innerWidth * 0.5, window.innerHeight * 0.45, 24, [
        '#F5FAFF',
        '#C5E9FF',
        '#73BDF5',
      ]);
    }, 150);
  };

  hudApi = mountHud({ router, audioController });

  const sceneDefs = [
    ['opening', mountOpeningScene],
    ['sky-map', mountSkyMapScene],
    ['the-sun', mountTheSunScene],
    ['wish-stars', mountWishStarsScene],
    ['cloud-nine', mountCloudNineScene],
    ['lucky-planet', mountLuckyPlanetScene],
    ['the-horizon', mountTheHorizonScene],
    ['secret-star', mountSecretStarScene],
  ];

  // Register scenes lazily so hidden destinations allocate zero DOM until visited
  for (const [id, mountFn] of sceneDefs) {
    const el = document.getElementById(`scene-${id}`);
    router.registerLazy(id, {
      element: el,
      mount: (container) =>
        mountFn(container, {
          router,
          skyEngine,
          audioController,
          onSecretUnlocked: handleSecretUnlocked,
        }),
    });
  }

  // Global delegated click SFX on interactive buttons/stars/clouds/planets
  document.addEventListener(
    'click',
    (e) => {
      const target = e.target?.closest?.('button:not(:disabled)');
      if (!target || target.dataset.noClickSfx === 'true') return;
      audioController.playClickSfx();
    },
    { capture: true, passive: true }
  );

  // Global keyboard Escape support
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    hudApi?.closePopovers();
    document.querySelectorAll('.wish-modal-backdrop.is-open').forEach((m) => {
      m.classList.remove('is-open');
      m.setAttribute('aria-hidden', 'true');
    });
  });

  // Always greet at Opening on load (while preserving all discovered progress in localStorage)
  router.goTo('opening', { immediate: true });
}

document.addEventListener('DOMContentLoaded', initApp);
