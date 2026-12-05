/**
 * DUEALIGN × LUSION V3 — Ambient Background Audio, Tactile Web Audio & Telemetry HUD
 * Loop source (`#bg-music` -> assets/ambient.mp3) stays muted until user click.
 * Smoothly fades volume 0 -> 0.35 on play, fades to 0 on mute, and pauses/resumes on tab switches.
 */

export class StudioAudio {
  constructor(toggleBtn, bgMusicEl = document.getElementById('bg-music')) {
    this.toggleBtn = toggleBtn;
    this.bgMusic = bgMusicEl;
    this.enabled = false;
    this.pausedByVisibility = false;
    this.targetVolume = 0.35;
    this.fadeRaf = null;
    this.fadeToken = 0;
    this.ctx = null;
    this.lastHoverAt = 0;

    if (this.bgMusic) {
      this.bgMusic.loop = true;
      this.bgMusic.volume = 0;
      this.bgMusic.muted = true;
    }

    if (this.toggleBtn) {
      this.toggleBtn.addEventListener('click', () => this.toggle());
    }

    document.addEventListener('visibilitychange', () => this.handleVisibilityChange());
  }

  cancelFade() {
    this.fadeToken += 1;
    if (this.fadeRaf !== null) {
      cancelAnimationFrame(this.fadeRaf);
      this.fadeRaf = null;
    }
  }

  fadeVolume(target, durationMs, onComplete) {
    if (!this.bgMusic) {
      if (onComplete) onComplete();
      return;
    }

    this.cancelFade();
    const token = this.fadeToken;
    const startVol = Number.isFinite(this.bgMusic.volume) ? this.bgMusic.volume : 0;
    const clampedTarget = Math.min(Math.max(target, 0), 1);

    if (durationMs <= 0 || Math.abs(clampedTarget - startVol) < 0.001) {
      this.bgMusic.volume = clampedTarget;
      if (onComplete) onComplete();
      return;
    }

    const startTime = performance.now();
    const step = (now) => {
      if (token !== this.fadeToken) return;
      const t = Math.min((now - startTime) / durationMs, 1);
      // Cubic ease-out for gentle perceptual volume transitions
      const eased = 1 - Math.pow(1 - t, 3);
      this.bgMusic.volume = Math.min(Math.max(startVol + (clampedTarget - startVol) * eased, 0), 1);

      if (t < 1) {
        this.fadeRaf = requestAnimationFrame(step);
      } else {
        this.fadeRaf = null;
        if (onComplete) onComplete();
      }
    };

    this.fadeRaf = requestAnimationFrame(step);
  }

  startAmbient() {
    if (!this.bgMusic) return;
    this.pausedByVisibility = false;
    this.bgMusic.muted = false;
    if (this.bgMusic.paused) {
      this.bgMusic.volume = 0;
    }

    const playPromise = this.bgMusic.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          if (this.enabled && !document.hidden) {
            this.fadeVolume(this.targetVolume, 950);
          }
        })
        .catch(() => {
          // Respect autoplay block if triggered outside user gesture
        });
    } else {
      this.fadeVolume(this.targetVolume, 950);
    }
  }

  stopAmbient() {
    this.pausedByVisibility = false;
    if (!this.bgMusic) return;

    this.fadeVolume(0, 480, () => {
      if (!this.enabled && this.bgMusic) {
        this.bgMusic.pause();
        this.bgMusic.muted = true;
      }
    });
  }

  handleVisibilityChange() {
    if (!this.enabled) return;

    if (document.hidden) {
      this.pausedByVisibility = true;
      this.cancelFade();
      if (this.bgMusic && !this.bgMusic.paused) {
        this.bgMusic.volume = 0;
        this.bgMusic.pause();
      }
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    } else if (this.pausedByVisibility) {
      this.pausedByVisibility = false;
      this.ensureContext();
      if (this.bgMusic) {
        this.bgMusic.muted = false;
        this.bgMusic.volume = 0;
        const p = this.bgMusic.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (this.enabled && !document.hidden) {
              this.fadeVolume(this.targetVolume, 850);
            }
          }).catch(() => {});
        } else {
          this.fadeVolume(this.targetVolume, 850);
        }
      }
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.toggleBtn) {
      this.toggleBtn.classList.toggle('is-on', this.enabled);
      this.toggleBtn.setAttribute('aria-pressed', String(this.enabled));
      this.toggleBtn.setAttribute('aria-label', this.enabled ? 'Mute ambient sound' : 'Play ambient sound');
    }

    if (this.enabled) {
      this.ensureContext();
      this.playClick(980, 0.04, 0.035);
      this.startAmbient();
    } else {
      this.stopAmbient();
    }
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  playClick(freq = 1120, gainPeak = 0.025, duration = 0.022) {
    if (!this.enabled || !this.ctx || document.hidden) return;
    const now = this.ctx.currentTime;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.55, now + duration);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.005);
    } catch {
      // Ignore audio errors on locked contexts
    }
  }

  playHover() {
    const t = performance.now();
    if (t - this.lastHoverAt < 65) return;
    this.lastHoverAt = t;
    this.playClick(1360, 0.014, 0.015);
  }

  playSelect() {
    this.playClick(820, 0.03, 0.028);
  }
}

export class TelemetryHUD {
  constructor(hudEl, chapterEl, fillEl) {
    this.hudEl = hudEl;
    this.chapterEl = chapterEl;
    this.fillEl = fillEl;
    this.chapters = [
      { id: 'home', label: '01 / HERO', dark: false },
      { id: 'estimatorCard', label: '02 / ESTIMATOR', dark: false },
      { id: 'stats', label: '03 / STATS', dark: true },
      { id: 'about', label: '04 / WHO WE ARE', dark: true },
      { id: 'services', label: '05 / SERVICES', dark: true },
      { id: 'how-we-work', label: '06 / PROCESS', dark: false },
      { id: 'plans', label: '07 / PRICING', dark: false },
      { id: 'our-work', label: '08 / OUR WORK', dark: true },
      { id: 'reviews', label: '09 / REVIEWS', dark: true },
      { id: 'join-team', label: '10 / CAREERS', dark: true },
      { id: 'contact', label: '11 / CONTACT', dark: true },
    ];
  }

  updateFromScroll() {
    const total = document.documentElement.scrollHeight - window.innerHeight;
    if (this.fillEl && total > 0) {
      const pct = Math.min(Math.max((window.scrollY / total) * 100, 4), 100);
      this.fillEl.style.width = `${pct.toFixed(1)}%`;
    }

    const triggerLine = window.innerHeight * 0.42;
    let active = this.chapters[0];

    for (const ch of this.chapters) {
      const el = document.getElementById(ch.id);
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (rect.top <= triggerLine) {
        active = ch;
      }
    }

    if (this.chapterEl && this.chapterEl.textContent !== active.label) {
      this.chapterEl.textContent = active.label;
    }
    if (this.hudEl) {
      this.hudEl.classList.toggle('on-dark', active.dark);
    }
  }
}
