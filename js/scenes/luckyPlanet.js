/**
 * BLUE HORIZON — Destination 4: LUCKY PLANET (Random Surprise)
 * Plays dedicated planet ping SFX with strict auto self-cut on rapid clicks.
 */

import { LUCKY_PLANET_CONTENT } from '../data/wishes.js';
import { icon } from '../core/icons.js';
import { store } from '../core/state.js';

const INITIAL_PROMPT = 'Chạm vào hành tinh ở trên để nhận tín hiệu may mắn đầu tiên nhé.';

export function mountLuckyPlanetScene(container, { skyEngine, audioController, onSecretUnlocked }) {
  let lastIndex = -1;
  let rollTimer = null;
  let tryAgainBtn = null;

  container.innerHTML = `
    <div class="planet-stage">
      <div>
        <div class="eyebrow">${LUCKY_PLANET_CONTENT.eyebrow}</div>
        <h2 class="display-title planet-title">${LUCKY_PLANET_CONTENT.title}</h2>
      </div>
      <p class="planet-subtitle">${LUCKY_PLANET_CONTENT.subtitle}</p>

      <button type="button" class="planet-button" id="lucky-planet-btn" data-no-click-sfx="true" aria-label="Chạm vào hành tinh may mắn để nhận tín hiệu tích cực">
        <span class="planet-ring" aria-hidden="true"></span>
        <span class="planet-ring planet-ring--outer" aria-hidden="true"></span>
        <span class="planet-sphere" aria-hidden="true"></span>
      </button>

      <div class="glass-panel planet-result-box" id="lucky-result-box" aria-live="polite">
        <p class="planet-result-text selectable" id="lucky-result-text">${INITIAL_PROMPT}</p>
      </div>
    </div>
  `;

  const planetBtn = container.querySelector('#lucky-planet-btn');
  const resultBox = container.querySelector('#lucky-result-box');
  const resultText = container.querySelector('#lucky-result-text');

  function ensureTryAgainButton() {
    if (tryAgainBtn) return;
    tryAgainBtn = document.createElement('button');
    tryAgainBtn.type = 'button';
    tryAgainBtn.className = 'btn btn-ghost btn-pill-sm';
    tryAgainBtn.id = 'lucky-try-again';
    tryAgainBtn.setAttribute('data-no-click-sfx', 'true');
    tryAgainBtn.innerHTML = `${icon('refreshCw')}<span>${LUCKY_PLANET_CONTENT.tryAgainLabel}</span>`;
    tryAgainBtn.addEventListener('click', rollPrediction);
    resultBox.appendChild(tryAgainBtn);
  }

  function resetInitialView() {
    clearTimeout(rollTimer);
    rollTimer = null;
    planetBtn.classList.remove('is-spinning');
    resultText.textContent = INITIAL_PROMPT;
    if (tryAgainBtn) {
      tryAgainBtn.remove();
      tryAgainBtn = null;
    }
  }

  function rollPrediction() {
    clearTimeout(rollTimer);

    // Stop any previous ping immediately and play fresh ping (auto self-cut)
    audioController?.playPlanetSfx();

    // Restart spin animation cleanly even on rapid repeated clicks
    planetBtn.classList.remove('is-spinning');
    void planetBtn.offsetWidth;
    planetBtn.classList.add('is-spinning');

    const rect = planetBtn.getBoundingClientRect();
    skyEngine?.spawnBurst(
      rect.left + rect.width / 2,
      rect.top + rect.height / 2,
      20,
      ['#F5FAFF', '#C5E9FF', '#73BDF5', '#246BCE']
    );

    const list = LUCKY_PLANET_CONTENT.predictions;
    let nextIdx = Math.floor(Math.random() * list.length);
    if (list.length > 1 && nextIdx === lastIndex) {
      nextIdx = (nextIdx + 1) % list.length;
    }
    lastIndex = nextIdx;

    rollTimer = window.setTimeout(() => {
      resultText.textContent = list[nextIdx];
      ensureTryAgainButton();
      planetBtn.classList.remove('is-spinning');
      store.recordLuckyRoll();
      rollTimer = null;
    }, 520);
  }

  planetBtn.addEventListener('click', rollPrediction);

  return {
    onEnter() {
      resetInitialView();
      const prevSecret = store.state.secretStarUnlocked;
      store.markDestinationVisited('lucky-planet');
      if (!prevSecret && store.state.secretStarUnlocked) {
        onSecretUnlocked?.();
      }
    },
    onLeave() {
      clearTimeout(rollTimer);
      rollTimer = null;
      planetBtn.classList.remove('is-spinning');
      audioController?.stopPlanetSfx();
    },
  };
}
