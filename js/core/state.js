/**
 * BLUE HORIZON — Journey State & localStorage Persistence
 */

import { SITE_CONFIG } from '../data/config.js';
import { DESTINATIONS, WISH_STARS_LIST } from '../data/wishes.js';

const STORAGE_KEY = 'blue_horizon_journey_v1';

const DEFAULT_STATE = {
  hasEnteredSkyMap: false,
  visitedDestinations: [],
  openedWishes: [],
  openedClouds: [],
  luckyRolls: 0,
  shootingStarsCaught: 0,
  constellationDiscovered: false,
  secretStarUnlocked: false,
  secretStarVisited: false,
  audio: {
    playingDesired: false,
    volume: 0.45,
  },
};

function cloneDefault() {
  return JSON.parse(JSON.stringify(DEFAULT_STATE));
}

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneDefault();
    const parsed = JSON.parse(raw);
    return {
      ...cloneDefault(),
      ...parsed,
      visitedDestinations: Array.isArray(parsed.visitedDestinations) ? parsed.visitedDestinations : [],
      openedWishes: Array.isArray(parsed.openedWishes) ? parsed.openedWishes : [],
      openedClouds: Array.isArray(parsed.openedClouds) ? parsed.openedClouds : [],
      audio: {
        ...DEFAULT_STATE.audio,
        ...(parsed.audio || {}),
      },
    };
  } catch {
    return cloneDefault();
  }
}

class JourneyStore {
  constructor() {
    this.state = loadPersistedState();
    this.listeners = new Set();
    this.recomputeUnlocks(false);
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(eventType = 'change', detail = {}) {
    for (const fn of this.listeners) {
      fn(this.state, eventType, detail);
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }

  markEnteredSkyMap() {
    if (!this.state.hasEnteredSkyMap) {
      this.state.hasEnteredSkyMap = true;
      this.save();
      this.emit('entered-sky-map');
    }
  }

  markDestinationVisited(destinationId) {
    const validIds = new Set(DESTINATIONS.map((d) => d.id));
    if (!validIds.has(destinationId)) return;

    let changed = false;
    if (!this.state.visitedDestinations.includes(destinationId)) {
      this.state.visitedDestinations.push(destinationId);
      changed = true;
    }

    const newlyUnlockedSecret = this.recomputeUnlocks(true);
    if (changed || newlyUnlockedSecret) {
      this.save();
      this.emit('destination-visited', { destinationId, newlyUnlockedSecret });
    }
  }

  markWishOpened(wishId) {
    let changed = false;
    if (!this.state.openedWishes.includes(wishId)) {
      this.state.openedWishes.push(wishId);
      changed = true;
    }

    const prevConstellation = this.state.constellationDiscovered;
    const newlyUnlockedSecret = this.recomputeUnlocks(true);
    const newlyDiscoveredConstellation = !prevConstellation && this.state.constellationDiscovered;

    if (changed || newlyDiscoveredConstellation || newlyUnlockedSecret) {
      this.save();
      this.emit('wish-opened', {
        wishId,
        newlyDiscoveredConstellation,
        newlyUnlockedSecret,
      });
    }
  }

  markCloudOpened(cloudId) {
    if (!this.state.openedClouds.includes(cloudId)) {
      this.state.openedClouds.push(cloudId);
      this.save();
      this.emit('cloud-opened', { cloudId });
    }
  }

  recordLuckyRoll() {
    this.state.luckyRolls += 1;
    this.save();
    this.emit('lucky-roll');
  }

  recordShootingStar() {
    this.state.shootingStarsCaught += 1;
    this.save();
    this.emit('shooting-star');
  }

  markSecretVisited() {
    if (!this.state.secretStarVisited) {
      this.state.secretStarVisited = true;
      this.save();
      this.emit('secret-visited');
    }
  }

  setAudioState(partial) {
    this.state.audio = {
      ...this.state.audio,
      ...partial,
    };
    this.save();
    this.emit('audio-updated');
  }

  recomputeUnlocks(notify) {
    const wishCount = this.state.openedWishes.length;
    const destCount = this.state.visitedDestinations.length;

    if (wishCount >= SITE_CONFIG.requiredWishesForConstellation) {
      this.state.constellationDiscovered = true;
    }

    const wasSecretUnlocked = this.state.secretStarUnlocked;
    if (
      destCount >= SITE_CONFIG.requiredDestinationsForSecret &&
      wishCount >= SITE_CONFIG.requiredWishesForSecret
    ) {
      this.state.secretStarUnlocked = true;
    }

    return notify && !wasSecretUnlocked && this.state.secretStarUnlocked;
  }

  getProgressSummary() {
    const destinationsVisited = this.state.visitedDestinations.length;
    const totalDestinations = DESTINATIONS.length;
    const wishesOpened = this.state.openedWishes.length;
    const totalWishes = WISH_STARS_LIST.length;

    // Weighted completion: 5 destinations (45%) + 18 wishes (45%) + Secret Star visited (10%)
    const destRatio = destinationsVisited / totalDestinations;
    const wishRatio = wishesOpened / totalWishes;
    const secretRatio = this.state.secretStarVisited ? 1 : 0;
    const percentage = Math.min(
      100,
      Math.round(destRatio * 45 + wishRatio * 45 + secretRatio * 10)
    );

    return {
      destinationsVisited,
      totalDestinations,
      wishesOpened,
      totalWishes,
      percentage,
      constellationDiscovered: this.state.constellationDiscovered,
      secretStarUnlocked: this.state.secretStarUnlocked,
      secretStarVisited: this.state.secretStarVisited,
      shootingStarsCaught: this.state.shootingStarsCaught,
    };
  }

  resetJourney() {
    const preservedAudio = { ...this.state.audio };
    this.state = cloneDefault();
    this.state.audio = preservedAudio;
    this.save();
    this.emit('journey-reset');
  }
}

export const store = new JourneyStore();
