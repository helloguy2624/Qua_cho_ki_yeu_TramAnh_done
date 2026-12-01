/**
 * BLUE HORIZON — Destination 5: THE HORIZON (Final Message)
 */

import { THE_HORIZON_CONTENT } from '../data/wishes.js';
import { SITE_CONFIG } from '../data/config.js';
import { store } from '../core/state.js';

export function mountTheHorizonScene(container, { onSecretUnlocked }) {
  const paragraphsHtml = THE_HORIZON_CONTENT.paragraphs
    .map((p) => `<p>${p}</p>`)
    .join('');

  const senderNameHtml =
    SITE_CONFIG.senderName && SITE_CONFIG.senderName.trim()
      ? `<div style="margin-top: 0.35rem; font-style: normal; font-weight: 600; color: var(--cloud-white);">${SITE_CONFIG.senderName.trim()}</div>`
      : '';

  container.innerHTML = `
    <div class="horizon-stage">
      <div class="horizon-glow-arc" aria-hidden="true"></div>
      <article class="horizon-card">
        <div class="eyebrow">${THE_HORIZON_CONTENT.eyebrow}</div>
        <h2 class="display-title horizon-title">${THE_HORIZON_CONTENT.title}</h2>
        <div class="horizon-body selectable">
          ${paragraphsHtml}
        </div>
        <div class="horizon-emphasis">${THE_HORIZON_CONTENT.emphasis}</div>
        <footer class="horizon-signature selectable">
          "${SITE_CONFIG.closingSignature}"
          ${senderNameHtml}
        </footer>
      </article>
    </div>
  `;

  return {
    onEnter() {
      const prevSecret = store.state.secretStarUnlocked;
      store.markDestinationVisited('the-horizon');
      if (!prevSecret && store.state.secretStarUnlocked) {
        onSecretUnlocked?.();
      }
    },
    onLeave() {},
  };
}
