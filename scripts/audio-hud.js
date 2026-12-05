/**
 * DUEALIGN × LUSION V3 — Tactile Web Audio Synthesizer & Studio Telemetry HUD
 * Zero external .mp3 assets. Muted by default; initializes AudioContext on toggle.
 */

export class StudioAudio {
  constructor(toggleBtn) {
    this.toggleBtn = toggleBtn;
    this.enabled = false;
    this.ctx = null;
    this.lastHoverAt = 0;

    if (this.toggleBtn) {
      this.toggleBtn.addEventListener('click', () => this.toggle());
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.toggleBtn) {
      this.toggleBtn.classList.toggle('is-on', this.enabled);
      this.toggleBtn.setAttribute('aria-pressed', String(this.enabled));
    }

    if (this.enabled) {
      this.ensureContext();
      this.playClick(980, 0.04, 0.035);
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
    if (!this.enabled || !this.ctx) return;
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
      { id: 'reviews', label: '09 / REVIEWS', dark: false },
      { id: 'team', label: '10 / THE TEAM', dark: false },
      { id: 'join-team', label: '11 / CAREERS', dark: true },
      { id: 'contact', label: '12 / CONTACT', dark: true },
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
