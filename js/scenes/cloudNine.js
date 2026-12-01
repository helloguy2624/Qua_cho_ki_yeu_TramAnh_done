/**
 * BLUE HORIZON — Destination 3: CLOUD NINE (Positive Station)
 * Optimized: creates 4 cloud DOM nodes once, delegates clicks, updates classes in-place.
 */

import { CLOUD_NINE_ITEMS } from '../data/wishes.js';
import { store } from '../core/state.js';

export function mountCloudNineScene(container, { skyEngine, onSecretUnlocked }) {
  let isActive = false;
  let dirty = true;

  container.innerHTML = `
    <div class="cloud-nine-stage">
      <header class="cloud-nine-header">
        <div class="eyebrow">TRẠM 03 · TẦNG MÂY TÍCH CỰC</div>
        <h2 class="display-title cloud-nine-header__title">CHÍN TẦNG MÂY</h2>
        <p class="cloud-nine-header__sub">Chạm vào từng đám mây trắng để mở ra những điều tích cực nhẹ nhàng.</p>
      </header>

      <div class="cloud-grid" id="cloud-grid">
        ${CLOUD_NINE_ITEMS.map(
          (item) => `
          <button
            type="button"
            class="cloud-puff-card"
            data-cloud="${item.id}"
            aria-expanded="false"
          >
            <div class="cloud-puff-card__badge">${item.tagline}</div>
            <h3 class="cloud-puff-card__title">${item.title}</h3>
            <div class="cloud-puff-card__prompt">Chạm để mở lời chúc</div>
            <p class="cloud-puff-card__message selectable">${item.message}</p>
          </button>
        `
        ).join('')}
      </div>
    </div>
  `;

  const grid = container.querySelector('#cloud-grid');
  const cards = Array.from(grid.querySelectorAll('.cloud-puff-card'));

  grid.addEventListener('click', (e) => {
    const card = e.target.closest('.cloud-puff-card');
    if (!card) return;

    const cloudId = card.dataset.cloud;
    card.classList.add('is-puffing');
    window.setTimeout(() => card.classList.remove('is-puffing'), 340);

    const rect = card.getBoundingClientRect();
    skyEngine?.spawnBurst(
      rect.left + rect.width / 2,
      rect.top + rect.height / 2,
      18,
      ['#F5FAFF', '#C5E9FF', '#73BDF5']
    );

    store.markCloudOpened(cloudId);
    card.classList.add('is-revealed');
    card.setAttribute('aria-expanded', 'true');
  });

  function syncClouds() {
    dirty = false;
    const opened = new Set(store.state.openedClouds);
    for (const card of cards) {
      const isRevealed = opened.has(card.dataset.cloud);
      card.classList.toggle('is-revealed', isRevealed);
      card.setAttribute('aria-expanded', isRevealed ? 'true' : 'false');
    }
  }

  syncClouds();

  const unsubscribe = store.subscribe((_state, eventType) => {
    if (eventType !== 'cloud-opened' && eventType !== 'journey-reset') return;
    if (isActive) {
      syncClouds();
    } else {
      dirty = true;
    }
  });

  return {
    onEnter() {
      isActive = true;
      const prevSecret = store.state.secretStarUnlocked;
      store.markDestinationVisited('cloud-nine');
      if (dirty) syncClouds();
      if (!prevSecret && store.state.secretStarUnlocked) {
        onSecretUnlocked?.();
      }
    },
    onLeave() {
      isActive = false;
    },
    destroy: unsubscribe,
  };
}
