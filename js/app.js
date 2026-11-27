/**
 * DUEALIGN × ATLAS STUDIO — Application Controller
 * Estimator logic, pricing toggle, mobile drawer, FormSubmit + mailto fallback, legal modal.
 */
(function () {
  'use strict';

  const {
    RollingLink,
    ScrollRevealText,
    CountUpMetric,
    IndexedServices,
    InfiniteMarquee,
    MaskedReveal,
    CarouselSlider,
  } = window.DueAlignMotion;

  RollingLink.init();
  ScrollRevealText.initAll();
  CountUpMetric.initAll();
  IndexedServices.initAll();
  InfiniteMarquee.initAll();
  MaskedReveal.initAll();
  CarouselSlider.initAll();

  /* ── Scroll Progress & Sticky Navbar ── */
  const scrollBar = document.getElementById('scrollBar');
  const navbar = document.getElementById('navbar');

  const onScroll = () => {
    const total = document.documentElement.scrollHeight - window.innerHeight;
    if (scrollBar && total > 0) {
      const pct = Math.min(Math.max((window.scrollY / total) * 100, 0), 100);
      scrollBar.style.width = `${pct}%`;
    }
    if (navbar) {
      navbar.classList.toggle('is-scrolled', window.scrollY > 24);
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ── Mobile Navigation Drawer ── */
  const hamburger = document.getElementById('hamburger');
  const mobileNav = document.getElementById('mobileNav');

  const closeMobileNav = () => {
    if (!hamburger || !mobileNav) return;
    mobileNav.classList.remove('is-open');
    hamburger.classList.remove('is-open');
    hamburger.setAttribute('aria-expanded', 'false');
    mobileNav.setAttribute('aria-hidden', 'true');
  };

  if (hamburger && mobileNav) {
    hamburger.addEventListener('click', () => {
      const isOpen = mobileNav.classList.toggle('is-open');
      hamburger.classList.toggle('is-open', isOpen);
      hamburger.setAttribute('aria-expanded', String(isOpen));
      mobileNav.setAttribute('aria-hidden', String(!isOpen));
    });

    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMobileNav);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileNav.classList.contains('is-open')) {
        closeMobileNav();
      }
    });
  }

  /* ── Smooth Anchor Scroll ── */
  const bindSmoothScroll = (scope = document) => {
    scope.querySelectorAll('a[href^="#"]').forEach((link) => {
      if (link.dataset.smoothBound === 'true') return;
      link.dataset.smoothBound = 'true';
      link.addEventListener('click', (e) => {
        const href = link.getAttribute('href');
        if (!href || href === '#') return;
        const target = document.querySelector(href);
        if (!target) return;
        e.preventDefault();
        const navHeight = navbar ? navbar.offsetHeight : 74;
        const top = target.getBoundingClientRect().top + window.scrollY - navHeight - 8;
        window.scrollTo({ top, behavior: 'smooth' });
      });
    });
  };
  bindSmoothScroll();

  /* ═══════════════════════════════════════════════════════════════
     3-STEP PROJECT COST ESTIMATOR (Exact Matrix Preserved)
  ═══════════════════════════════════════════════════════════════ */
  const steps = ['step1', 'step2', 'step3'];
  const dots = ['dot1', 'dot2', 'dot3'];
  const stepCounter = document.getElementById('estStepCounter');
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

  const showStep = (idx) => {
    steps.forEach((id, i) => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle('hidden', i !== idx);
    });
    dots.forEach((id, i) => {
      const dot = document.getElementById(id);
      if (dot) dot.classList.toggle('active', i <= idx);
    });
    if (stepCounter) {
      stepCounter.textContent = `STEP 0${idx + 1} / 03`;
    }
    const result = document.getElementById('estResult');
    if (result) result.classList.add('hidden');
  };

  const showResult = () => {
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
    if (stepCounter) {
      stepCounter.textContent = 'ESTIMATE READY';
    }
  };

  const handleOptionClick = (optionsId, field, nextStep) => {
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
        }, 160);
      });
    });
  };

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

  /* ═══════════════════════════════════════════════════════════════
     PRICING / ENGAGEMENT MODELS TOGGLE (Atlas Split-Pill Buttons)
  ═══════════════════════════════════════════════════════════════ */
  const togOne = document.getElementById('togOne');
  const togMonthly = document.getElementById('togMonthly');

  const plansData = {
    one: [
      {
        tag: 'STARTER',
        name: 'Quick Sprint',
        desc: 'Perfect for a specific deliverable — a landing page, a logo, a social media kit, or a small automation. Get it done in days, not months.',
        feats: [
          'Delivered in 3–7 days',
          'One focused deliverable',
          '2 rounds of revisions',
          'All source files included',
        ],
        cta: 'Get Started',
        featured: false,
      },
      {
        tag: 'RECOMMENDED',
        name: 'Full Project',
        desc: 'For businesses that need a complete solution — a full website, a design system, or an AI tool built end-to-end. This is where we do our best work.',
        feats: [
          'Complete end-to-end delivery',
          'Regular progress check-ins',
          "Unlimited revisions until you're happy",
          'Post-launch support included',
          'Full handover with documentation',
        ],
        cta: "Let's Build This",
        featured: true,
      },
      {
        tag: 'ENTERPRISE',
        name: 'Ongoing Partner',
        desc: 'For businesses that need a reliable team available every month — updates, new features, content, support, and strategy on a rolling basis.',
        feats: [
          'Dedicated hours each month',
          'Priority response always',
          'Strategy + execution together',
          'Flexible scope each month',
        ],
        cta: 'Talk to Us',
        featured: false,
      },
    ],
    monthly: [
      {
        tag: 'BASIC',
        name: 'Essentials',
        desc: 'Regular maintenance, content updates, and small improvements to keep your digital presence fresh and working. Great for solo founders.',
        feats: [
          '10 hours of work/month',
          'Priority email support',
          'Monthly progress report',
          'No long-term contract',
        ],
        cta: 'Start Monthly',
        featured: false,
      },
      {
        tag: 'RECOMMENDED',
        name: 'Growth Squad',
        desc: 'A dedicated mini-team working on your project every single month — development, design, and content all covered. This is where real growth happens.',
        feats: [
          '40 hours of work/month',
          'Developer + Designer included',
          'Weekly calls & updates',
          'Slack/WhatsApp communication',
          'Flexible priorities each month',
        ],
        cta: 'Get Your Squad',
        featured: true,
      },
      {
        tag: 'FULL SCALE',
        name: 'Total Partnership',
        desc: 'We become your outsourced tech and creative department. Everything from strategy to execution, handled every month without you having to manage it.',
        feats: [
          'Unlimited scope discussions',
          'Full team at your disposal',
          'Custom SLA & reporting',
          'Dedicated project manager',
        ],
        cta: 'Talk to Us',
        featured: false,
      },
    ],
  };

  const renderPlans = (type) => {
    const grid = document.getElementById('plansGrid');
    if (!grid) return;
    const data = plansData[type];
    grid.innerHTML = data
      .map(
        (plan) => `
      <article class="plan-card ${plan.featured ? 'plan-card--featured' : ''}" tabindex="0">
        ${plan.featured ? '<span class="plan-popular-ribbon">Most Chosen</span>' : ''}
        <div>
          <span class="plan-tag">${plan.tag}</span>
          <h3 class="plan-name">${plan.name}</h3>
          <p class="plan-desc">${plan.desc}</p>
        </div>
        <ul class="plan-feats">
          ${plan.feats.map((feat) => `<li>${feat}</li>`).join('')}
        </ul>
        <a href="#contact" class="atlas-btn ${plan.featured ? '' : 'atlas-btn--dark'} atlas-btn--full" data-rolling>
          <span data-rolling-text>${plan.cta}</span>
          <span class="atlas-btn__circle" aria-hidden="true">
            <span class="atlas-btn__arrow-track">
              <span class="atlas-btn__arrow-main">↗</span>
              <span class="atlas-btn__arrow-clone">↗</span>
            </span>
          </span>
        </a>
      </article>
    `
      )
      .join('');

    RollingLink.init(grid);
    bindSmoothScroll(grid);
  };

  if (togOne && togMonthly) {
    togOne.addEventListener('click', () => {
      togOne.classList.add('tog-active');
      togOne.setAttribute('aria-pressed', 'true');
      togMonthly.classList.remove('tog-active');
      togMonthly.setAttribute('aria-pressed', 'false');
      renderPlans('one');
    });

    togMonthly.addEventListener('click', () => {
      togMonthly.classList.add('tog-active');
      togMonthly.setAttribute('aria-pressed', 'true');
      togOne.classList.remove('tog-active');
      togOne.setAttribute('aria-pressed', 'false');
      renderPlans('monthly');
    });
  }

  /* ═══════════════════════════════════════════════════════════════
     CONTACT FORM (FormSubmit + Mailto Fallback)
  ═══════════════════════════════════════════════════════════════ */
  const contactForm = document.getElementById('contactForm');
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      const nameEl = document.getElementById('fname');
      const emailEl = document.getElementById('femail');
      const serviceEl = document.getElementById('fservice');
      const briefEl = document.getElementById('fbrief');

      if (!contactForm.checkValidity()) {
        e.preventDefault();
        contactForm.reportValidity();
        return;
      }

      const name = nameEl?.value || '';
      const email = emailEl?.value || '';
      const service = serviceEl?.value || '';
      const brief = briefEl?.value || '';
      const budgetEl = contactForm.querySelector('input[name="Budget"]:checked');
      const budget = budgetEl ? budgetEl.value : 'Not specified';

      const mailtoUrl = `mailto:duealigntechsolution@gmail.com?subject=${encodeURIComponent(
        `Project Inquiry from ${name} — DueAlign`
      )}&body=${encodeURIComponent(
        `Name: ${name}\nEmail: ${email}\nService: ${service}\nBudget: ${budget}\n\nProject Brief:\n${brief}`
      )}`;

      setTimeout(() => {
        window.location.href = mailtoUrl;
      }, 300);
    });
  }

  /* ═══════════════════════════════════════════════════════════════
     LEGAL MODAL
  ═══════════════════════════════════════════════════════════════ */
  const legalModal = document.getElementById('legalModal');
  const legalTitle = document.getElementById('legalModalTitle');
  const legalBody = document.getElementById('legalModalBody');
  const legalClose = document.getElementById('legalModalClose');

  const legalContent = {
    privacy: {
      title: 'Privacy Policy',
      paragraphs: [
        'DueAlign Studio collects only the information you voluntarily submit through our contact form or email (such as your name, email address, project brief, and optional budget range) solely to respond to your inquiry and scope potential project work.',
        'We do not sell, rent, or share your contact details with third parties for marketing. Inquiries submitted on this site are routed directly to duealigntechsolution@gmail.com.',
        'To request deletion of any inquiry correspondence, email duealigntechsolution@gmail.com.',
      ],
    },
    terms: {
      title: 'Terms of Use',
      paragraphs: [
        'Estimates generated by the Quick Project Estimator are indicative starting ranges intended for planning purposes; final timelines, deliverables, and pricing are confirmed in writing prior to project kickoff.',
        'All original code, custom design assets, and documentation agreed upon in a project scope are handed over upon project completion.',
        'For any questions regarding engagements or these terms, contact DueAlign Studio at duealigntechsolution@gmail.com.',
      ],
    },
  };

  const openLegal = (type) => {
    if (!legalModal || !legalTitle || !legalBody || !legalContent[type]) return;
    legalTitle.textContent = legalContent[type].title;
    legalBody.innerHTML = legalContent[type].paragraphs.map((p) => `<p>${p}</p>`).join('');
    legalModal.classList.add('is-open');
    legalModal.setAttribute('aria-hidden', 'false');
    if (legalClose) legalClose.focus();
  };

  const closeLegal = () => {
    if (!legalModal) return;
    legalModal.classList.remove('is-open');
    legalModal.setAttribute('aria-hidden', 'true');
  };

  document.querySelectorAll('[data-legal-open]').forEach((btn) => {
    btn.addEventListener('click', () => openLegal(btn.getAttribute('data-legal-open')));
  });

  if (legalClose) legalClose.addEventListener('click', closeLegal);
  if (legalModal) {
    legalModal.addEventListener('click', (e) => {
      if (e.target === legalModal) closeLegal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && legalModal.classList.contains('is-open')) closeLegal();
    });
  }
})();
