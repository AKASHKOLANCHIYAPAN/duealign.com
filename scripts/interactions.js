/**
 * DUEALIGN × LUSION V3 — Interactions, Lenis, GSAP ScrollTrigger & UI Logic
 */
import { WebGLEngine } from './webgl-engine.js';

(function () {
  'use strict';

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ═══════════════════════════════════════════════════════════════════════
     1. ODOMETER PRELOADER + WEBGL ENGINE BOOT
  ═══════════════════════════════════════════════════════════════════════ */
  const preloader = document.getElementById('preloader');
  const preloaderNum = document.getElementById('preloaderNum');
  const preloaderFill = document.getElementById('preloaderFill');
  const canvas = document.getElementById('webgl-canvas');
  const engine = new WebGLEngine(canvas);

  let engineReady = false;
  const initPromise = engine.init().then((ok) => {
    engineReady = ok;
    return ok;
  });

  const runPreloader = () => {
    if (!preloader || prefersReducedMotion) {
      if (preloader) preloader.classList.add('is-done');
      return;
    }

    let progress = 0;
    const start = performance.now();

    const step = (now) => {
      const elapsed = now - start;
      const target = engineReady || elapsed > 1200 ? 100 : 88;
      progress += (target - progress) * 0.14;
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
        requestAnimationFrame(step);
      }
    };

    Promise.race([initPromise, new Promise((r) => setTimeout(r, 1200))]).then(() => {
      engineReady = true;
    });

    requestAnimationFrame(step);
  };

  runPreloader();

  /* ═══════════════════════════════════════════════════════════════════════
     2. LENIS SMOOTH SCROLL + GSAP SCROLLTRIGGER + SCROLL PROGRESS
  ═══════════════════════════════════════════════════════════════════════ */
  const scrollBar = document.getElementById('scrollBar');
  const navbar = document.getElementById('navbar');
  let lenis = null;

  const updateScrollBar = () => {
    if (!scrollBar) return;
    const total = document.documentElement.scrollHeight - window.innerHeight;
    if (total > 0) {
      scrollBar.style.width = `${Math.min(Math.max((window.scrollY / total) * 100, 0), 100)}%`;
    }
  };

  if (!prefersReducedMotion && typeof window.Lenis === 'function') {
    lenis = new window.Lenis({
      lerp: 0.085,
      smoothWheel: true,
    });

    lenis.on('scroll', (e) => {
      engine.setVelocity(e.velocity || 0);
      updateScrollBar();
      if (window.ScrollTrigger) window.ScrollTrigger.update();
    });

    if (window.gsap) {
      window.gsap.ticker.add((time) => {
        lenis.raf(time * 1000);
      });
      window.gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (time) => {
        lenis.raf(time);
        requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);
    }
  } else {
    window.addEventListener('scroll', updateScrollBar, { passive: true });
  }

  /* ── Smooth Anchor Navigation ── */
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
        if (lenis) {
          lenis.scrollTo(target, { offset: -92 });
        } else {
          const top = target.getBoundingClientRect().top + window.scrollY - 92;
          window.scrollTo({ top, behavior: 'smooth' });
        }
      });
    });
  };
  bindSmoothAnchors();

  /* ── Mobile Drawer ── */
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
     3. CUSTOM CURSOR & MAGNETIC BUTTONS (40px Radius Pull)
  ═══════════════════════════════════════════════════════════════════════ */
  const cursor = document.getElementById('custom-cursor');
  const cursorLabel = cursor ? cursor.querySelector('.custom-cursor__label') : null;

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

    const bindCursorTargets = (scope = document) => {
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
        el.addEventListener('mouseleave', () => {
          cursor.classList.remove('is-labeled');
        });
      });
    };
    bindCursorTargets();

    // Global magnetic pull within 40px radius of .lusion-btn
    let activeMagBtn = null;
    window.addEventListener(
      'mousemove',
      (e) => {
        const btns = document.querySelectorAll('.lusion-btn');
        let matched = null;
        btns.forEach((btn) => {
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
          const { btn, rect } = matched;
          const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.24;
          const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.24;
          btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
          activeMagBtn = btn;
        } else if (activeMagBtn) {
          activeMagBtn.style.transform = '';
          activeMagBtn = null;
        }
      },
      { passive: true }
    );
  }

  /* ═══════════════════════════════════════════════════════════════════════
     4. GSAP SCROLLTRIGGER CHOREOGRAPHY (WebGL Chapters, Stats, SVG Path, Work)
  ═══════════════════════════════════════════════════════════════════════ */
  const setupScrollAnimations = () => {
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;

    // SVG Process Path setup
    const processPath = document.getElementById('processDrawPath');
    let pathLength = 0;
    if (processPath && typeof processPath.getTotalLength === 'function') {
      pathLength = processPath.getTotalLength();
      processPath.style.strokeDasharray = `${pathLength}`;
      processPath.style.strokeDashoffset = prefersReducedMotion ? '0' : `${pathLength}`;
    }

    // Stats Odometer Animation (runs cleanly without initial 0 flash)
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

    if (gsap && ScrollTrigger && !prefersReducedMotion) {
      gsap.registerPlugin(ScrollTrigger);

      // Chapter 1 -> Estimator frame
      ScrollTrigger.create({
        trigger: '#estimatorCard',
        start: 'top 80%',
        end: 'bottom 20%',
        scrub: true,
        onUpdate: (self) => {
          const p = self.progress;
          engine.setSceneState({
            heroX: 0.75 - p * 0.45,
            heroY: 0.1 - p * 0.15,
            heroScale: 1.0 - p * 0.28,
          });
        },
      });

      // Chapter 2: Who We Are (Dark Chapter + Orbiting Dual Spheres)
      ScrollTrigger.create({
        trigger: '#about',
        start: 'top 72%',
        end: 'bottom 30%',
        onEnter: () => {
          engine.setSceneState({ heroOpacity: 0, spheresOpacity: 0.95, latticeOpacity: 0 });
          if (navbar) navbar.classList.add('on-dark');
        },
        onLeave: () => {
          engine.setSceneState({ spheresOpacity: 0 });
          if (navbar) navbar.classList.remove('on-dark');
        },
        onEnterBack: () => {
          engine.setSceneState({ heroOpacity: 0, spheresOpacity: 0.95, latticeOpacity: 0 });
          if (navbar) navbar.classList.add('on-dark');
        },
        onLeaveBack: () => {
          engine.setSceneState({ heroOpacity: 0.92, spheresOpacity: 0 });
          if (navbar) navbar.classList.remove('on-dark');
        },
      });

      // Chapter 3: Services (Morphing Wireframe Lattice)
      ScrollTrigger.create({
        trigger: '#services',
        start: 'top 70%',
        end: 'bottom 30%',
        onEnter: () => engine.setSceneState({ spheresOpacity: 0, latticeOpacity: 1, ribbonOpacity: 0 }),
        onLeave: () => engine.setSceneState({ latticeOpacity: 0 }),
        onEnterBack: () => engine.setSceneState({ spheresOpacity: 0, latticeOpacity: 1, ribbonOpacity: 0 }),
        onLeaveBack: () => engine.setSceneState({ latticeOpacity: 0 }),
      });

      // Chapter 4: Careers & Contact Finale (Cobalt Particle Ribbon + Dark Navbar)
      ScrollTrigger.create({
        trigger: '#join-team',
        start: 'top 65%',
        endTrigger: '#contact',
        end: 'bottom bottom',
        onEnter: () => engine.setSceneState({ latticeOpacity: 0, ribbonOpacity: 1 }),
        onLeaveBack: () => engine.setSceneState({ ribbonOpacity: 0 }),
      });

      ScrollTrigger.create({
        trigger: '#contact',
        start: 'top 25%',
        end: 'bottom bottom',
        onEnter: () => navbar && navbar.classList.add('on-dark'),
        onLeaveBack: () => navbar && navbar.classList.remove('on-dark'),
      });

      // Stats Odometer Enter
      ScrollTrigger.create({
        trigger: '.stats-bar',
        start: 'top 82%',
        once: true,
        onEnter: () => {
          document.querySelectorAll('[data-count]').forEach(runStatCounter);
        },
      });

      // Scroll-Drawn SVG Process Path
      if (processPath && pathLength > 0) {
        gsap.to(processPath, {
          strokeDashoffset: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: '.process-stage',
            start: 'top 78%',
            end: 'bottom 58%',
            scrub: 0.6,
          },
        });
      }

      // Parallax scale on Work images
      gsap.utils.toArray('.work-img').forEach((img) => {
        gsap.fromTo(
          img,
          { scale: 1.09 },
          {
            scale: 1.0,
            ease: 'none',
            scrollTrigger: {
              trigger: img.closest('.work-card'),
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      });
    } else if ('IntersectionObserver' in window && !prefersReducedMotion) {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              document.querySelectorAll('[data-count]').forEach(runStatCounter);
              obs.disconnect();
            }
          });
        },
        { threshold: 0.4 }
      );
      const statsEl = document.querySelector('.stats-bar');
      if (statsEl) obs.observe(statsEl);
    }
  };

  setupScrollAnimations();

  /* ═══════════════════════════════════════════════════════════════════════
     5. SERVICES (01–07) ACCORDION + CURSOR-FOLLOWING PREVIEW
  ═══════════════════════════════════════════════════════════════════════ */
  const svcRows = Array.from(document.querySelectorAll('.svc-row'));
  const floatPreview = document.getElementById('svcFloatPreview');
  const floatImg = document.getElementById('svcFloatImg');

  svcRows.forEach((row, idx) => {
    const trigger = row.querySelector('.svc-trigger');
    const previewSrc = row.getAttribute('data-preview');

    if (trigger) {
      trigger.addEventListener('click', () => {
        const willOpen = !row.classList.contains('is-open');
        svcRows.forEach((r) => {
          r.classList.remove('is-open');
          const b = r.querySelector('.svc-trigger');
          if (b) b.setAttribute('aria-expanded', 'false');
        });
        if (willOpen) {
          row.classList.add('is-open');
          trigger.setAttribute('aria-expanded', 'true');
          engine.setServiceIndex(idx);
        }
      });
    }

    row.addEventListener('mouseenter', () => {
      engine.setServiceIndex(idx);
      if (floatPreview && floatImg && previewSrc && window.innerWidth > 768) {
        floatImg.src = previewSrc;
        floatPreview.classList.add('is-visible');
      }
    });

    row.addEventListener('mousemove', (e) => {
      if (floatPreview && window.innerWidth > 768) {
        floatPreview.style.transform = `translate3d(${e.clientX + 26}px, ${e.clientY - 75}px, 0) scale(1)`;
      }
    });

    row.addEventListener('mouseleave', () => {
      if (floatPreview) {
        floatPreview.classList.remove('is-visible');
      }
    });
  });

  /* ═══════════════════════════════════════════════════════════════════════
     6. LIQUID-HOVER DISTORTION ON WORK CARDS
  ═══════════════════════════════════════════════════════════════════════ */
  if (!prefersReducedMotion) {
    document.querySelectorAll('.work-img-wrap').forEach((wrap) => {
      const img = wrap.querySelector('.work-img');
      const c = wrap.querySelector('.work-liquid-canvas');
      if (!img || !c) return;
      const ctx = c.getContext('2d');
      let hovering = false;
      let mx = 0.5, my = 0.5, wave = 0, rafId = null;

      const drawLiquid = () => {
        if (!hovering && wave < 0.02) {
          rafId = null;
          return;
        }
        const w = (c.width = wrap.clientWidth);
        const h = (c.height = wrap.clientHeight);
        ctx.clearRect(0, 0, w, h);

        if (img.complete && img.naturalWidth > 0) {
          const strips = 22;
          const sh = img.naturalHeight / strips;
          const dh = h / strips;
          const time = performance.now() * 0.006;

          for (let i = 0; i < strips; i++) {
            const normY = i / strips;
            const dist = Math.abs(normY - my);
            const ripple = Math.sin(normY * 14 - time * 2.2) * Math.exp(-dist * 3.5) * 14 * wave;
            ctx.drawImage(img, 0, i * sh, img.naturalWidth, sh, ripple, i * dh, w, dh + 1);
          }
        }
        wave += ((hovering ? 1 : 0) - wave) * 0.1;
        rafId = requestAnimationFrame(drawLiquid);
      };

      wrap.addEventListener('mouseenter', () => {
        hovering = true;
        if (!rafId) rafId = requestAnimationFrame(drawLiquid);
      });
      wrap.addEventListener(
        'mousemove',
        (e) => {
          const r = wrap.getBoundingClientRect();
          mx = (e.clientX - r.left) / Math.max(r.width, 1);
          my = (e.clientY - r.top) / Math.max(r.height, 1);
        },
        { passive: true }
      );
      wrap.addEventListener('mouseleave', () => {
        hovering = false;
      });
    });
  }

  /* ═══════════════════════════════════════════════════════════════════════
     7. 3D TILT-ON-HOVER FOR FOUNDER CARDS (Akash. K & S. Praveen)
  ═══════════════════════════════════════════════════════════════════════ */
  if (!prefersReducedMotion) {
    document.querySelectorAll('.team-card').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        if (window.innerWidth < 768) return;
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `rotateY(${(x * 8).toFixed(2)}deg) rotateX(${(-y * 8).toFixed(2)}deg)`;
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = 'rotateY(0deg) rotateX(0deg)';
      });
    });
  }

  /* ═══════════════════════════════════════════════════════════════════════
     8. QUICK ESTIMATOR — 3-Step Exact Matrix Preserved
  ═══════════════════════════════════════════════════════════════════════ */
  const steps = ['step1', 'step2', 'step3'];
  const dots = ['dot1', 'dot2', 'dot3'];
  const stepCounter = document.getElementById('estStepLabel');
  let estData = { service: null, size: null, urgency: null };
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

  function showStep(idx) {
    steps.forEach((id, i) => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle('hidden', i !== idx);
    });
    dots.forEach((id, i) => {
      const d = document.getElementById(id);
      if (d) d.classList.toggle('active', i <= idx);
    });
    if (stepCounter) stepCounter.textContent = `STEP 0${idx + 1} / 03`;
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
      data.timeline + (estData.urgency === 'asap' ? ' 🚀' : '');
    document.getElementById('resPrice').textContent = data.price;
    document.getElementById('resIncludes').textContent = data.includes + note;
    if (stepCounter) stepCounter.textContent = 'ESTIMATE READY';
  }

  function handleOptionClick(optionsId, field, nextStep) {
    const container = document.getElementById(optionsId);
    if (!container) return;
    container.querySelectorAll('.est-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('.est-opt').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        estData[field] = btn.getAttribute('data-val');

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

  handleOptionClick('serviceOptions', 'service', 1);
  handleOptionClick('sizeOptions', 'size', 2);
  handleOptionClick('urgencyOptions', 'urgency', null);

  const restartBtn = document.getElementById('restartBtn');
  if (restartBtn) {
    restartBtn.addEventListener('click', () => {
      estData = { service: null, size: null, urgency: null };
      currentStep = 0;
      document.querySelectorAll('.est-opt').forEach((b) => b.classList.remove('selected'));
      showStep(0);
    });
  }

  showStep(0);

  /* ═══════════════════════════════════════════════════════════════════════
     9. PRICING ELASTIC TOGGLE (Exact Copy Preserved)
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
  }

  if (togOne && togMonthly) {
    togOne.addEventListener('click', () => {
      togOne.classList.add('tog-active');
      togMonthly.classList.remove('tog-active');
      if (toggleWrap) toggleWrap.classList.remove('is-monthly');
      renderPlans('one');
    });
    togMonthly.addEventListener('click', () => {
      togMonthly.classList.add('tog-active');
      togOne.classList.remove('tog-active');
      if (toggleWrap) toggleWrap.classList.add('is-monthly');
      renderPlans('monthly');
    });
  }

  /* ═══════════════════════════════════════════════════════════════════════
     10. TESTIMONIALS KINETIC DUPLICATION + CONTACT FORM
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
      el.addEventListener('focus', () => engine.pulseContact());
      el.addEventListener('input', () => engine.pulseContact());
    });

    contactForm.addEventListener('submit', (e) => {
      engine.pulseContact();
      const name = document.getElementById('fname')?.value || '';
      const email = document.getElementById('femail')?.value || '';
      const service = document.getElementById('fservice')?.value || '';
      const brief = document.getElementById('fbrief')?.value || '';
      const budgetEl = contactForm.querySelector('input[name="Budget"]:checked');
      const budget = budgetEl ? budgetEl.value : 'Not specified';

      const submitBtn = document.getElementById('submitBtn');
      if (submitBtn) submitBtn.dataset.submitting = 'true';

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
