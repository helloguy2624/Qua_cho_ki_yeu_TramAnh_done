/**
 * BLUE HORIZON — Destination 2: WISH STARS & CONSTELLATION COLLECTION
 * Optimized: creates star DOM once, delegates click events, updates classes in-place.
 */

import {
  WISH_THEMES,
  WISH_STARS_LIST,
  CONSTELLATION_EDGES,
  SECRET_STAR_CONTENT,
} from '../data/wishes.js';
import { SITE_CONFIG } from '../data/config.js';
import { icon } from '../core/icons.js';
import { store } from '../core/state.js';

export function mountWishStarsScene(container, { skyEngine, onSecretUnlocked }) {
  let activeTheme = 'all';
  let currentWishIndex = 0;
  let isActive = false;
  let dirty = true;
  let lastConstellationKey = '';

  container.innerHTML = `
    <div class="wish-header">
      <div>
        <div class="eyebrow">TRẠM 02 · CHÒM SAO NEBULA</div>
        <h2 class="display-title wish-header__title">NHỮNG NGÔI SAO ƯỚC</h2>
      </div>
      <div class="wish-progress-pill" id="wish-counter-pill">
        ${icon('star')}
        <span id="wish-counter-text">0 / ${WISH_STARS_LIST.length} NGÔI SAO ĐÃ SÁNG</span>
      </div>
    </div>

    <div class="wish-themes" id="wish-themes-bar" role="tablist" aria-label="Chủ đề lời chúc">
      ${WISH_THEMES.map(
        (t) => `
        <button type="button" class="wish-theme-chip ${t.id === 'all' ? 'is-active' : ''}" data-theme="${t.id}">
          ${t.label}
        </button>
      `
      ).join('')}
    </div>

    <div class="constellation-banner" id="constellation-banner" hidden>
      ${SECRET_STAR_CONTENT.constellationBanner}
    </div>

    <div class="starfield-board" id="starfield-board">
      <svg class="constellation-svg" id="constellation-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"></svg>
      <div id="wish-stars-layer"></div>
    </div>

    <div class="wish-modal-backdrop" id="wish-modal" role="dialog" aria-modal="true" aria-labelledby="wish-modal-code" aria-hidden="true">
      <div class="glass-panel wish-modal-card">
        <span class="wish-modal__theme" id="wish-modal-theme"></span>
        <h3 class="wish-modal__code" id="wish-modal-code"></h3>
        <p class="wish-modal__text selectable" id="wish-modal-text"></p>
        <div class="wish-modal__actions">
          <button type="button" class="btn btn-primary btn-pill-sm" id="btn-next-wish">
            <span>ĐIỀU ƯỚC TIẾP THEO</span>
            ${icon('arrowRight')}
          </button>
          <button type="button" class="btn btn-ghost btn-pill-sm" id="btn-close-wish">
            ${icon('x')}
            <span>ĐÓNG</span>
          </button>
        </div>
      </div>
    </div>
  `;

  const themesBar = container.querySelector('#wish-themes-bar');
  const constellationBanner = container.querySelector('#constellation-banner');
  const constellationSvg = container.querySelector('#constellation-svg');
  const starsLayer = container.querySelector('#wish-stars-layer');
  const counterText = container.querySelector('#wish-counter-text');
  const modal = container.querySelector('#wish-modal');
  const modalTheme = container.querySelector('#wish-modal-theme');
  const modalCode = container.querySelector('#wish-modal-code');
  const modalText = container.querySelector('#wish-modal-text');
  const nextBtn = container.querySelector('#btn-next-wish');
  const closeBtn = container.querySelector('#btn-close-wish');

  // Create star buttons once (never destroyed on click)
  starsLayer.innerHTML = WISH_STARS_LIST.map((wish, idx) => {
    const numLabel = String(idx + 1).padStart(2, '0');
    return `
      <button
        type="button"
        class="wish-star-btn"
        data-index="${idx}"
        data-wish-id="${wish.id}"
        data-theme="${wish.theme}"
        data-num="${numLabel}"
        style="--x: ${wish.pos.x}%; --y: ${wish.pos.y}%; --scale: ${wish.size};"
        aria-label="${wish.code} (${wish.themeLabel})"
      >
        <span class="wish-star-glyph" aria-hidden="true"></span>
      </button>
    `;
  }).join('');

  const starButtons = Array.from(starsLayer.querySelectorAll('.wish-star-btn'));

  // Single delegated click listener for all 18 stars
  starsLayer.addEventListener('click', (e) => {
    const btn = e.target.closest('.wish-star-btn');
    if (!btn) return;
    const idx = Number(btn.dataset.index);
    const rect = btn.getBoundingClientRect();
    skyEngine?.spawnBurst(
      rect.left + rect.width / 2,
      rect.top + rect.height / 2,
      20,
      ['#F5FAFF', '#C5E9FF', '#73BDF5']
    );
    openWish(idx);
  });

  function updateBoard() {
    dirty = false;
    const openedSet = new Set(store.state.openedWishes);
    const openedCount = openedSet.size;
    const isConstellationComplete =
      openedCount >= SITE_CONFIG.requiredWishesForConstellation;

    counterText.textContent = `${openedCount} / ${WISH_STARS_LIST.length} NGÔI SAO ĐÃ SÁNG`;
    constellationBanner.hidden = !isConstellationComplete;

    // Update star classes in place (zero DOM rebuild)
    for (let i = 0; i < starButtons.length; i++) {
      const btn = starButtons[i];
      const isOpened = openedSet.has(btn.dataset.wishId);
      const isDimmed = activeTheme !== 'all' && btn.dataset.theme !== activeTheme;
      btn.classList.toggle('is-opened', isOpened);
      btn.classList.toggle('is-dimmed', isDimmed);
    }

    // Only redraw SVG constellation lines when opened wishes actually change
    const constellationKey = `${store.state.openedWishes.join(',')}|${isConstellationComplete}`;
    if (constellationKey !== lastConstellationKey) {
      lastConstellationKey = constellationKey;
      const linesHtml = CONSTELLATION_EDGES.map(([a, b]) => {
        const starA = WISH_STARS_LIST[a];
        const starB = WISH_STARS_LIST[b];
        if (!starA || !starB) return '';
        const bothLit = openedSet.has(starA.id) && openedSet.has(starB.id);
        if (!isConstellationComplete && !bothLit) return '';
        return `<line class="constellation-line ${isConstellationComplete ? 'is-lit' : ''}" x1="${starA.pos.x}" y1="${starA.pos.y}" x2="${starB.pos.x}" y2="${starB.pos.y}" />`;
      }).join('');
      constellationSvg.innerHTML = linesHtml;
    }
  }

  function openWish(idx) {
    currentWishIndex = (idx + WISH_STARS_LIST.length) % WISH_STARS_LIST.length;
    const wish = WISH_STARS_LIST[currentWishIndex];

    const prevSecret = store.state.secretStarUnlocked;
    store.markWishOpened(wish.id);

    modalTheme.textContent = wish.themeLabel;
    modalCode.textContent = wish.code;
    modalText.textContent = wish.text;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');

    // Sync immediately in case wish was already previously opened (so store didn't emit)
    if (dirty) updateBoard();

    if (!prevSecret && store.state.secretStarUnlocked) {
      onSecretUnlocked?.();
    }
  }

  function closeWish() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
  }

  // Single delegated click listener for theme chips
  themesBar.addEventListener('click', (e) => {
    const chip = e.target.closest('.wish-theme-chip');
    if (!chip) return;
    activeTheme = chip.dataset.theme;
    themesBar.querySelectorAll('.wish-theme-chip').forEach((c) => c.classList.remove('is-active'));
    chip.classList.add('is-active');
    updateBoard();
  });

  nextBtn.addEventListener('click', () => {
    if (activeTheme === 'all') {
      openWish(currentWishIndex + 1);
      return;
    }
    const matching = WISH_STARS_LIST.map((w, i) => ({ w, i })).filter(
      (item) => item.w.theme === activeTheme
    );
    const pos = matching.findIndex((item) => item.i === currentWishIndex);
    const nextItem = matching[(pos + 1) % matching.length] || matching[0];
    openWish(nextItem ? nextItem.i : currentWishIndex + 1);
  });

  closeBtn.addEventListener('click', closeWish);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeWish();
  });

  updateBoard();

  const unsubscribe = store.subscribe((_state, eventType) => {
    if (eventType !== 'wish-opened' && eventType !== 'journey-reset') return;
    if (isActive) {
      updateBoard();
    } else {
      dirty = true;
    }
  });

  return {
    onEnter() {
      isActive = true;
      const prevSecret = store.state.secretStarUnlocked;
      store.markDestinationVisited('wish-stars');
      if (dirty) updateBoard();
      if (!prevSecret && store.state.secretStarUnlocked) {
        onSecretUnlocked?.();
      }
    },
    onLeave() {
      isActive = false;
      closeWish();
    },
    destroy: unsubscribe,
  };
}
