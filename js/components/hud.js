/**
 * BLUE HORIZON — Floating HUD (Back to Sky Map, Journey Progress, Sky Forecast, Ambient Audio)
 */

import { SITE_CONFIG } from '../data/config.js';
import { icon } from '../core/icons.js';
import { store } from '../core/state.js';

export function mountHud({ router, audioController }) {
  const hudRoot = document.getElementById('hud-root');

  hudRoot.innerHTML = `
    <header class="hud-top">
      <div class="hud-top__left">
        <button type="button" class="hud-pill hud-pill--with-text hud-pill--hidden" id="btn-back-sky-map">
          ${icon('arrowLeft')}
          <span>QUAY LẠI BẢN ĐỒ</span>
        </button>
      </div>

      <div class="hud-top__right">
        <button type="button" class="hud-pill" id="btn-toggle-forecast" aria-expanded="false" aria-controls="popover-forecast">
          ${icon('cloudSun')}
          <span>DỰ BÁO BẦU TRỜI</span>
        </button>
        <button type="button" class="hud-pill hud-pill--with-text" id="btn-toggle-progress" aria-expanded="false" aria-controls="popover-progress">
          ${icon('sparkles')}
          <span id="hud-progress-label">0%</span>
        </button>
      </div>
    </header>

    <!-- Dự báo bầu trời hôm nay -->
    <aside class="glass-panel hud-popover" id="popover-forecast" role="dialog" aria-label="Dự báo bầu trời hôm nay" aria-hidden="true">
      <div class="hud-popover__head">
        <span class="hud-popover__title">DỰ BÁO BẦU TRỜI HÔM NAY</span>
        <button type="button" class="hud-popover__close" id="btn-close-forecast" aria-label="Đóng dự báo">
          ${icon('x')}
        </button>
      </div>
      <div id="forecast-metrics-list">
        ${SITE_CONFIG.forecastMetrics
          .map(
            (m) => `
          <div class="forecast-item">
            <div class="forecast-item__top">
              <span>${m.label}</span>
              <strong>${m.value}%</strong>
            </div>
            <div class="forecast-item__bar">
              <div class="forecast-item__fill" data-target="${m.value}"></div>
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    </aside>

    <!-- Tiến trình hành trình -->
    <aside class="glass-panel hud-popover" id="popover-progress" role="dialog" aria-label="Tiến trình hành trình" aria-hidden="true">
      <div class="hud-popover__head">
        <span class="hud-popover__title">TIẾN TRÌNH HÀNH TRÌNH</span>
        <button type="button" class="hud-popover__close" id="btn-close-progress" aria-label="Đóng tiến trình">
          ${icon('x')}
        </button>
      </div>

      <div class="progress-row">
        <span>Địa điểm đã khám phá</span>
        <span id="prog-destinations">0 / 5</span>
      </div>
      <div class="progress-row">
        <span>Lời chúc đã mở</span>
        <span id="prog-wishes">0 / 18</span>
      </div>
      <div class="progress-row">
        <span>Ngôi sao bí mật</span>
        <span id="prog-secret">Chưa mở</span>
      </div>
      <div class="progress-row">
        <span>Mức độ hoàn thành</span>
        <span id="prog-percent">0%</span>
      </div>

      <div class="progress-bar-track">
        <div class="progress-bar-fill" id="prog-bar-fill"></div>
      </div>

      <div style="display: flex; flex-direction: column; gap: 0.55rem;">
        <button type="button" class="btn btn-primary btn-pill-sm" id="btn-open-secret" hidden>
          ${icon('star')}
          <span>GHÉ THĂM NGÔI SAO BÍ MẬT</span>
        </button>
        <button type="button" class="btn btn-ghost btn-pill-sm" id="btn-reset-journey">
          ${icon('refreshCw')}
          <span id="reset-label">ĐẶT LẠI HÀNH TRÌNH</span>
        </button>
      </div>
    </aside>

    <!-- Thanh nhạc nền -->
    <footer class="hud-bottom">
      <div class="audio-widget" id="audio-widget">
        <button type="button" class="audio-widget__btn" id="btn-audio-toggle" aria-label="Bật hoặc tắt nhạc nền">
          ${icon('play')}
        </button>
        <div class="audio-widget__meta">
          <span class="audio-widget__title">${SITE_CONFIG.musicTitle}</span>
          <span class="audio-widget__status" id="audio-status-text">Chế độ chờ</span>
        </div>
        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          value="0.45"
          class="audio-widget__volume"
          id="audio-volume-slider"
          aria-label="Âm lượng nhạc nền"
        />
      </div>
    </footer>
  `;

  const backBtn = hudRoot.querySelector('#btn-back-sky-map');
  const forecastBtn = hudRoot.querySelector('#btn-toggle-forecast');
  const progressBtn = hudRoot.querySelector('#btn-toggle-progress');
  const forecastPopover = hudRoot.querySelector('#popover-forecast');
  const progressPopover = hudRoot.querySelector('#popover-progress');
  const closeForecast = hudRoot.querySelector('#btn-close-forecast');
  const closeProgress = hudRoot.querySelector('#btn-close-progress');

  const progLabel = hudRoot.querySelector('#hud-progress-label');
  const progDest = hudRoot.querySelector('#prog-destinations');
  const progWishes = hudRoot.querySelector('#prog-wishes');
  const progSecret = hudRoot.querySelector('#prog-secret');
  const progPercent = hudRoot.querySelector('#prog-percent');
  const progFill = hudRoot.querySelector('#prog-bar-fill');
  const openSecretBtn = hudRoot.querySelector('#btn-open-secret');
  const resetBtn = hudRoot.querySelector('#btn-reset-journey');
  const resetLabel = hudRoot.querySelector('#reset-label');

  const audioBtn = hudRoot.querySelector('#btn-audio-toggle');
  const audioStatus = hudRoot.querySelector('#audio-status-text');
  const volumeSlider = hudRoot.querySelector('#audio-volume-slider');

  let resetArmed = false;
  let resetTimer = null;

  function closePopovers() {
    forecastPopover.classList.remove('is-open');
    forecastPopover.setAttribute('aria-hidden', 'true');
    forecastBtn.setAttribute('aria-expanded', 'false');

    progressPopover.classList.remove('is-open');
    progressPopover.setAttribute('aria-hidden', 'true');
    progressBtn.setAttribute('aria-expanded', 'false');

    forecastPopover.querySelectorAll('.forecast-item__fill').forEach((bar) => {
      bar.style.width = '0%';
    });
  }

  function openForecast() {
    const wasOpen = forecastPopover.classList.contains('is-open');
    closePopovers();
    if (wasOpen) return;

    forecastPopover.classList.add('is-open');
    forecastPopover.setAttribute('aria-hidden', 'false');
    forecastBtn.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => {
      forecastPopover.querySelectorAll('.forecast-item__fill').forEach((bar) => {
        bar.style.width = `${bar.dataset.target}%`;
      });
    });
  }

  function openProgress() {
    const wasOpen = progressPopover.classList.contains('is-open');
    closePopovers();
    if (wasOpen) return;

    progressPopover.classList.add('is-open');
    progressPopover.setAttribute('aria-hidden', 'false');
    progressBtn.setAttribute('aria-expanded', 'true');
  }

  function renderProgress() {
    const summary = store.getProgressSummary();
    progLabel.textContent = `${summary.percentage}%`;
    progDest.textContent = `${summary.destinationsVisited} / ${summary.totalDestinations}`;
    progWishes.textContent = `${summary.wishesOpened} / ${summary.totalWishes}`;
    progPercent.textContent = `${summary.percentage}%`;
    progFill.style.width = `${summary.percentage}%`;

    if (summary.secretStarUnlocked) {
      progSecret.textContent = summary.secretStarVisited ? 'Đã khám phá' : 'Đã mở khóa';
      openSecretBtn.hidden = false;
    } else {
      progSecret.textContent = 'Chưa mở (5 nơi & 15 lời chúc)';
      openSecretBtn.hidden = true;
    }
  }

  backBtn.addEventListener('click', () => {
    closePopovers();
    router.goTo('sky-map', { forwardZoom: false });
  });

  forecastBtn.addEventListener('click', openForecast);
  progressBtn.addEventListener('click', openProgress);
  closeForecast.addEventListener('click', closePopovers);
  closeProgress.addEventListener('click', closePopovers);

  openSecretBtn.addEventListener('click', () => {
    closePopovers();
    router.goTo('secret-star', { forwardZoom: true });
  });

  resetBtn.addEventListener('click', () => {
    if (!resetArmed) {
      resetArmed = true;
      resetLabel.textContent = 'XÁC NHẬN ĐẶT LẠI?';
      clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        resetArmed = false;
        resetLabel.textContent = 'ĐẶT LẠI HÀNH TRÌNH';
      }, 3200);
      return;
    }

    clearTimeout(resetTimer);
    resetArmed = false;
    resetLabel.textContent = 'ĐẶT LẠI HÀNH TRÌNH';
    store.resetJourney();
    closePopovers();
    router.goTo('opening', { forwardZoom: false });
  });

  // Ambient Audio bindings
  audioBtn.addEventListener('click', () => {
    audioController.togglePlay();
  });

  volumeSlider.addEventListener('input', (e) => {
    audioController.setVolume(e.target.value);
  });

  audioController.subscribe((snap) => {
    volumeSlider.value = String(snap.volume);
    if (!snap.hasTrack) {
      audioBtn.innerHTML = icon('music');
      audioBtn.disabled = true;
      volumeSlider.disabled = true;
      audioStatus.textContent =
        snap.status === 'error'
          ? 'Không tải được tệp nhạc'
          : 'Chế độ chờ';
      return;
    }

    audioBtn.disabled = false;
    volumeSlider.disabled = false;
    if (snap.isPlaying) {
      audioBtn.innerHTML = icon('pause');
      audioStatus.textContent = 'Đeo tai nghe để có trải nghiệm tốt nhất nha Tranh';
    } else {
      audioBtn.innerHTML = icon('play');
      audioStatus.textContent =
        snap.status === 'ready'
          ? 'Đeo tai nghe để có trải nghiệm tốt nhất nha Tranh'
          : 'Đang tạm dừng · Bấm để phát';
    }
  });

  // Close popovers on outside click
  document.addEventListener('pointerdown', (e) => {
    if (
      !forecastPopover.contains(e.target) &&
      !progressPopover.contains(e.target) &&
      !forecastBtn.contains(e.target) &&
      !progressBtn.contains(e.target)
    ) {
      closePopovers();
    }
  });

  renderProgress();
  store.subscribe((_state, eventType) => {
    if (eventType === 'audio-updated') return;
    renderProgress();
  });

  return {
    updateScene(sceneId) {
      const showBack = sceneId !== 'opening' && sceneId !== 'sky-map';
      backBtn.classList.toggle('hud-pill--hidden', !showBack);
      closePopovers();
    },
    closePopovers,
  };
}
