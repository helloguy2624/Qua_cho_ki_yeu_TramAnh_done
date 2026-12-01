/**
 * BLUE HORIZON — Smooth Camera Scene Router (with Lazy Scene Mounting)
 */

export class SceneRouter {
  constructor({ skyEngine, onSceneChange }) {
    this.skyEngine = skyEngine;
    this.onSceneChange = onSceneChange || (() => {});
    this.scenes = new Map();
    this.currentScene = null;
    this.isTransitioning = false;
    this.veilEl = document.getElementById('camera-veil');
    this.skyBackdropEl = document.getElementById('sky-backdrop');
  }

  registerLazy(id, { element, mount }) {
    this.scenes.set(id, {
      element,
      mount,
      instance: null,
    });
  }

  ensureMounted(entry) {
    if (!entry.instance && entry.mount) {
      entry.instance = entry.mount(entry.element);
    }
    return entry.instance;
  }

  goTo(targetId, { forwardZoom = false, immediate = false } = {}) {
    if (!this.scenes.has(targetId)) return;
    if (this.currentScene === targetId) return;
    if (this.isTransitioning && !immediate) return;

    const prevId = this.currentScene;
    const prev = prevId ? this.scenes.get(prevId) : null;
    const next = this.scenes.get(targetId);
    const nextInstance = this.ensureMounted(next);

    if (immediate) {
      if (prev) {
        prev.element.classList.remove('is-active', 'is-exiting-forward');
        prev.element.setAttribute('aria-hidden', 'true');
        prev.instance?.onLeave?.();
      }
      this.currentScene = targetId;
      document.body.setAttribute('data-scene', targetId);
      this.skyEngine?.setScene(targetId);
      next.element.classList.add('is-active');
      next.element.setAttribute('aria-hidden', 'false');
      next.element.scrollTop = 0;
      nextInstance?.onEnter?.();
      this.onSceneChange(targetId, prevId);
      return;
    }

    this.isTransitioning = true;

    if (forwardZoom && prev) {
      prev.element.classList.add('is-exiting-forward');
    }

    if (this.veilEl) {
      this.veilEl.classList.add('is-active');
    }
    if (this.skyBackdropEl && forwardZoom) {
      this.skyBackdropEl.style.transform = 'scale(1.05)';
    }

    window.setTimeout(() => {
      if (prev) {
        prev.element.classList.remove('is-active', 'is-exiting-forward');
        prev.element.setAttribute('aria-hidden', 'true');
        prev.instance?.onLeave?.();
      }

      this.currentScene = targetId;
      document.body.setAttribute('data-scene', targetId);
      this.skyEngine?.setScene(targetId);

      next.element.classList.add('is-active');
      next.element.setAttribute('aria-hidden', 'false');
      next.element.scrollTop = 0;
      nextInstance?.onEnter?.();

      if (this.skyBackdropEl) {
        this.skyBackdropEl.style.transform = 'scale(1)';
      }

      window.setTimeout(() => {
        this.veilEl?.classList.remove('is-active');
        this.isTransitioning = false;
        this.onSceneChange(targetId, prevId);
      }, 220);
    }, 300);
  }
}
