/**
 * BLUE HORIZON — Optimized Atmospheric Sky Canvas Engine
 * - Pre-rendered offscreen glow sprites (zero per-frame radial gradient allocations)
 * - Fixed-size object pool for burst particles (zero GC churn)
 * - Pauses automatically when tab is hidden
 * - Coalesced pointer tracking & adaptive device tier budgets
 */

import { perfManager } from './perf.js';

function createGlowSprite(size, innerColor, midColor, outerColor) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const gctx = c.getContext('2d');
  const half = size / 2;
  const grad = gctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.42, midColor);
  grad.addColorStop(1, outerColor);
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, size, size);
  return c;
}

export class SkyEngine {
  constructor(canvas, { onShootingStarCatch } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: true });
    this.onShootingStarCatch = onShootingStarCatch || (() => {});

    this.profile = perfManager.getSkyProfile();
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.profile.maxDpr);

    this.scene = 'opening';
    this.reducedMotion = this.profile.reducedMotion;

    this.pointer = {
      rawX: this.width * 0.5,
      rawY: this.height * 0.5,
      x: this.width * 0.5,
      y: this.height * 0.5,
      active: false,
      dirty: false,
    };
    this.parallax = { x: 0, y: 0, targetX: 0, targetY: 0 };

    this.stars = [];
    this.dust = [];
    this.shootingStars = [];
    this.burstPool = [];
    this.activeBurstCount = 0;

    // Pre-rendered offscreen glow sprites (created once)
    this.dustSprite = createGlowSprite(
      32,
      'rgba(245, 250, 255, 0.95)',
      'rgba(197, 233, 255, 0.42)',
      'rgba(115, 189, 245, 0)'
    );
    this.shootingHeadSprite = createGlowSprite(
      32,
      'rgba(245, 250, 255, 1)',
      'rgba(197, 233, 255, 0.65)',
      'rgba(115, 189, 245, 0)'
    );

    this.nextShootingStarAt = performance.now() + 5500;
    this.rafId = null;
    this.lastTime = performance.now();
    this.lastRenderTime = 0;
    this.lastCursor = '';
    this.resizeTimer = null;

    this.handleResize = this.handleResize.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.tick = this.tick.bind(this);

    this.initBurstPool(this.profile.burstPoolSize);
    this.init();
  }

  init() {
    this.resize();
    this.populateSky();
    window.addEventListener('resize', this.handleResize, { passive: true });
    window.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', this.handlePointerDown, { passive: true });

    this.unsubscribePerf = perfManager.subscribe((profile) => {
      const prevTier = this.profile.tier;
      this.profile = profile;
      this.reducedMotion = profile.reducedMotion;

      if (prevTier !== profile.tier) {
        this.resize();
        this.populateSky();
        this.initBurstPool(profile.burstPoolSize);
      }

      if (profile.isHidden) {
        this.pauseLoop();
      } else {
        this.resumeLoop();
      }
    });

    if (!this.profile.isHidden) {
      this.resumeLoop();
    }
  }

  initBurstPool(size) {
    this.burstPool = Array.from({ length: size }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: 2,
      life: 0,
      maxLife: 1,
      color: '#F5FAFF',
    }));
    this.activeBurstCount = 0;
  }

  setScene(sceneId) {
    this.scene = sceneId;
  }

  setReducedMotion(enabled) {
    this.reducedMotion = Boolean(enabled);
  }

  pauseLoop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  resumeLoop() {
    if (this.rafId === null && !this.profile.isHidden) {
      this.lastTime = performance.now();
      this.rafId = requestAnimationFrame(this.tick);
    }
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.profile.maxDpr);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  handleResize() {
    clearTimeout(this.resizeTimer);
    this.resizeTimer = window.setTimeout(() => {
      this.resize();
      this.populateSky();
    }, 140);
  }

  populateSky() {
    const area = this.width * this.height;
    const p = this.profile;
    const starCount = Math.min(p.maxStars, Math.max(p.minStars, Math.floor(area / 15000)));
    const dustCount = Math.min(p.maxDust, Math.max(p.minDust, Math.floor(area / 45000)));

    this.stars = Array.from({ length: starCount }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      radius: 0.75 + Math.random() * 1.55,
      depth: 0.25 + Math.random() * 0.85,
      alpha: 0.28 + Math.random() * 0.62,
      phase: Math.random() * Math.PI * 2,
      twinkleSpeed: 0.6 + Math.random() * 1.5,
      tint: Math.random() > 0.72 ? '#C5E9FF' : '#F5FAFF',
    }));

    this.dust = Array.from({ length: dustCount }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      vx: (Math.random() - 0.5) * 13,
      vy: -6 - Math.random() * 13,
      radius: 1.1 + Math.random() * 2.1,
      alpha: 0.18 + Math.random() * 0.34,
      depth: 0.4 + Math.random() * 0.85,
      glow: 0,
    }));
  }

  handlePointerMove(e) {
    // Coalesce raw pointer coordinates; parallax updates once per animation frame
    if (this.profile.enableParallax || this.profile.enablePointerGlow) {
      this.pointer.rawX = e.clientX;
      this.pointer.rawY = e.clientY;
      this.pointer.active = true;
      this.pointer.dirty = true;
    }

    // Only inspect DOM / cursor when an active shooting star is actually on screen
    if (this.shootingStars.length > 0) {
      const hovered = this.findShootingStarAt(e.clientX, e.clientY);
      const onInteractive =
        hovered && e.target?.closest?.('button, a, input, .hud-popover, .wish-modal-card');
      const nextCursor = hovered && !onInteractive ? 'pointer' : '';
      if (nextCursor !== this.lastCursor) {
        this.lastCursor = nextCursor;
        document.body.style.cursor = nextCursor;
      }
    } else if (this.lastCursor !== '') {
      this.lastCursor = '';
      document.body.style.cursor = '';
    }
  }

  handlePointerDown(e) {
    if (this.shootingStars.length === 0) return;
    if (e.target?.closest?.('button, a, input, .hud-popover, .wish-modal-card')) {
      return;
    }

    const hit = this.findShootingStarAt(e.clientX, e.clientY);
    if (!hit) return;

    this.spawnBurst(hit.x, hit.y, 24, ['#F5FAFF', '#C5E9FF', '#73BDF5']);
    const idx = this.shootingStars.indexOf(hit);
    if (idx !== -1) this.shootingStars.splice(idx, 1);

    if (this.lastCursor !== '') {
      this.lastCursor = '';
      document.body.style.cursor = '';
    }
    this.onShootingStarCatch(hit.x, hit.y);
  }

  findShootingStarAt(px, py) {
    const hitRadiusSq = 1764; // 42 * 42
    for (let i = 0; i < this.shootingStars.length; i++) {
      const s = this.shootingStars[i];
      const dx = px - s.x;
      const dy = py - s.y;
      if (dx * dx + dy * dy <= hitRadiusSq) {
        return s;
      }
    }
    return null;
  }

  spawnShootingStar(force = false) {
    const eligible =
      this.scene === 'sky-map' ||
      this.scene === 'wish-stars' ||
      this.scene === 'lucky-planet' ||
      this.scene === 'the-horizon' ||
      this.scene === 'secret-star';
    if (!force && !eligible) return;
    if (this.shootingStars.length >= 2) return;

    const fromLeft = Math.random() > 0.35;
    const startX = fromLeft
      ? this.width * (0.08 + Math.random() * 0.45)
      : this.width * (0.45 + Math.random() * 0.45);
    const startY = this.height * (0.06 + Math.random() * 0.32);
    const angle = fromLeft
      ? 0.34 + Math.random() * 0.25
      : Math.PI - 0.34 - Math.random() * 0.25;
    const speed = 280 + Math.random() * 140;

    this.shootingStars.push({
      x: startX,
      y: startY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      length: 78 + Math.random() * 44,
      life: 0,
      maxLife: 2.2 + Math.random() * 0.9,
    });
  }

  spawnBurst(x, y, count = 20, palette = ['#F5FAFF', '#C5E9FF', '#73BDF5']) {
    if (this.reducedMotion) {
      count = Math.min(6, count);
    } else if (this.profile.tier === 'low') {
      count = Math.min(10, count);
    } else if (this.profile.tier === 'medium') {
      count = Math.min(16, count);
    }

    let spawned = 0;
    for (let i = 0; i < this.burstPool.length && spawned < count; i++) {
      const p = this.burstPool[i];
      if (p.active) continue;

      const angle = (Math.PI * 2 * spawned) / count + (Math.random() - 0.5) * 0.4;
      const speed = 42 + Math.random() * 140;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.radius = 1.4 + Math.random() * 2.4;
      p.life = 0;
      p.maxLife = 0.62 + Math.random() * 0.5;
      p.color = palette[spawned % palette.length];
      spawned++;
      this.activeBurstCount++;
    }
  }

  tick(now) {
    if (this.profile.isHidden) {
      this.rafId = null;
      return;
    }

    // Frame pacing on low-power tier
    if (this.profile.frameIntervalMs > 0 && now - this.lastRenderTime < this.profile.frameIntervalMs) {
      this.rafId = requestAnimationFrame(this.tick);
      return;
    }
    this.lastRenderTime = now;

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    if (this.pointer.dirty) {
      this.pointer.x = this.pointer.rawX;
      this.pointer.y = this.pointer.rawY;
      this.pointer.dirty = false;
      if (this.profile.enableParallax && !this.reducedMotion) {
        const nx = (this.pointer.x / Math.max(1, this.width) - 0.5) * 2;
        const ny = (this.pointer.y / Math.max(1, this.height) - 0.5) * 2;
        this.parallax.targetX = nx * 16;
        this.parallax.targetY = ny * 11;
      }
    }

    if (this.profile.enableParallax && !this.reducedMotion) {
      this.parallax.x += (this.parallax.targetX - this.parallax.x) * 0.06;
      this.parallax.y += (this.parallax.targetY - this.parallax.y) * 0.06;
    } else {
      this.parallax.x = 0;
      this.parallax.y = 0;
    }

    if (!this.reducedMotion && now >= this.nextShootingStarAt) {
      this.spawnShootingStar(false);
      this.nextShootingStarAt = now + 9500 + Math.random() * 7500;
    }

    this.render(dt, now * 0.001);
    this.rafId = requestAnimationFrame(this.tick);
  }

  render(dt, timeSec) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    const starVisibility =
      this.scene === 'the-sun' || this.scene === 'cloud-nine'
        ? 0.25
        : this.scene === 'opening'
          ? 0.45
          : 1;

    const pointerGlowActive = this.pointer.active && this.profile.enablePointerGlow && !this.reducedMotion;
    const pxPointer = this.pointer.x;
    const pyPointer = this.pointer.y;

    // 1. Twinkling Stars (lightweight circles; no per-star gradient)
    for (let i = 0; i < this.stars.length; i++) {
      const star = this.stars[i];
      const sx = (star.x + this.parallax.x * star.depth + this.width) % this.width;
      const sy = (star.y + this.parallax.y * star.depth + this.height) % this.height;
      const twinkle = this.reducedMotion
        ? 0.8
        : 0.55 + 0.45 * Math.sin(timeSec * star.twinkleSpeed + star.phase);

      let pointerBoost = 0;
      if (pointerGlowActive) {
        const dx = sx - pxPointer;
        const dy = sy - pyPointer;
        const distSq = dx * dx + dy * dy;
        if (distSq < 14400) {
          pointerBoost = (1 - Math.sqrt(distSq) / 120) * 0.45;
        }
      }

      const alpha = Math.min(1, (star.alpha * twinkle + pointerBoost) * starVisibility);
      if (alpha <= 0.02) continue;

      ctx.globalAlpha = alpha;
      ctx.fillStyle = star.tint;
      ctx.beginPath();
      ctx.arc(sx, sy, star.radius * (1 + pointerBoost * 0.55), 0, 6.283185);
      ctx.fill();
    }

    // 2. Floating Luminous Particles (drawn from cached offscreen glow sprite!)
    const sprite = this.dustSprite;
    for (let i = 0; i < this.dust.length; i++) {
      const p = this.dust[i];
      if (!this.reducedMotion) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.y < -20) {
          p.y = this.height + 20;
          p.x = Math.random() * this.width;
        }
        if (p.x < -20) p.x = this.width + 20;
        if (p.x > this.width + 20) p.x = -20;
      }

      const px = p.x + this.parallax.x * p.depth * 1.25;
      const py = p.y + this.parallax.y * p.depth * 1.25;

      if (pointerGlowActive) {
        const dx = px - pxPointer;
        const dy = py - pyPointer;
        const distSq = dx * dx + dy * dy;
        if (distSq > 1 && distSq < 16900) {
          const dist = Math.sqrt(distSq);
          const force = (1 - dist / 130) * 28 * dt;
          p.x += (dx / dist) * force;
          p.y += (dy / dist) * force;
          p.glow = Math.min(1, p.glow + dt * 4);
        } else if (p.glow > 0) {
          p.glow = Math.max(0, p.glow - dt * 2);
        }
      }

      const radius = p.radius * (3.4 + p.glow * 1.4);
      const size = radius * 2;
      ctx.globalAlpha = Math.min(0.88, p.alpha + p.glow * 0.35);
      ctx.drawImage(sprite, px - radius, py - radius, size, size);
    }

    // 3. Clickable Shooting Stars
    for (let i = this.shootingStars.length - 1; i >= 0; i--) {
      const s = this.shootingStars[i];
      s.life += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;

      if (s.life >= s.maxLife || s.x < -120 || s.x > this.width + 120 || s.y > this.height + 120) {
        this.shootingStars.splice(i, 1);
        continue;
      }

      const fadeIn = Math.min(1, s.life / 0.25);
      const fadeOut = Math.min(1, (s.maxLife - s.life) / 0.45);
      const alpha = fadeIn * fadeOut;

      const speed = Math.hypot(s.vx, s.vy);
      const ux = s.vx / speed;
      const uy = s.vy / speed;
      const tailX = s.x - ux * s.length;
      const tailY = s.y - uy * s.length;

      ctx.globalAlpha = alpha;
      const trail = ctx.createLinearGradient(tailX, tailY, s.x, s.y);
      trail.addColorStop(0, 'rgba(115, 189, 245, 0)');
      trail.addColorStop(0.65, 'rgba(197, 233, 255, 0.55)');
      trail.addColorStop(1, 'rgba(245, 250, 255, 0.98)');

      ctx.strokeStyle = trail;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();

      // Cached head glow sprite
      ctx.drawImage(this.shootingHeadSprite, s.x - 13, s.y - 13, 26, 26);
    }

    // 4. Pooled Burst Particles
    if (this.activeBurstCount > 0) {
      for (let i = 0; i < this.burstPool.length; i++) {
        const b = this.burstPool[i];
        if (!b.active) continue;

        b.life += dt;
        if (b.life >= b.maxLife) {
          b.active = false;
          this.activeBurstCount--;
          continue;
        }

        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vx *= 0.96;
        b.vy *= 0.96;

        const progress = b.life / b.maxLife;
        ctx.globalAlpha = Math.max(0, 1 - progress);
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius * (1 - progress * 0.4), 0, 6.283185);
        ctx.fill();
      }
    }

    ctx.globalAlpha = 1;
  }

  destroy() {
    this.pauseLoop();
    this.unsubscribePerf?.();
    clearTimeout(this.resizeTimer);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerdown', this.handlePointerDown);
  }
}
