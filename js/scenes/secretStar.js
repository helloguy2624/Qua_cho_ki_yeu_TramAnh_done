/**
 * BLUE HORIZON — Secret Star Scene
 * Unlocks after visiting all 5 destinations and opening at least 15 wishes.
 */

import { SECRET_STAR_CONTENT } from '../data/wishes.js';
import { store } from '../core/state.js';

export function mountSecretStarScene(container, { skyEngine }) {
  container.innerHTML = `
    <div class="secret-stage">
      <div class="secret-beacon" id="secret-beacon">
        <div class="secret-beacon__ring" aria-hidden="true"></div>
        <div class="secret-beacon__star" aria-hidden="true"></div>
      </div>

      <article class="glass-panel secret-card">
        <div class="eyebrow">${SECRET_STAR_CONTENT.badge}</div>
        <h2 class="display-title secret-card__title">${SECRET_STAR_CONTENT.title}</h2>
        <p class="secret-card__message selectable">${SECRET_STAR_CONTENT.message}</p>
      </article>
    </div>
  `;

  const beacon = container.querySelector('#secret-beacon');

  return {
    onEnter() {
      store.markSecretVisited();
      const rect = beacon.getBoundingClientRect();
      window.setTimeout(() => {
        skyEngine?.spawnBurst(
          rect.left + rect.width / 2 || window.innerWidth / 2,
          rect.top + rect.height / 2 || window.innerHeight * 0.35,
          36,
          ['#F5FAFF', '#C5E9FF', '#73BDF5']
        );
      }, 240);
    },
    onLeave() {},
  };
}
