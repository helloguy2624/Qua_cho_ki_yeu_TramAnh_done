/**
 * BLUE HORIZON — Performance & Adaptive Device Tier Manager
 * Evaluates hardware capability, input type, and visibility state
 * so visual richness scales smoothly across desktop, laptop, tablet, and mobile.
 */

class PerformanceManager {
  constructor() {
    this.reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.coarsePointerQuery = window.matchMedia('(pointer: coarse)');
    this.listeners = new Set();

    this.isTouch = this.coarsePointerQuery.matches || navigator.maxTouchPoints > 0;
    this.reducedMotion = this.reducedMotionQuery.matches;
    this.tier = this.detectTier();
    this.isHidden = document.hidden;

    this.applyBodyAttributes();
    this.bindEvents();
  }

  detectTier() {
    if (this.reducedMotion) return 'low';

    const cores = navigator.hardwareConcurrency || 4;
    const memory = navigator.deviceMemory || 4;

    if (cores <= 2 || memory <= 2) {
      return 'low';
    }
    if (cores <= 4 || memory <= 4 || this.isTouch) {
      return 'medium';
    }
    return 'high';
  }

  applyBodyAttributes() {
    document.body.dataset.perfTier = this.tier;
    document.body.dataset.touch = this.isTouch ? 'true' : 'false';
    document.body.classList.toggle('reduce-motion', this.reducedMotion);
    document.body.classList.toggle('is-tab-hidden', this.isHidden);
  }

  bindEvents() {
    document.addEventListener('visibilitychange', () => {
      this.isHidden = document.hidden;
      document.body.classList.toggle('is-tab-hidden', this.isHidden);
      this.notify();
    });

    this.reducedMotionQuery.addEventListener?.('change', () => {
      this.reducedMotion = this.reducedMotionQuery.matches;
      this.tier = this.detectTier();
      this.applyBodyAttributes();
      this.notify();
    });

    this.coarsePointerQuery.addEventListener?.('change', () => {
      this.isTouch = this.coarsePointerQuery.matches || navigator.maxTouchPoints > 0;
      this.tier = this.detectTier();
      this.applyBodyAttributes();
      this.notify();
    });
  }

  getSkyProfile() {
    const base = {
      high: {
        maxStars: 125,
        minStars: 60,
        maxDust: 34,
        minDust: 18,
        burstPoolSize: 72,
        maxDpr: 1.75,
        enableParallax: !this.isTouch,
        enablePointerGlow: !this.isTouch,
        frameIntervalMs: 0,
      },
      medium: {
        maxStars: 82,
        minStars: 42,
        maxDust: 22,
        minDust: 12,
        burstPoolSize: 48,
        maxDpr: 1.5,
        enableParallax: !this.isTouch,
        enablePointerGlow: !this.isTouch,
        frameIntervalMs: 0,
      },
      low: {
        maxStars: 46,
        minStars: 26,
        maxDust: 12,
        minDust: 8,
        burstPoolSize: 28,
        maxDpr: 1,
        enableParallax: false,
        enablePointerGlow: false,
        frameIntervalMs: 25, // ~40 FPS cap on low-power devices
      },
    };

    return {
      tier: this.tier,
      isTouch: this.isTouch,
      reducedMotion: this.reducedMotion,
      isHidden: this.isHidden,
      ...base[this.tier],
    };
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    const profile = this.getSkyProfile();
    for (const fn of this.listeners) {
      fn(profile);
    }
  }
}

export const perfManager = new PerformanceManager();
