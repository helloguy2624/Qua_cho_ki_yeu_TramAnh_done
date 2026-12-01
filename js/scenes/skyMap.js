/**
 * BLUE HORIZON — Sky Map (Main Spatial Navigation)
 * Optimized: single delegated click listener + dirty-flag updates only when visible.
 */

import { DESTINATIONS } from '../data/wishes.js';
import { icon } from '../core/icons.js';
import { store } from '../core/state.js';

function getCelestialMarkup(id) {
  switch (id) {
    case 'the-sun':
      return '<div class="celestial-sun" aria-hidden="true"></div>';
    case 'wish-stars':
      return '<div class="celestial-stars" aria-hidden="true"><span></span><span></span><span></span></div>';
    case 'cloud-nine':
      return '<div class="celestial-cloud" aria-hidden="true"></div>';
    case 'lucky-planet':
      return '<div class="celestial-planet" aria-hidden="true"></div>';
    case 'the-horizon':
      return '<div class="celestial-horizon" aria-hidden="true"></div>';
    default:
      return '';
  }
}

export function mountSkyMapScene(container, { router }) {
  let isActive = false;
  let dirty = true;
  let lastRenderKey = '';

  container.innerHTML = `
    <div class="sky-map-header">
      <div class="eyebrow">ĐIỀU HƯỚNG KHÔNG GIAN</div>
      <h2 class="display-title sky-map-title">BẢN ĐỒ BẦU TRỜI</h2>
      <p class="sky-map-hint">Chọn một địa điểm trên bầu trời để khám phá. Nhớ để ý cả những vệt sao băng thoáng qua nhé.</p>
    </div>

    <div class="sky-map-canvas" id="sky-map-canvas">
      <svg class="sky-map-paths" viewBox="0 0 1000 560" preserveAspectRatio="none" aria-hidden="true">
        <path d="M200,150 Q340,70 480,123 T770,174" fill="none" stroke="rgba(197,233,255,0.45)" stroke-width="1.5" stroke-dasharray="6 8" />
        <path d="M200,150 Q230,290 310,370 T680,380" fill="none" stroke="rgba(197,233,255,0.35)" stroke-width="1.4" stroke-dasharray="5 9" />
        <path d="M480,123 Q540,260 680,380" fill="none" stroke="rgba(197,233,255,0.28)" stroke-width="1.2" stroke-dasharray="4 8" />
      </svg>
      <div id="sky-map-nodes"></div>
    </div>
  `;

  const nodesHost = container.querySelector('#sky-map-nodes');

  // Single delegated click listener (bound once)
  nodesHost.addEventListener('click', (e) => {
    const btn = e.target.closest('.sky-node');
    if (!btn) return;
    router.goTo(btn.dataset.dest, { forwardZoom: true });
  });

  function renderNodes() {
    const visited = store.state.visitedDestinations;
    const secretUnlocked = store.state.secretStarUnlocked;
    const secretVisited = store.state.secretStarVisited;
    const renderKey = `${visited.join(',')}|${secretUnlocked}|${secretVisited}`;

    if (renderKey === lastRenderKey) {
      dirty = false;
      return;
    }
    lastRenderKey = renderKey;
    dirty = false;

    const visitedSet = new Set(visited);
    const destinationButtons = DESTINATIONS.map((dest) => {
      const isVisited = visitedSet.has(dest.id);
      const extraClass = dest.id === 'the-horizon' && !secretUnlocked ? 'sky-node--horizon-wide' : '';
      return `
        <button
          type="button"
          class="sky-node ${extraClass}"
          data-dest="${dest.id}"
          style="--x: ${dest.mapPos.x}%; --y: ${dest.mapPos.y}%;"
          aria-label="${dest.name} — ${dest.subtitle}"
        >
          <div class="sky-node__tooltip" role="tooltip">${dest.tooltip}</div>
          <div class="sky-node__visual">
            ${getCelestialMarkup(dest.id)}
          </div>
          <span class="sky-node__label">${dest.name}</span>
          <span class="sky-node__sub">
            ${isVisited ? `<span class="sky-node__visited-dot" title="Đã khám phá">${icon('check')}</span>` : ''}
            <span>${dest.subtitle}</span>
          </span>
        </button>
      `;
    }).join('');

    const secretButton = secretUnlocked
      ? `
        <button
          type="button"
          class="sky-node sky-node--secret"
          data-dest="secret-star"
          aria-label="NGÔI SAO BÍ MẬT — Đã mở khóa"
        >
          <div class="sky-node__tooltip" role="tooltip">Một ngôi sao Supernova bí mật vừa xuất hiện dành riêng cho cậu.</div>
          <div class="sky-node__visual">
            <div class="celestial-secret" aria-hidden="true"></div>
          </div>
          <span class="sky-node__label">NGÔI SAO BÍ MẬT</span>
          <span class="sky-node__sub">
            ${secretVisited ? `<span class="sky-node__visited-dot">${icon('check')}</span>` : ''}
            <span>Bí mật đã mở khóa</span>
          </span>
        </button>
      `
      : '';

    nodesHost.innerHTML = destinationButtons + secretButton;
  }

  renderNodes();

  const RELEVANT_EVENTS = new Set([
    'destination-visited',
    'wish-opened',
    'secret-visited',
    'journey-reset',
  ]);

  const unsubscribe = store.subscribe((_state, eventType) => {
    if (!RELEVANT_EVENTS.has(eventType)) return;
    if (isActive) {
      renderNodes();
    } else {
      dirty = true;
    }
  });

  return {
    onEnter() {
      isActive = true;
      if (dirty) renderNodes();
    },
    onLeave() {
      isActive = false;
    },
    destroy: unsubscribe,
  };
}
