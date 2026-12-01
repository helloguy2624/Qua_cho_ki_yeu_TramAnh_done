/**
 * BLUE HORIZON — Ambient Music, Click SFX & Planet Ping (Auto Self-Cut) Controller
 * - Never autoplays background music before browser/user permission.
 * - Preloads SFX into decoded Web Audio buffers for zero-latency playback.
 * - Planet SFX enforces strict auto self-cut: stops & disconnects previous sound before playing new one.
 */

import { SITE_CONFIG } from '../data/config.js';
import { store } from './state.js';

export class AmbientAudioController {
  constructor() {
    this.src = (SITE_CONFIG.musicSrc || '').trim();
    this.audio = null;
    this.status = this.src ? 'ready' : 'unconfigured'; // 'unconfigured' | 'ready' | 'playing' | 'paused' | 'error'
    this.listeners = new Set();

    // Shared Web Audio Context
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.sfxCtx = AudioCtx ? new AudioCtx() : null;

    // Click SFX state
    this.sfxSrc = (SITE_CONFIG.clickSfxSrc || '').trim();
    this.sfxBaseVolume = SITE_CONFIG.clickSfxVolume ?? 0.45;
    this.sfxBuffer = null;
    this.sfxFallbackPool = [];
    this.sfxFallbackIdx = 0;
    this.lastSfxTime = 0;

    // Planet Ping SFX state (strict auto self-cut)
    this.planetSfxSrc = (SITE_CONFIG.planetSfxSrc || '').trim();
    this.planetSfxBaseVolume = SITE_CONFIG.planetSfxVolume ?? 0.55;
    this.planetSfxBuffer = null;
    this.planetSfxFallback = null;
    this.activePlanetSource = null;
    this.activePlanetGain = null;

    if (this.src) {
      this.audio = new Audio(this.src);
      this.audio.loop = true;
      this.audio.preload = 'metadata';
      this.audio.volume = store.state.audio.volume ?? 0.45;

      this.audio.addEventListener('error', () => {
        this.status = 'error';
        this.notify();
      });

      this.audio.addEventListener('ended', () => {
        this.status = 'paused';
        this.notify();
      });
    }

    if (this.sfxSrc) {
      this.initClickSfx();
    }
    if (this.planetSfxSrc) {
      this.initPlanetSfx();
    }
  }

  decodeBuffer(url, onDecoded) {
    if (!this.sfxCtx || !url) return;
    fetch(url)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((buf) => (buf && this.sfxCtx ? this.sfxCtx.decodeAudioData(buf) : null))
      .then((decoded) => {
        if (decoded) onDecoded(decoded);
      })
      .catch(() => {});
  }

  initClickSfx() {
    for (let i = 0; i < 2; i++) {
      const a = new Audio(this.sfxSrc);
      a.preload = 'auto';
      a.volume = this.sfxBaseVolume;
      this.sfxFallbackPool.push(a);
    }
    this.decodeBuffer(this.sfxSrc, (decoded) => {
      this.sfxBuffer = decoded;
    });
  }

  initPlanetSfx() {
    const a = new Audio(this.planetSfxSrc);
    a.preload = 'auto';
    a.volume = this.planetSfxBaseVolume;
    this.planetSfxFallback = a;

    this.decodeBuffer(this.planetSfxSrc, (decoded) => {
      this.planetSfxBuffer = decoded;
    });
  }

  playClickSfx() {
    if (!this.sfxSrc) return;

    const now = performance.now();
    if (now - this.lastSfxTime < 45) return;
    this.lastSfxTime = now;

    const userVol = store.state.audio.volume ?? 0.45;
    if (userVol <= 0.01) return;
    const gainValue = Math.min(1, this.sfxBaseVolume * (0.6 + userVol * 0.6));

    if (this.sfxCtx && this.sfxBuffer) {
      if (this.sfxCtx.state === 'suspended') {
        this.sfxCtx.resume().catch(() => {});
      }
      const source = this.sfxCtx.createBufferSource();
      const gain = this.sfxCtx.createGain();
      source.buffer = this.sfxBuffer;
      gain.gain.value = gainValue;
      source.connect(gain);
      gain.connect(this.sfxCtx.destination);
      source.start(0);
      return;
    }

    const fallback = this.sfxFallbackPool[this.sfxFallbackIdx];
    if (!fallback) return;
    this.sfxFallbackIdx = (this.sfxFallbackIdx + 1) % this.sfxFallbackPool.length;
    try {
      fallback.currentTime = 0;
      fallback.volume = gainValue;
      fallback.play().catch(() => {});
    } catch {}
  }

  stopPlanetSfx() {
    if (this.activePlanetSource) {
      try {
        this.activePlanetSource.onended = null;
        this.activePlanetSource.stop(0);
        this.activePlanetSource.disconnect();
      } catch {}
      this.activePlanetSource = null;
    }
    if (this.activePlanetGain) {
      try {
        this.activePlanetGain.disconnect();
      } catch {}
      this.activePlanetGain = null;
    }
    if (this.planetSfxFallback) {
      try {
        this.planetSfxFallback.pause();
        this.planetSfxFallback.currentTime = 0;
      } catch {}
    }
  }

  playPlanetSfx() {
    if (!this.planetSfxSrc) return;

    // Auto self-cut: completely stop any previous planet ping before starting the new one
    this.stopPlanetSfx();

    const userVol = store.state.audio.volume ?? 0.45;
    if (userVol <= 0.01) return;
    const gainValue = Math.min(1, this.planetSfxBaseVolume * (0.6 + userVol * 0.6));

    if (this.sfxCtx && this.planetSfxBuffer) {
      if (this.sfxCtx.state === 'suspended') {
        this.sfxCtx.resume().catch(() => {});
      }
      const source = this.sfxCtx.createBufferSource();
      const gain = this.sfxCtx.createGain();
      source.buffer = this.planetSfxBuffer;
      gain.gain.value = gainValue;
      source.connect(gain);
      gain.connect(this.sfxCtx.destination);
      source.onended = () => {
        if (this.activePlanetSource === source) {
          this.activePlanetSource = null;
          this.activePlanetGain = null;
        }
      };
      this.activePlanetSource = source;
      this.activePlanetGain = gain;
      source.start(0);
      return;
    }

    if (this.planetSfxFallback) {
      try {
        this.planetSfxFallback.currentTime = 0;
        this.planetSfxFallback.volume = gainValue;
        this.planetSfxFallback.play().catch(() => {});
      } catch {}
    }
  }

  subscribe(fn) {
    this.listeners.add(fn);
    fn(this.getSnapshot());
    return () => this.listeners.delete(fn);
  }

  notify() {
    const snap = this.getSnapshot();
    for (const fn of this.listeners) fn(snap);
  }

  getSnapshot() {
    return {
      hasTrack: Boolean(this.src) && this.status !== 'error',
      status: this.status,
      isPlaying: this.status === 'playing',
      volume: store.state.audio.volume ?? 0.45,
      title: SITE_CONFIG.musicTitle || 'Nhạc nền',
    };
  }

  async startOnUserGesture() {
    if (!this.audio || this.status !== 'ready') return false;
    return this.togglePlay();
  }

  async togglePlay() {
    if (!this.audio || this.status === 'unconfigured' || this.status === 'error') {
      this.notify();
      return false;
    }

    if (this.status === 'playing') {
      this.audio.pause();
      this.status = 'paused';
      store.setAudioState({ playingDesired: false });
      this.notify();
      return false;
    }

    try {
      this.audio.volume = store.state.audio.volume ?? 0.45;
      await this.audio.play();
      this.status = 'playing';
      store.setAudioState({ playingDesired: true });
      this.notify();
      return true;
    } catch {
      this.status = 'paused';
      this.notify();
      return false;
    }
  }

  setVolume(value) {
    const clamped = Math.max(0, Math.min(1, Number(value)));
    if (this.audio) {
      this.audio.volume = clamped;
    }
    store.setAudioState({ volume: clamped });
    this.notify();
  }
}
