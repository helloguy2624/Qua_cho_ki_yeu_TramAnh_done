/**
 * BLUE HORIZON — Destination 1: THE SUN (Main Greeting)
 */

import { THE_SUN_CONTENT } from '../data/wishes.js';
import { store } from '../core/state.js';

export function mountTheSunScene(container, { skyEngine }) {
  const paragraphsHtml = THE_SUN_CONTENT.paragraphs
    .map((p) => `<p>${p}</p>`)
    .join('');

  container.innerHTML = `
    <div class="sun-stage">
      <button type="button" class="sun-orb-hero" id="sun-orb-btn" aria-label="Chạm vào ánh nắng" title="Chạm vào ánh nắng"></button>
      <article class="sun-card">
        <div class="eyebrow">${THE_SUN_CONTENT.eyebrow}</div>
        <h2 class="display-title sun-card__title">${THE_SUN_CONTENT.title}</h2>
        <div class="sun-card__body selectable">
          ${paragraphsHtml}
        </div>
        <p class="sun-card__quote selectable">"${THE_SUN_CONTENT.closingQuote}"</p>
      </article>
    </div>
  `;

  const sunBtn = container.querySelector('#sun-orb-btn');
  sunBtn.addEventListener('click', () => {
    const rect = sunBtn.getBoundingClientRect();
    skyEngine?.spawnBurst(
      rect.left + rect.width / 2,
      rect.top + rect.height / 2,
      28,
      ['#F5FAFF', '#C5E9FF', '#73BDF5']
    );
  });

  return {
    onEnter() {
      store.markDestinationVisited('the-sun');
    },
    onLeave() {},
  };
}
