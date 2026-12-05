/**
 * DUEALIGN × LUSION V3 + HOLOGRAPHIC 3D PHASE — Interactions & Orchestration
 */
import { WebGLDirector } from './webgl-director.js';
import { HolographicPhase3D } from './holographic-3d.js';
import { StudioAudio, TelemetryHUD } from './audio-hud.js';

(function () {
  'use strict';

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ═══════════════════════════════════════════════════════════════════════
     1. AUDIO, TELEMETRY HUD, PRELOADER & DUAL-PHASE WEBGL BOOT
  ═══════════════════════════════════════════════════════════════════════ */
  const audio = new StudioAudio(
    document.getElementById('soundToggle'),
    document.getElementById('bg-music')
  );
  const hud = new TelemetryHUD(
    document.getElementById('telemetryHud'),
    document.getElementById('telemetryChapter'),
    document.getElementById('telemetryFill')
  );

  const preloader = document.getElementById('preloader');
  const preloaderNum = document.getElementById('preloaderNum');
  const preloaderFill = document.getElementById('preloaderFill');

  const director = new WebGLDirector(document.getElementById('webgl-canvas'));
  const holo3d = new HolographicPhase3D(document.getElementById('holo-canvas'));

  let engineReady = false;
  const initPromise = Promise.all([director.init(), holo3d.init()]).then(([topOk]) => {
    engineReady = topOk;
    return topOk;
  });

  const runPreloader = () => {
    if (!preloader || prefersReducedMotion) {
      if (preloader) preloader.classList.add('is-done');
      return;
    }

    let progress = 0;
    const start = performance.now();

    const tickPreloader = (now) => {
      const elapsed = now - start;
      const target = engineReady || elapsed > 1100 ? 100 : 88;
      progress += (target - progress) * 0.15;
      const rounded = Math.min(Math.round(progress), 100);

      if (preloaderNum) preloaderNum.textContent = String(rounded).padStart(2, '0') + '%';
      if (preloaderFill) preloaderFill.style.width = `${rounded}%`;

      if (rounded >= 100 && (engineReady || elapsed > 900)) {
        if (preloaderNum) preloaderNum.textContent = '100%';
        if (preloaderFill) preloaderFill.style.width = '100%';
        setTimeout(() => preloader.classList.add('is-done'), 140);
      } else if (elapsed > 2200) {
        if (preloaderNum) preloaderNum.textContent = '100%';
        if (preloaderFill) preloaderFill.style.width = '100%';
        preloader.classList.add('is-done');
      } else {
        requestAnimationFrame(tickPreloader);
      }
    };

    Promise.race([initPromise, new Promise((r) => setTimeout(r, 1100))]).then(() => {
      engineReady = true;
    });
    requestAnimationFrame(tickPreloader);
  };
  runPreloader();

  /* ═══════════════════════════════════════════════════════════════════════
     2. LENIS SMOOTH SCROLL + SCROLL PROGRESS + TELEMETRY SYNC
  ═══════════════════════════════════════════════════════════════════════ */
  const scrollBar = document.getElementById('scrollBar');
  const navbar = document.getElementById('navbar');
  let lenis = null;

  const syncScrollUI = () => {
    if (scrollBar) {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      if (total > 0) {
        scrollBar.style.width = `${Math.min(Math.max((window.scrollY / total) * 100, 0), 100)}%`;
      }
    }
    hud.updateFromScroll();
  };

  if (!prefersReducedMotion && typeof window.Lenis === 'function') {
    lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true });
    lenis.on('scroll', (e) => {
      const vel = e.velocity || 0;
      director.setVelocity(vel);
      holo3d.setVelocity(vel);
      syncScrollUI();
      if (window.ScrollTrigger) window.ScrollTrigger.update();
    });

    if (window.gsap) {
      window.gsap.ticker.add((time) => lenis.raf(time * 1000));
      window.gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => {
        lenis.raf(t);
        requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);
    }
  } else {
    window.addEventListener('scroll', syncScrollUI, { passive: true });
  }
  syncScrollUI();

  const scrollToSection = (target) => {
    if (!target) return;
    if (lenis) {
      lenis.scrollTo(target, { offset: -90 });
    } else {
      const top = target.getBoundingClientRect().top + window.scrollY - 90;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  };

  const bindSmoothAnchors = (scope = document) => {
    scope.querySelectorAll('a[href^="#"]').forEach((link) => {
      if (link.dataset.lenisBound === 'true') return;
      link.dataset.lenisBound = 'true';
      link.addEventListener('click', (e) => {
        const href = link.getAttribute('href');
        if (!href || href === '#') return;
        const target = document.querySelector(href);
        if (!target) return;
        e.preventDefault();
        scrollToSection(target);
      });
    });
  };
  bindSmoothAnchors();

  /* ── Mobile Navigation Drawer ── */
  const hamburger = document.getElementById('hamburger');
  const mobileNav = document.getElementById('mobileNav');
  if (hamburger && mobileNav) {
    hamburger.addEventListener('click', () => {
      const open = mobileNav.classList.toggle('open');
      hamburger.classList.toggle('open', open);
      hamburger.setAttribute('aria-expanded', String(open));
      mobileNav.setAttribute('aria-hidden', String(!open));
    });
    mobileNav.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => {
        mobileNav.classList.remove('open');
        hamburger.classList.remove('open');
        hamburger.setAttribute('aria-expanded', 'false');
        mobileNav.setAttribute('aria-hidden', 'true');
      });
    });
  }

  /* ═══════════════════════════════════════════════════════════════════════
     3. CUSTOM CURSOR + MAGNETIC PILLS + TACTILE AUDIO HOOKS
  ═══════════════════════════════════════════════════════════════════════ */
  const cursor = document.getElementById('custom-cursor');
  const cursorLabel = cursor ? cursor.querySelector('.custom-cursor__label') : null;

  const bindAudioAndCursor = (scope = document) => {
    scope.querySelectorAll('button, a.lusion-btn, .est-opt, .budget-opt, .holo-resume-pill').forEach((el) => {
      if (el.dataset.audioBound === 'true') return;
      el.dataset.audioBound = 'true';
      el.addEventListener('mouseenter', () => audio.playHover());
    });

    if (cursor && !prefersReducedMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      scope.querySelectorAll('[data-cursor]').forEach((el) => {
        if (el.dataset.cursorBound === 'true') return;
        el.dataset.cursorBound = 'true';
        el.addEventListener('mouseenter', () => {
          const text = el.getAttribute('data-cursor');
          if (text && cursorLabel) {
            cursorLabel.textContent = text;
            cursor.classList.add('is-labeled');
          }
        });
        el.addEventListener('mouseleave', () => cursor.classList.remove('is-labeled'));
      });
    }
  };
  bindAudioAndCursor();

  if (cursor && !prefersReducedMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let cx = -100, cy = -100, tx = -100, ty = -100;
    window.addEventListener(
      'mousemove',
      (e) => {
        tx = e.clientX;
        ty = e.clientY;
        cursor.classList.add('is-visible');
      },
      { passive: true }
    );
    document.addEventListener('mouseleave', () => cursor.classList.remove('is-visible'));

    const tickCursor = () => {
      cx += (tx - cx) * 0.18;
      cy += (ty - cy) * 0.18;
      cursor.style.transform = `translate3d(${cx - cursor.offsetWidth / 2}px, ${cy - cursor.offsetHeight / 2}px, 0)`;
      requestAnimationFrame(tickCursor);
    };
    requestAnimationFrame(tickCursor);

    // Magnetic 40px pull on .lusion-btn and .holo-resume-pill
    let activeMagBtn = null;
    window.addEventListener(
      'mousemove',
      (e) => {
        let matched = null;
        document.querySelectorAll('.lusion-btn, .holo-resume-pill').forEach((btn) => {
          const rect = btn.getBoundingClientRect();
          const pad = 40;
          if (
            e.clientX >= rect.left - pad &&
            e.clientX <= rect.right + pad &&
            e.clientY >= rect.top - pad &&
            e.clientY <= rect.bottom + pad
          ) {
            matched = { btn, rect };
          } else if (btn.style.transform) {
            btn.style.transform = '';
          }
        });
        if (matched) {
          const dx = (e.clientX - (matched.rect.left + matched.rect.width / 2)) * 0.24;
          const dy = (e.clientY - (matched.rect.top + matched.rect.height / 2)) * 0.24;
          matched.btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
          activeMagBtn = matched.btn;
        } else if (activeMagBtn) {
          activeMagBtn.style.transform = '';
          activeMagBtn = null;
        }
      },
      { passive: true }
    );
  }

  /* ═══════════════════════════════════════════════════════════════════════
     4. HOLOGRAPHIC SPECULAR GLARE & 3D SPATIAL SLAB TILT
  ═══════════════════════════════════════════════════════════════════════ */
  if (!prefersReducedMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('.holo-glare').forEach((el) => {
      el.addEventListener(
        'mousemove',
        (e) => {
          const r = el.getBoundingClientRect();
          const px = ((e.clientX - r.left) / Math.max(r.width, 1)) * 100;
          const py = ((e.clientY - r.top) / Math.max(r.height, 1)) * 100;
          el.style.setProperty('--mouse-x', `${px.toFixed(1)}%`);
          el.style.setProperty('--mouse-y', `${py.toFixed(1)}%`);
        },
        { passive: true }
      );
    });

    document.querySelectorAll('.holo-work-card').forEach((card) => {
      card.addEventListener(
        'mousemove',
        (e) => {
          if (window.innerWidth < 768) return;
          const r = card.getBoundingClientRect();
          const x = (e.clientX - r.left) / Math.max(r.width, 1) - 0.5;
          const y = (e.clientY - r.top) / Math.max(r.height, 1) - 0.5;
          card.style.transform = `rotateY(${(x * 7).toFixed(2)}deg) rotateX(${(-y * 7).toFixed(2)}deg)`;
        },
        { passive: true }
      );
      card.addEventListener('mouseleave', () => {
        card.style.transform = 'rotateY(0deg) rotateX(0deg)';
      });
    });
  }

  /* ═══════════════════════════════════════════════════════════════════════
     5. SCROLL-SCRUBBED WORD REVEAL (Who We Are)
  ═══════════════════════════════════════════════════════════════════════ */
  const scrubWords = [];
  document.querySelectorAll('[data-scrub-text]').forEach((p) => {
    const tokens = p.textContent.trim().replace(/\s+/g, ' ').split(' ');
    p.textContent = '';
    tokens.forEach((word, i) => {
      const span = document.createElement('span');
      span.className = 'scrub-word';
      span.textContent = word;
      if (prefersReducedMotion) span.style.opacity = '1';
      p.appendChild(span);
      scrubWords.push(span);
      if (i < tokens.length - 1) p.appendChild(document.createTextNode(' '));
    });
  });

  /* ═══════════════════════════════════════════════════════════════════════
     6. GSAP SCROLLTRIGGER — TOP HALF + BOTTOM HOLOGRAPHIC 3D PHASE
  ═══════════════════════════════════════════════════════════════════════ */
  const runStatCounter = (el) => {
    if (el.dataset.counted === 'true') return;
    el.dataset.counted = 'true';
    const target = parseFloat(el.getAttribute('data-count'));
    const prefix = el.getAttribute('data-prefix') || '';
    const suffix = el.getAttribute('data-suffix') || '';
    const decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
    const start = performance.now();
    const dur = 1350;

    const tick = (now) => {
      const p = Math.min((now - start) / dur, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      const val = target * ease;
      const formatted = decimals > 0 ? val.toFixed(decimals) : Math.floor(val);
      el.textContent = `${prefix}${formatted}${suffix}`;
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = `${prefix}${decimals > 0 ? target.toFixed(decimals) : target}${suffix}`;
    };
    requestAnimationFrame(tick);
  };

  if (window.gsap && window.ScrollTrigger && !prefersReducedMotion) {
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);

    // Top Half: Hero -> Estimator
    ScrollTrigger.create({
      trigger: '#estimatorCard',
      start: 'top 80%',
      end: 'bottom 20%',
      scrub: true,
      onUpdate: (self) => {
        const p = self.progress;
        director.setSceneState({
          heroX: 0.72 - p * 0.42,
          heroY: 0.08 - p * 0.14,
          heroScale: 1.0 - p * 0.28,
        });
      },
    });

    // Top Half: Stats Bar Wave Sweep + Odometer
    ScrollTrigger.create({
      trigger: '#stats',
      start: 'top 82%',
      end: 'bottom 20%',
      scrub: true,
      onEnter: () => {
        director.setSceneState({ heroOpacity: 0.15, statsWaveOpacity: 0.85 });
        document.querySelectorAll('[data-count]').forEach(runStatCounter);
      },
      onLeave: () => director.setSceneState({ statsWaveOpacity: 0 }),
      onEnterBack: () => director.setSceneState({ statsWaveOpacity: 0.85 }),
      onLeaveBack: () => director.setSceneState({ heroOpacity: 0.92, statsWaveOpacity: 0 }),
      onUpdate: (self) => director.setSceneState({ statsWaveProgress: self.progress }),
    });

    // Top Half: Who We Are (Dark Chapter + Orbiting Dual Spheres + Scrubbed Words)
    ScrollTrigger.create({
      trigger: '#about',
      start: 'top 72%',
      end: 'bottom 30%',
      scrub: true,
      onEnter: () => director.setSceneState({ heroOpacity: 0, spheresOpacity: 0.95 }),
      onLeave: () => director.setSceneState({ spheresOpacity: 0 }),
      onEnterBack: () => director.setSceneState({ heroOpacity: 0, spheresOpacity: 0.95 }),
      onLeaveBack: () => director.setSceneState({ spheresOpacity: 0 }),
      onUpdate: (self) => {
        const total = scrubWords.length;
        const floorOp = window.innerWidth <= 960 ? 0.58 : 0.25;
        scrubWords.forEach((span, idx) => {
          const threshold = (idx / Math.max(total - 1, 1)) * 0.82;
          const local = Math.min(Math.max((self.progress - threshold) / 0.18, 0), 1);
          span.style.opacity = (floorOp + local * (1 - floorOp)).toFixed(3);
        });
      },
    });

    // Top Half: Services 01-07
    ScrollTrigger.create({
      trigger: '#services',
      start: 'top 70%',
      end: 'bottom 25%',
      onEnter: () => director.setSceneState({ spheresOpacity: 0, servicesOpacity: 1 }),
      onLeave: () => director.setSceneState({ servicesOpacity: 0 }),
      onEnterBack: () => director.setSceneState({ servicesOpacity: 1 }),
      onLeaveBack: () => director.setSceneState({ servicesOpacity: 0 }),
    });

    // Top Half: How We Work (3D TubeGeometry)
    ScrollTrigger.create({
      trigger: '#how-we-work',
      start: 'top 75%',
      end: 'bottom 25%',
      scrub: true,
      onEnter: () => director.setSceneState({ processTubeOpacity: 0.9 }),
      onLeave: () => director.setSceneState({ processTubeOpacity: 0 }),
      onEnterBack: () => director.setSceneState({ processTubeOpacity: 0.9 }),
      onLeaveBack: () => director.setSceneState({ processTubeOpacity: 0 }),
      onUpdate: (self) => director.setSceneState({ processTubeProgress: self.progress }),
    });

    // Bottom Half Holographic 3D Phase:
    // 1. Our Work
    ScrollTrigger.create({
      trigger: '#our-work',
      start: 'top 80%',
      end: 'bottom 20%',
      onEnter: () => {
        director.setSceneState({ heroOpacity: 0, processTubeOpacity: 0, servicesOpacity: 0 });
        holo3d.setState({ workOpacity: 1 });
      },
      onLeave: () => holo3d.setState({ workOpacity: 0 }),
      onEnterBack: () => holo3d.setState({ workOpacity: 1 }),
      onLeaveBack: () => holo3d.setState({ workOpacity: 0 }),
    });

    // 2. What Clients Say (Holographic Bokeh)
    ScrollTrigger.create({
      trigger: '#reviews',
      start: 'top 78%',
      end: 'bottom 20%',
      onEnter: () => holo3d.setState({ bokehOpacity: 1 }),
      onLeave: () => holo3d.setState({ bokehOpacity: 0 }),
      onEnterBack: () => holo3d.setState({ bokehOpacity: 1 }),
      onLeaveBack: () => holo3d.setState({ bokehOpacity: 0 }),
    });

    // 3. Work With Us / Careers (Wireframe Hologram + Gravity)
    ScrollTrigger.create({
      trigger: '#join-team',
      start: 'top 78%',
      end: 'bottom 20%',
      onEnter: () => holo3d.setState({ careersOpacity: 1 }),
      onLeave: () => holo3d.setState({ careersOpacity: 0 }),
      onEnterBack: () => holo3d.setState({ careersOpacity: 1 }),
      onLeaveBack: () => holo3d.setState({ careersOpacity: 0 }),
    });

    // 4. Contact & Footer (3D Horizon Grid + Particle Ribbons)
    ScrollTrigger.create({
      trigger: '#contact',
      start: 'top 80%',
      endTrigger: '.footer',
      end: 'bottom bottom',
      onEnter: () => holo3d.setState({ consoleOpacity: 1 }),
      onLeaveBack: () => holo3d.setState({ consoleOpacity: 0 }),
    });

    // Dynamic Dark/Light Header Theme
    document.querySelectorAll('.section-dark, .stats-bar, .holo-phase, .holo-footer').forEach((sec) => {
      ScrollTrigger.create({
        trigger: sec,
        start: 'top 10%',
        end: 'bottom 10%',
        onEnter: () => navbar && navbar.classList.add('on-dark'),
        onEnterBack: () => navbar && navbar.classList.add('on-dark'),
        onLeave: () => navbar && navbar.classList.remove('on-dark'),
        onLeaveBack: () => navbar && navbar.classList.remove('on-dark'),
      });
    });
  } else {
    scrubWords.forEach((s) => (s.style.opacity = '1'));
  }

  /* ═══════════════════════════════════════════════════════════════════════
     7. SERVICES (01–07) ACCORDION + 3D MORPHING + FLOATING PREVIEW
  ═══════════════════════════════════════════════════════════════════════ */
  const svcRows = Array.from(document.querySelectorAll('.svc-row'));
  const floatPreview = document.getElementById('svcFloatPreview');
  const floatImg = document.getElementById('svcFloatImg');

  svcRows.forEach((row, idx) => {
    const trigger = row.querySelector('.svc-trigger');
    const previewSrc = row.getAttribute('data-preview');

    if (trigger) {
      trigger.addEventListener('click', () => {
        audio.playSelect();
        const willOpen = !row.classList.contains('is-open');
        svcRows.forEach((r) => {
          r.classList.remove('is-open');
          const b = r.querySelector('.svc-trigger');
          if (b) b.setAttribute('aria-expanded', 'false');
        });
        if (willOpen) {
          row.classList.add('is-open');
          trigger.setAttribute('aria-expanded', 'true');
          director.setServiceIndex(idx);
        }
      });
    }

    row.addEventListener('mouseenter', () => {
      director.setServiceIndex(idx);
      if (floatPreview && floatImg && previewSrc && window.innerWidth > 768) {
        floatImg.src = previewSrc;
        floatPreview.classList.add('is-visible');
      }
    });

    row.addEventListener('mousemove', (e) => {
      if (floatPreview && window.innerWidth > 768) {
        floatPreview.style.transform = `translate3d(${e.clientX + 26}px, ${e.clientY - 72}px, 0) scale(1)`;
      }
    });

    row.addEventListener('mouseleave', () => {
      if (floatPreview) floatPreview.classList.remove('is-visible');
    });
  });

  /* ═══════════════════════════════════════════════════════════════════════
     8. CAREERS HOLOGRAPHIC ROLE MATRIX GRAVITY ATTRACTION
  ═══════════════════════════════════════════════════════════════════════ */
  document.querySelectorAll('.holo-role-card').forEach((card) => {
    card.addEventListener('mouseenter', () => {
      const r = card.getBoundingClientRect();
      const nx = ((r.left + r.width / 2) / Math.max(window.innerWidth, 1)) * 2 - 1;
      const ny = -(((r.top + r.height / 2) / Math.max(window.innerHeight, 1)) * 2 - 1);
      holo3d.setCareerAttraction(nx, ny, true);
    });
    card.addEventListener('mouseleave', () => holo3d.setCareerAttraction(0, 0, false));
  });

  /* ═══════════════════════════════════════════════════════════════════════
     9. QUICK ESTIMATOR + SMART AUTO-HANDOFF TO CONTACT FORM
  ═══════════════════════════════════════════════════════════════════════ */
  const steps = ['step1', 'step2', 'step3'];
  const dots = ['dot1', 'dot2', 'dot3'];
  const stepLabel = document.getElementById('estStepLabel');
  let estData = {
    service: null,
    serviceLabel: '',
    size: null,
    sizeLabel: '',
    urgency: null,
    urgencyLabel: '',
  };
  let currentStep = 0;

  const matrix = {
    website: {
      small: { timeline: '3–5 days', price: 'From ₹2k', includes: 'Landing page, mobile-ready, contact form' },
      medium: { timeline: '1–2 weeks', price: 'From ₹5k', includes: 'Multi-page site, SEO optimized, fast loading' },
      large: { timeline: '3–5 weeks', price: 'From ₹15k', includes: 'Full web app, custom features, e-commerce' },
    },
    app: {
      small: { timeline: '2–3 weeks', price: 'From ₹8k', includes: 'Basic Android/iOS app with core screens' },
      medium: { timeline: '4–6 weeks', price: 'From ₹20k', includes: 'Full-featured app, backend, login, payments' },
      large: { timeline: '8–12 weeks', price: 'From ₹50k', includes: 'Complex app with admin panel & integrations' },
    },
    ai: {
      small: { timeline: '1 week', price: 'From ₹5k', includes: 'Simple chatbot or task automation' },
      medium: { timeline: '2–3 weeks', price: 'From ₹12k', includes: 'Multi-step AI workflow, API integrations' },
      large: { timeline: '4–6 weeks', price: 'From ₹30k', includes: 'Full AI agent system, custom ML pipeline' },
    },
    design: {
      small: { timeline: '2–4 days', price: 'From ₹2k', includes: 'Single screen or landing page design' },
      medium: { timeline: '1–2 weeks', price: 'From ₹6k', includes: 'Full UI kit, interactive Figma prototype' },
      large: { timeline: '2–4 weeks', price: 'From ₹15k', includes: 'Complete design system + UX audit' },
    },
    content: {
      small: { timeline: '1–3 days', price: 'From ₹1.5k', includes: '10 social posts or 2 blog articles' },
      medium: { timeline: '1 week', price: 'From ₹4k', includes: 'Monthly content plan + 20 pieces' },
      large: { timeline: 'Ongoing', price: 'From ₹8k/mo', includes: 'Full content strategy + weekly delivery' },
    },
    graphic: {
      small: { timeline: '2–4 days', price: 'From ₹2k', includes: 'Logo + 2 brand colors + fonts' },
      medium: { timeline: '1–2 weeks', price: 'From ₹5k', includes: 'Full brand kit — logo, colors, typography' },
      large: { timeline: '2–3 weeks', price: 'From ₹12k', includes: 'Complete brand identity + all assets' },
    },
    fullpackage: {
      small: { timeline: '1–2 weeks', price: 'From ₹8k', includes: 'Website + branding + basic content' },
      medium: { timeline: '3–5 weeks', price: 'From ₹20k', includes: 'Web app + design + AI tool + content' },
      large: { timeline: '6–10 weeks', price: 'Custom', includes: 'End-to-end digital transformation' },
    },
  };

  const urgencyNote = {
    asap: ' (Rush delivery — we prioritize your project)',
    month: ' (Comfortable timeline)',
    flexible: " (We'll suggest the optimal schedule)",
  };

  const serviceToDropdownMap = {
    website: 'Website Development',
    app: 'Mobile App Development',
    ai: 'AI Automation',
    design: 'UI/UX Design',
    content: 'Content Creation',
    graphic: 'Graphic Design / Branding',
    fullpackage: 'Full Package',
  };

  function showStep(idx) {
    steps.forEach((id, i) => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle('hidden', i !== idx);
    });
    dots.forEach((id, i) => {
      const d = document.getElementById(id);
      if (d) d.classList.toggle('active', i <= idx);
    });
    if (stepLabel) stepLabel.textContent = `STEP 0${idx + 1} / 03`;
    const result = document.getElementById('estResult');
    if (result) result.classList.add('hidden');
  }

  function showResult() {
    steps.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.classList.add('hidden');
    });
    const result = document.getElementById('estResult');
    if (!result) return;
    result.classList.remove('hidden');

    const data = matrix[estData.service]?.[estData.size];
    if (!data) return;

    const note = urgencyNote[estData.urgency] || '';
    document.getElementById('resTimeline').textContent =
      data.timeline + (estData.urgency === 'asap' ? ' (Priority)' : '');
    document.getElementById('resPrice').textContent = data.price;
    document.getElementById('resIncludes').textContent = data.includes + note;
    if (stepLabel) stepLabel.textContent = 'ESTIMATE READY';
  }

  function handleOptionClick(optionsId, field, labelField, nextStep) {
    const container = document.getElementById(optionsId);
    if (!container) return;
    container.querySelectorAll('.est-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.playSelect();
        director.triggerEstimatorImpulse(currentStep);
        container.querySelectorAll('.est-opt').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        estData[field] = btn.getAttribute('data-val');
        estData[labelField] = btn.textContent.trim();

        setTimeout(() => {
          if (nextStep !== null) {
            currentStep = nextStep;
            showStep(currentStep);
          } else {
            showResult();
          }
        }, 180);
      });
    });
  }

  handleOptionClick('serviceOptions', 'service', 'serviceLabel', 1);
  handleOptionClick('sizeOptions', 'size', 'sizeLabel', 2);
  handleOptionClick('urgencyOptions', 'urgency', 'urgencyLabel', null);

  const restartBtn = document.getElementById('restartBtn');
  if (restartBtn) {
    restartBtn.addEventListener('click', () => {
      audio.playSelect();
      estData = { service: null, serviceLabel: '', size: null, sizeLabel: '', urgency: null, urgencyLabel: '' };
      currentStep = 0;
      document.querySelectorAll('.est-opt').forEach((b) => b.classList.remove('selected'));
      showStep(0);
    });
  }

  const handoffLink = document.getElementById('estContactHandoff');
  if (handoffLink) {
    handoffLink.addEventListener('click', (e) => {
      e.preventDefault();
      audio.playSelect();

      const contactSec = document.getElementById('contact');
      const formEl = document.getElementById('contactForm');
      const selectEl = document.getElementById('fservice');
      const briefEl = document.getElementById('fbrief');

      if (selectEl && estData.service && serviceToDropdownMap[estData.service]) {
        selectEl.value = serviceToDropdownMap[estData.service];
      }

      if (briefEl && estData.serviceLabel && estData.sizeLabel && estData.urgencyLabel) {
        const prefix = `Quick Estimate Selection — Service: ${estData.serviceLabel} | Scale: ${estData.sizeLabel} | Timeline: ${estData.urgencyLabel}. `;
        if (!briefEl.value.includes('Quick Estimate Selection')) {
          briefEl.value = prefix + briefEl.value;
        }
      }

      scrollToSection(contactSec);

      if (formEl) {
        formEl.classList.add('is-handoff-glow');
        setTimeout(() => formEl.classList.remove('is-handoff-glow'), 2400);
      }
      if (briefEl) {
        setTimeout(() => briefEl.focus({ preventScroll: true }), 650);
      }
    });
  }

  showStep(0);

  /* ═══════════════════════════════════════════════════════════════════════
     10. PRICING ELASTIC TOGGLE + 3D CAMERA DOLLY
  ═══════════════════════════════════════════════════════════════════════ */
  const toggleWrap = document.getElementById('plansToggleWrap');
  const togOne = document.getElementById('togOne');
  const togMonthly = document.getElementById('togMonthly');

  const plansData = {
    one: [
      {
        tag: 'STARTER',
        name: 'Quick Sprint',
        desc: 'Perfect for a specific deliverable — a landing page, a logo, a social media kit, or a small automation. Get it done in days, not months.',
        feats: ['✓ Delivered in 3–7 days', '✓ One focused deliverable', '✓ 2 rounds of revisions', '✓ All source files included'],
        cta: 'Get Started →',
        featured: false,
      },
      {
        tag: 'RECOMMENDED',
        name: 'Full Project',
        desc: 'For businesses that need a complete solution — a full website, a design system, or an AI tool built end-to-end. This is where we do our best work.',
        feats: [
          '✓ Complete end-to-end delivery',
          '✓ Regular progress check-ins',
          "✓ Unlimited revisions until you're happy",
          '✓ Post-launch support included',
          '✓ Full handover with documentation',
        ],
        cta: "Let's Build This →",
        featured: true,
      },
      {
        tag: 'ENTERPRISE',
        name: 'Ongoing Partner',
        desc: 'For businesses that need a reliable team available every month — updates, new features, content, support, and strategy on a rolling basis.',
        feats: [
          '✓ Dedicated hours each month',
          '✓ Priority response always',
          '✓ Strategy + execution together',
          '✓ Flexible scope each month',
        ],
        cta: 'Talk to Us →',
        featured: false,
      },
    ],
    monthly: [
      {
        tag: 'BASIC',
        name: 'Essentials',
        desc: 'Regular maintenance, content updates, and small improvements to keep your digital presence fresh and working. Great for solo founders.',
        feats: ['✓ 10 hours of work/month', '✓ Priority email support', '✓ Monthly progress report', '✓ No long-term contract'],
        cta: 'Start Monthly →',
        featured: false,
      },
      {
        tag: 'RECOMMENDED',
        name: 'Growth Squad',
        desc: 'A dedicated mini-team working on your project every single month — development, design, and content all covered. This is where real growth happens.',
        feats: [
          '✓ 40 hours of work/month',
          '✓ Developer + Designer included',
          '✓ Weekly calls & updates',
          '✓ Slack/WhatsApp communication',
          '✓ Flexible priorities each month',
        ],
        cta: 'Get Your Squad →',
        featured: true,
      },
      {
        tag: 'FULL SCALE',
        name: 'Total Partnership',
        desc: 'We become your outsourced tech and creative department. Everything from strategy to execution, handled every month without you having to manage it.',
        feats: [
          '✓ Unlimited scope discussions',
          '✓ Full team at your disposal',
          '✓ Custom SLA & reporting',
          '✓ Dedicated project manager',
        ],
        cta: 'Talk to Us →',
        featured: false,
      },
    ],
  };

  function renderPlans(type) {
    const grid = document.querySelector('.plans-grid');
    if (!grid) return;
    const data = plansData[type];
    grid.innerHTML = data
      .map(
        (p) => `
      <div class="plan-card ${p.featured ? 'plan-featured' : ''}" tabindex="0">
        ${p.featured ? '<span class="plan-popular">Most Chosen</span>' : ''}
        <span class="plan-tag">${p.tag}</span>
        <h3 class="plan-name">${p.name}</h3>
        <p class="plan-desc">${p.desc}</p>
        <ul class="plan-feats">${p.feats.map((f) => `<li>${f}</li>`).join('')}</ul>
        <a href="#contact" class="lusion-btn ${p.featured ? '' : 'lusion-btn--outline'} lusion-btn--full" data-cursor="SELECT">
          <span class="lusion-btn__dot" aria-hidden="true"></span>
          <span>${p.cta}</span>
        </a>
      </div>
    `
      )
      .join('');

    bindSmoothAnchors(grid);
    bindAudioAndCursor(grid);
  }

  if (togOne && togMonthly) {
    togOne.addEventListener('click', () => {
      audio.playSelect();
      togOne.classList.add('tog-active');
      togMonthly.classList.remove('tog-active');
      if (toggleWrap) toggleWrap.classList.remove('is-monthly');
      director.dollyPricing(false);
      renderPlans('one');
    });
    togMonthly.addEventListener('click', () => {
      audio.playSelect();
      togMonthly.classList.add('tog-active');
      togOne.classList.remove('tog-active');
      if (toggleWrap) toggleWrap.classList.add('is-monthly');
      director.dollyPricing(true);
      renderPlans('monthly');
    });
  }

  /* ═══════════════════════════════════════════════════════════════════════
     11. HOLOGRAPHIC REVIEWS ARC DUPLICATION & CONTACT FORM RIPPLES
  ═══════════════════════════════════════════════════════════════════════ */
  const reviewsTrack = document.getElementById('reviewsTrack');
  if (reviewsTrack && reviewsTrack.children.length === 4) {
    const clones = Array.from(reviewsTrack.children).map((node) => {
      const c = node.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      return c;
    });
    clones.forEach((c) => reviewsTrack.appendChild(c));
  }

  const contactForm = document.getElementById('contactForm');
  if (contactForm) {
    contactForm.querySelectorAll('input, select, textarea').forEach((el) => {
      el.addEventListener('focus', () => holo3d.pulseInputRipple());
      el.addEventListener('input', () => holo3d.pulseInputRipple());
    });

    contactForm.addEventListener('submit', () => {
      audio.playSelect();
      holo3d.triggerSubmitWave();
      const name = document.getElementById('fname')?.value || '';
      const email = document.getElementById('femail')?.value || '';
      const service = document.getElementById('fservice')?.value || '';
      const brief = document.getElementById('fbrief')?.value || '';
      const budgetEl = contactForm.querySelector('input[name="Budget"]:checked');
      const budget = budgetEl ? budgetEl.value : 'Not specified';

      const mailtoUrl = `mailto:duealigntechsolution@gmail.com?subject=${encodeURIComponent(
        'Project Inquiry from ' + name + ' — DueAlign'
      )}&body=${encodeURIComponent(
        `Name: ${name}\nEmail: ${email}\nService: ${service}\nBudget: ${budget}\n\nProject Brief:\n${brief}`
      )}`;

      setTimeout(() => {
        window.location.href = mailtoUrl;
      }, 300);
    });
  }
})();
