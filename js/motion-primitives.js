/**
 * DUEALIGN × ATLAS STUDIO — Reusable Motion & Interaction Primitives
 * Zero-dependency, 60fps GPU-accelerated primitives with prefers-reduced-motion support.
 */
(function (global) {
  'use strict';

  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /**
   * 1. RollingLink
   * Hydrates `[data-rolling]` elements with a dual-layer vertical text swap
   * (`translateY(0%)` -> `translateY(-100%)`, 0.35s cubic-bezier(0.22, 1, 0.36, 1)).
   */
  class RollingLink {
    static init(root = document) {
      root.querySelectorAll('[data-rolling]').forEach((el) => {
        if (el.dataset.rollingHydrated === 'true') return;
        const labelEl = el.querySelector('[data-rolling-text]') || el;
        const rawText = labelEl.textContent.trim();
        if (!rawText) return;

        el.classList.add('rolling-link');
        labelEl.textContent = '';

        const viewport = document.createElement('span');
        viewport.className = 'rolling-link__viewport';

        const track = document.createElement('span');
        track.className = 'rolling-link__track';

        const primary = document.createElement('span');
        primary.textContent = rawText;

        const clone = document.createElement('span');
        clone.className = 'rolling-link__clone';
        clone.setAttribute('aria-hidden', 'true');
        clone.textContent = rawText;

        track.appendChild(primary);
        track.appendChild(clone);
        viewport.appendChild(track);
        labelEl.appendChild(viewport);
        el.dataset.rollingHydrated = 'true';
      });
    }
  }

  /**
   * 2. ScrollRevealText
   * Splits manifesto text inside `[data-scroll-scrub]` into word spans and
   * interpolates opacity from `0.18` to `1.0` directly from scroll progress.
   */
  class ScrollRevealText {
    constructor(container) {
      this.container = container;
      this.words = [];
      this.rafId = null;
      this.init();
    }

    init() {
      const blocks = this.container.querySelectorAll('[data-scrub-paragraph]');
      const targets = blocks.length ? Array.from(blocks) : [this.container];

      targets.forEach((block) => {
        const text = block.textContent.trim().replace(/\s+/g, ' ');
        block.textContent = '';
        const tokens = text.split(' ');
        tokens.forEach((word, index) => {
          const span = document.createElement('span');
          span.className = 'scrub-word';
          span.textContent = word;
          block.appendChild(span);
          this.words.push(span);
          if (index < tokens.length - 1) {
            block.appendChild(document.createTextNode(' '));
          }
        });
      });

      if (prefersReducedMotion()) {
        this.words.forEach((w) => {
          w.style.opacity = '1';
        });
        return;
      }

      const requestUpdate = () => {
        if (this.rafId !== null) return;
        this.rafId = requestAnimationFrame(() => {
          this.rafId = null;
          this.update();
        });
      };

      window.addEventListener('scroll', requestUpdate, { passive: true });
      window.addEventListener('resize', requestUpdate, { passive: true });
      this.update();
    }

    update() {
      if (!this.words.length) return;
      const rect = this.container.getBoundingClientRect();
      const vh = window.innerHeight || 800;

      // Start illuminating as the block enters bottom 85% of viewport, finish around top 28%
      const startY = vh * 0.86;
      const endY = vh * 0.24 - rect.height * 0.35;
      const rawProgress = (startY - rect.top) / Math.max(startY - endY, 1);
      const progress = Math.min(Math.max(rawProgress, 0), 1);

      const total = this.words.length;
      const windowSpan = 0.16;

      this.words.forEach((wordEl, idx) => {
        const threshold = (idx / Math.max(total - 1, 1)) * (1 - windowSpan);
        const local = Math.min(Math.max((progress - threshold) / windowSpan, 0), 1);
        const opacity = 0.18 + local * 0.82;
        wordEl.style.opacity = opacity.toFixed(3);
      });
    }

    static initAll(root = document) {
      return Array.from(root.querySelectorAll('[data-scroll-scrub]')).map(
        (el) => new ScrollRevealText(el)
      );
    }
  }

  /**
   * 3. CountUpMetric
   * Viewport-triggered odometer counters (`0` -> target value, `once: true`).
   */
  class CountUpMetric {
    static initAll(root = document) {
      const elements = Array.from(root.querySelectorAll('[data-count]'));
      if (!elements.length) return;

      const formatValue = (val, decimals, prefix, suffix) => {
        const formatted = decimals > 0 ? val.toFixed(decimals) : Math.round(val).toString();
        return `${prefix}${formatted}${suffix}`;
      };

      if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
        elements.forEach((el) => {
          const target = parseFloat(el.dataset.count || '0');
          const decimals = parseInt(el.dataset.decimals || '0', 10);
          const prefix = el.dataset.prefix || '';
          const suffix = el.dataset.suffix || '';
          el.textContent = formatValue(target, decimals, prefix, suffix);
        });
        return;
      }

      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const el = entry.target;
            const target = parseFloat(el.dataset.count || '0');
            const decimals = parseInt(el.dataset.decimals || '0', 10);
            const prefix = el.dataset.prefix || '';
            const suffix = el.dataset.suffix || '';
            const duration = 1400;
            const start = performance.now();

            const tick = (now) => {
              const t = Math.min((now - start) / duration, 1);
              // Smooth expo out curve matching [0.16, 1, 0.3, 1]
              const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
              const current = target * eased;
              el.textContent = formatValue(current, decimals, prefix, suffix);
              if (t < 1) {
                requestAnimationFrame(tick);
              } else {
                el.textContent = formatValue(target, decimals, prefix, suffix);
              }
            };

            requestAnimationFrame(tick);
            obs.unobserve(el);
          });
        },
        { threshold: 0.35 }
      );

      elements.forEach((el) => obs.observe(el));
    }
  }

  /**
   * 4. IndexedServices
   * Accessible `[ 01 ]` – `[ 0N ]` service switcher with zero-CLS grid cross-fade,
   * Back / Next controls, and Up/Down arrow keyboard navigation.
   */
  class IndexedServices {
    constructor(container) {
      this.container = container;
      this.tabs = Array.from(container.querySelectorAll('[data-service-tab]'));
      this.panels = Array.from(container.querySelectorAll('[data-service-panel]'));
      this.prevBtn = container.querySelector('[data-service-prev]');
      this.nextBtn = container.querySelector('[data-service-next]');
      this.counterEl = container.querySelector('[data-service-counter]');
      this.activeIndex = 0;

      if (this.tabs.length && this.panels.length) {
        this.bind();
        this.activate(0, false);
      }
    }

    bind() {
      this.tabs.forEach((tab, idx) => {
        tab.addEventListener('click', () => this.activate(idx, false));
        tab.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
            e.preventDefault();
            this.activate((idx + 1) % this.tabs.length, true);
          } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
            e.preventDefault();
            this.activate((idx - 1 + this.tabs.length) % this.tabs.length, true);
          }
        });
      });

      if (this.prevBtn) {
        this.prevBtn.addEventListener('click', () => {
          this.activate((this.activeIndex - 1 + this.tabs.length) % this.tabs.length, false);
        });
      }

      if (this.nextBtn) {
        this.nextBtn.addEventListener('click', () => {
          this.activate((this.activeIndex + 1) % this.tabs.length, false);
        });
      }
    }

    activate(index, moveFocus) {
      this.activeIndex = index;

      this.tabs.forEach((tab, i) => {
        const active = i === index;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
        tab.setAttribute('tabindex', active ? '0' : '-1');
        if (active && moveFocus) tab.focus();
      });

      this.panels.forEach((panel, i) => {
        const active = i === index;
        panel.classList.toggle('is-active', active);
        panel.setAttribute('aria-hidden', active ? 'false' : 'true');
      });

      if (this.counterEl) {
        const num = String(index + 1).padStart(2, '0');
        const total = String(this.tabs.length).padStart(2, '0');
        this.counterEl.textContent = `[ ${num} / ${total} ]`;
      }
    }

    static initAll(root = document) {
      return Array.from(root.querySelectorAll('[data-indexed-services]')).map(
        (el) => new IndexedServices(el)
      );
    }
  }

  /**
   * 5. InfiniteMarquee
   * Clones the primary `.marquee-group` once inside `.marquee-track` so the
   * GPU `translate3d(-50%, 0, 0)` loop stays seamless at all viewport sizes.
   */
  class InfiniteMarquee {
    static initAll(root = document) {
      root.querySelectorAll('[data-marquee]').forEach((band) => {
        const track = band.querySelector('.marquee-track');
        const group = band.querySelector('.marquee-group');
        if (!track || !group || track.dataset.marqueeCloned === 'true') return;

        const clone = group.cloneNode(true);
        clone.setAttribute('aria-hidden', 'true');
        track.appendChild(clone);
        track.dataset.marqueeCloned = 'true';
      });
    }
  }

  /**
   * 6. MaskedReveal
   * Subtle upward entrance reveals (`y: 24px -> 0`, `opacity: 0 -> 1`, 60ms stagger).
   */
  class MaskedReveal {
    static initAll(root = document) {
      const nodes = Array.from(root.querySelectorAll('[data-mask-reveal]'));
      if (!nodes.length) return;

      if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
        nodes.forEach((n) => n.classList.add('is-revealed'));
        return;
      }

      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const target = entry.target;
            const parent = target.parentElement;
            const siblings = parent
              ? Array.from(parent.querySelectorAll(':scope > [data-mask-reveal]'))
              : [];
            const idx = Math.max(siblings.indexOf(target), 0);
            target.style.transitionDelay = `${Math.min(idx, 6) * 60}ms`;
            target.classList.add('is-revealed');
            obs.unobserve(target);
          });
        },
        { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
      );

      nodes.forEach((n) => obs.observe(n));

      // Safety check for nodes already visible on initial load
      setTimeout(() => {
        nodes.forEach((n) => {
          const r = n.getBoundingClientRect();
          if (r.top < window.innerHeight && r.bottom > 0) {
            n.classList.add('is-revealed');
            obs.unobserve(n);
          }
        });
      }, 250);
    }
  }

  /**
   * 7. CarouselSlider
   * Tactile horizontal slider with `Back / Next` controls, dot navigation,
   * and live `[ 01 / 0N ]` slide index updates.
   */
  class CarouselSlider {
    constructor(container) {
      this.container = container;
      this.track = container.querySelector('[data-slider-track]');
      this.slides = Array.from(container.querySelectorAll('[data-slider-slide]'));
      this.prevBtn = container.querySelector('[data-slider-prev]');
      this.nextBtn = container.querySelector('[data-slider-next]');
      this.counterEl = container.querySelector('[data-slider-counter]');
      this.dots = Array.from(container.querySelectorAll('[data-slider-dot]'));
      this.index = 0;

      if (this.track && this.slides.length) {
        this.bind();
        this.goTo(0);
      }
    }

    bind() {
      if (this.prevBtn) {
        this.prevBtn.addEventListener('click', () => {
          this.goTo((this.index - 1 + this.slides.length) % this.slides.length);
        });
      }
      if (this.nextBtn) {
        this.nextBtn.addEventListener('click', () => {
          this.goTo((this.index + 1) % this.slides.length);
        });
      }
      this.dots.forEach((dot, i) => {
        dot.addEventListener('click', () => this.goTo(i));
      });
    }

    goTo(idx) {
      this.index = idx;
      this.track.style.transform = `translate3d(-${idx * 100}%, 0, 0)`;

      if (this.counterEl) {
        const cur = String(idx + 1).padStart(2, '0');
        const tot = String(this.slides.length).padStart(2, '0');
        this.counterEl.textContent = `${cur} / ${tot}`;
      }

      this.dots.forEach((dot, i) => {
        const active = i === idx;
        dot.classList.toggle('is-active', active);
        dot.setAttribute('aria-current', active ? 'true' : 'false');
      });
    }

    static initAll(root = document) {
      return Array.from(root.querySelectorAll('[data-carousel]')).map(
        (el) => new CarouselSlider(el)
      );
    }
  }

  global.DueAlignMotion = {
    RollingLink,
    ScrollRevealText,
    CountUpMetric,
    IndexedServices,
    InfiniteMarquee,
    MaskedReveal,
    CarouselSlider,
  };
})(window);
