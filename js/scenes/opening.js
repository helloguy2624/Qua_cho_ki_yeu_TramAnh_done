/**
 * BLUE HORIZON — Opening Experience Scene
 */

import { OPENING_CONTENT } from '../data/wishes.js';
import { icon } from '../core/icons.js';
import { store } from '../core/state.js';

export function mountOpeningScene(container, { router, audioController }) {
  container.innerHTML = `
    <div class="opening-container">
      <div class="opening-halo" aria-hidden="true"></div>
      <div class="opening-brand">BLUE HORIZON</div>
      <h1 class="display-title opening-title">${OPENING_CONTENT.greeting}</h1>
      <p class="opening-subtitle-vi">${OPENING_CONTENT.subtitleVi}</p>
      <p class="opening-subtitle-en">"${OPENING_CONTENT.subtitleEn}"</p>

      <div class="opening-actions">
        <button type="button" class="btn btn-primary" id="btn-explore-sky">
          ${icon('compass')}
          <span>${OPENING_CONTENT.exploreLabel}</span>
        </button>
        <button type="button" class="btn btn-ghost" id="btn-what-is-this">
          ${icon('info')}
          <span>${OPENING_CONTENT.whatIsThisLabel}</span>
        </button>
      </div>
    </div>

    <div class="wish-modal-backdrop" id="what-is-this-modal" role="dialog" aria-modal="true" aria-labelledby="what-title" aria-hidden="true">
      <div class="glass-panel wish-modal-card">
        <div class="eyebrow">${OPENING_CONTENT.whatIsThisTitle}</div>
        <h2 class="wish-modal__code" id="what-title" style="margin-top: 0.5rem;">${OPENING_CONTENT.whatIsThisLabel}</h2>
        <p class="wish-modal__text">${OPENING_CONTENT.whatIsThisBody}</p>
        <div class="wish-modal__actions">
          <button type="button" class="btn btn-primary btn-pill-sm" id="btn-close-what">
            ${icon('x')}
            <span>${OPENING_CONTENT.closeLabel}</span>
          </button>
        </div>
      </div>
    </div>
  `;

  const exploreBtn = container.querySelector('#btn-explore-sky');
  const whatBtn = container.querySelector('#btn-what-is-this');
  const modal = container.querySelector('#what-is-this-modal');
  const closeWhatBtn = container.querySelector('#btn-close-what');

  const closeModal = () => {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
  };

  exploreBtn.addEventListener('click', () => {
    audioController?.startOnUserGesture();
    store.markEnteredSkyMap();
    router.goTo('sky-map', { forwardZoom: true });
  });

  whatBtn.addEventListener('click', () => {
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    closeWhatBtn.focus();
  });

  closeWhatBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  return {
    onEnter() {},
    onLeave() {
      closeModal();
    },
  };
}
