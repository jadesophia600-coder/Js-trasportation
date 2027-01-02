/**
 * JS TRANSPORTATION — MOTION CHOREOGRAPHY (LENIS + GSAP SCROLLTRIGGER + 3D DEPTH)
 * Handles smooth scrolling, reveal transitions, animated tabular counters,
 * 3D perspective card tilt, interactive service dossier, and digital doc switcher.
 */

export function initMotion({ truckScene = null } = {}) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;

  // 1. Lenis Smooth Scrolling (desktop/pointer-fine devices, respectful of reduced motion)
  let lenis = null;
  if (!reducedMotion && window.Lenis && window.innerWidth >= 1024) {
    lenis = new window.Lenis({
      duration: 1.12,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    if (gsap && ScrollTrigger) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((time) => {
        lenis.raf(time * 1000);
      });
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (time) => {
        lenis.raf(time);
        requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);
    }
  }

  // 2. GSAP ScrollTrigger Animations (Desktop + Mobile Scroll-Driven Choreography)
  if (gsap && ScrollTrigger && !reducedMotion) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });

    const isMobileViewport = window.innerWidth <= 768;

    // Hero entrance choreography (never clips text at rest)
    const heroLines = document.querySelectorAll('.hero__title-line span');
    if (heroLines.length) {
      gsap.from(heroLines, {
        y: 22,
        opacity: 0,
        duration: 0.75,
        stagger: 0.1,
        ease: 'power3.out',
      });
    }

    // Crisp staggered entrance for Hero Key Metrics (100M+, 98%, 90%, 48)
    const heroMetrics = document.querySelectorAll('.hero-xray-stat');
    if (heroMetrics.length) {
      gsap.from(heroMetrics, {
        y: 16,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        delay: 0.25,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }

    // Word-by-Word Scroll-Scrubbed Illumination (Terminal Industries Signature — Reversible 1:1 with Thumb!)
    initScrollWordReveal(gsap);

    // Terminal-style Hero Scroll Curtain Effect (Desktop + Mobile 60fps GPU scrub)
    const heroEl = document.querySelector('.hero');
    if (heroEl) {
      const heroMedia = heroEl.querySelector('.hero__video, .hero__fallback');
      const heroContent = heroEl.querySelector('.hero__editorial');
      const heroFooter = heroEl.querySelector('.hero-xray-footer');

      if (heroMedia) {
        gsap.to(heroMedia, {
          scale: isMobileViewport ? 1.12 : 1.08,
          yPercent: isMobileViewport ? 8 : 6,
          ease: 'none',
          scrollTrigger: {
            trigger: heroEl,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      }
      if (heroContent) {
        gsap.to(heroContent, {
          y: isMobileViewport ? -36 : -48,
          opacity: 0.25,
          ease: 'none',
          scrollTrigger: {
            trigger: heroEl,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      }
      if (heroFooter) {
        gsap.to(heroFooter, {
          y: -18,
          opacity: 0.35,
          ease: 'none',
          scrollTrigger: {
            trigger: heroEl,
            start: 'top top',
            end: '75% top',
            scrub: true,
          },
        });
      }
      if (truckScene) {
        ScrollTrigger.create({
          trigger: heroEl,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
          onUpdate: (self) => {
            truckScene.setScrollProgress(self.progress);
          },
        });
      }
    }

    // Terminal-style Scroll-Driven Section & Card Choreography (Desktop + Mobile)
    const revealEls = gsap.utils.toArray('.reveal-up');
    if (isMobileViewport) {
      // 1. Clean progressive scroll-linked reveals (minimum opacity 0.25 so dynamic iOS bars never trap hidden blocks)
      revealEls.forEach((el) => {
        gsap.fromTo(
          el,
          { y: 26, opacity: 0.22 },
          {
            y: 0,
            opacity: 1,
            duration: 0.62,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: el,
              start: 'top 92%',
              once: true,
            },
          }
        );
      });

      // 2. SIGNATURE MOBILE SCROLL EFFECT: Sticky Stacking Card Decks (Services 01-06 & Drive Paths 01-03)
      // As the next card scrolls up over the pinned card, the previous card smoothly scales back & softens in depth!
      ['.services-cards-grid .service-visual-card', '.paths-grid .path-card'].forEach((selector) => {
        const deck = gsap.utils.toArray(selector);
        deck.forEach((card, idx) => {
          const nextCard = deck[idx + 1];
          if (!nextCard) return;
          gsap.to(card, {
            scale: 0.93,
            opacity: 0.62,
            y: -6,
            ease: 'none',
            scrollTrigger: {
              trigger: nextCard,
              start: 'top 82%',
              end: 'top 18%',
              scrub: true,
            },
          });
        });
      });

      // 3. Terminal-style Continuous Scroll-Illuminated Section Headings (reversible 1:1 with thumb scroll!)
      gsap.utils.toArray('.ti-section .t-display-xl, .ti-section .t-display-lg, .ti-split-headline, .partners-band__terminal-title').forEach((heading) => {
        gsap.fromTo(
          heading,
          { opacity: 0.24, y: 20 },
          {
            opacity: 1,
            y: 0,
            ease: 'none',
            scrollTrigger: {
              trigger: heading,
              start: 'top 95%',
              end: 'top 62%',
              scrub: 0.35,
            },
          }
        );
      });

      // 4. Notched Dark Console & ROI Panel Tactile Scale-Lock on Scroll
      gsap.utils.toArray('.ti-notched-dark, .ti-roi-panel, .ti-modular-stage, .why-visual-banner--video-bg').forEach((panel) => {
        gsap.fromTo(
          panel,
          { scale: 0.94, y: 26 },
          {
            scale: 1,
            y: 0,
            ease: 'none',
            scrollTrigger: {
              trigger: panel,
              start: 'top 96%',
              end: 'top 52%',
              scrub: 0.4,
            },
          }
        );
      });

      // 5. Stat Cells staggered subtle pop-in on scroll
      gsap.utils.toArray('.stat-cell').forEach((cell) => {
        gsap.fromTo(
          cell,
          { y: 18, opacity: 0.3 },
          {
            y: 0,
            opacity: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: cell,
              start: 'top 96%',
              end: 'top 72%',
              scrub: 0.3,
            },
          }
        );
      });
    } else {
      revealEls.forEach((el) => {
        gsap.from(el, {
          y: 32,
          opacity: 0,
          duration: 0.8,
          ease: 'power3.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: el,
            start: 'top 90%',
            once: true,
          },
        });
      });
    }

    // Subtle Scroll-Scrubbed Image Depth Parallax (Desktop + Mobile 60fps GPU)
    gsap.utils.toArray('.story-frame-main img, .ti-quote-band__bg, .why-photo-tile img').forEach((img) => {
      gsap.fromTo(
        img,
        { scale: 1.09, yPercent: -4 },
        {
          scale: 1.02,
          yPercent: 4,
          ease: 'none',
          scrollTrigger: {
            trigger: img.closest('section') || img,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        }
      );
    });

    // Recalculate ScrollTrigger cleanly after intro dismissal, load, or phone orientation changes
    const refreshST = () => ScrollTrigger.refresh();
    window.addEventListener('js-intro-dismissed', refreshST);
    window.addEventListener('load', refreshST);
    window.addEventListener('orientationchange', () => setTimeout(refreshST, 250));

    // 3D Depth Parallax Layers on Story Visuals
    document.querySelectorAll('[data-parallax-depth]').forEach((el) => {
      const rawDepth = parseFloat(el.getAttribute('data-parallax-depth')) || 30;
      const depth = isMobileViewport ? rawDepth * 0.55 : rawDepth;
      gsap.to(el, {
        y: -depth,
        ease: 'none',
        scrollTrigger: {
          trigger: el.closest('section') || el,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      });
    });

    // Animated Verified Company Statistics Counters
    document.querySelectorAll('[data-count-target]').forEach((el) => {
      const targetVal = parseFloat(el.getAttribute('data-count-target'));
      const suffix = el.getAttribute('data-count-suffix') || '';
      const counter = { val: 0 };

      ScrollTrigger.create({
        trigger: el,
        start: 'top 88%',
        once: true,
        onEnter: () => {
          gsap.to(counter, {
            val: targetVal,
            duration: 1.65,
            ease: 'power3.out',
            onUpdate: () => {
              el.innerHTML = `${Math.round(counter.val)}<span class="accent">${suffix}</span>`;
            },
          });
        },
      });
    });
  } else {
    // Immediate final state for counters when reduced motion or no GSAP
    document.querySelectorAll('[data-count-target]').forEach((el) => {
      const targetVal = el.getAttribute('data-count-target');
      const suffix = el.getAttribute('data-count-suffix') || '';
      el.innerHTML = `${targetVal}<span class="accent">${suffix}</span>`;
    });
  }

  // 3. Fleet Equipment & Corridor Showcase Switchers (Services & Technology pages)
  initFleetSpecSwitcher();
  initCorridorLaneSwitcher();

  // 4. Interactive Services Dossier Switcher (Home Page)
  initServicesDossier();

  // 5. Interactive Freight Visibility Document Switcher (Home & Technology)
  initDocumentSwitcher();

  // 6. Terminal × Fallen Breed Modular Freight OS & Live ROI Savings Calculator
  initTerminalFusionModules();

  // 6. Auto-Moving & User-Scrollable Full-Color Partner Logos Carousel
  initPartnersCarousel(reducedMotion);

  // 7. Mobile Swipe Carousel Live Counters & Progress Rails (01 / 06 · Swipe)
  initMobileSwipeTrackers();
}

/**
 * Word-by-Word Scroll-Scrubbed Illumination (Terminal Industries Signature)
 * Lights up each word smoothly from translucent slate/silver to crisp full opacity as you scroll.
 */
function initScrollWordReveal(gsap) {
  const targets = document.querySelectorAll('.ti-quote-band__text, #brand-story .story-copy__body p:first-child');
  targets.forEach((el) => {
    if (el.dataset.wordsSplit === '1') return;
    el.dataset.wordsSplit = '1';
    const raw = (el.textContent || '').trim();
    if (!raw) return;
    const words = raw.split(/\s+/);
    el.innerHTML = words.map((w) => `<span class="scroll-word">${w}</span>`).join(' ');
    const spans = el.querySelectorAll('.scroll-word');

    gsap.fromTo(
      spans,
      { opacity: 0.22 },
      {
        opacity: 1,
        stagger: 0.08,
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          start: 'top 86%',
          end: 'bottom 46%',
          scrub: 0.45,
        },
      }
    );
  });
}

/**
 * Mobile Horizontal Touch-Snap Carousel Progress HUD (01 / 06 + orange rail)
 */
function initMobileSwipeTrackers() {
  const configs = [
    { sel: '.industries-grid', itemSel: '.industry-tile', hint: 'Swipe industries' },
    { sel: '.ti-modular-tabs', itemSel: '.ti-mod-tab', hint: 'Swipe pillars' },
    { sel: '#latest-blog .blog-grid', itemSel: '.blog-card', hint: 'Swipe guides' },
  ];

  configs.forEach(({ sel, itemSel, hint }) => {
    const track = document.querySelector(sel);
    if (!track || track.dataset.swipeHud === '1') return;
    const items = [...track.querySelectorAll(itemSel)];
    if (items.length < 2) return;
    track.dataset.swipeHud = '1';

    const hud = document.createElement('div');
    hud.className = 'mobile-swipe-hud';
    hud.setAttribute('aria-hidden', 'true');
    const totalStr = String(items.length).padStart(2, '0');
    hud.innerHTML = `
      <span class="mobile-swipe-hud__count"><strong>01</strong> / ${totalStr}</span>
      <span class="mobile-swipe-hud__rail"><span class="mobile-swipe-hud__fill"></span></span>
      <span class="mobile-swipe-hud__hint">${hint} &rarr;</span>
    `;
    track.insertAdjacentElement('afterend', hud);

    const countStrong = hud.querySelector('strong');
    const fill = hud.querySelector('.mobile-swipe-hud__fill');

    const sync = () => {
      const maxScroll = Math.max(1, track.scrollWidth - track.clientWidth);
      const ratio = Math.min(1, Math.max(0, track.scrollLeft / maxScroll));
      const idx = Math.min(items.length, Math.max(1, Math.round(ratio * (items.length - 1)) + 1));
      if (countStrong) countStrong.textContent = String(idx).padStart(2, '0');
      if (fill) {
        const minPct = 1 / items.length;
        fill.style.transform = `scaleX(${(minPct + ratio * (1 - minPct)).toFixed(4)})`;
      }
    };

    let raf = 0;
    track.addEventListener(
      'scroll',
      () => {
        if (!raf) {
          raf = requestAnimationFrame(() => {
            raf = 0;
            sync();
          });
        }
      },
      { passive: true }
    );
    window.addEventListener('resize', sync);
    sync();
  });
}

function initFleetSpecSwitcher() {
  const tabs = document.querySelectorAll('[data-fleet-tab]');
  const img = document.getElementById('fleetSpecImg');
  const badge = document.getElementById('fleetSpecBadge');
  const title = document.getElementById('fleetSpecTitle');
  const desc = document.getElementById('fleetSpecDesc');
  const grid = document.getElementById('fleetSpecGrid');
  const cta = document.getElementById('fleetSpecCta');

  if (!tabs.length || !img || !title) return;

  const SPECS = {
    dryvan: {
      img: 'assets/images/real-truck-7.webp',
      alt: "JS Transportation 53-foot enclosed dry van tractor-trailer",
      badge: "53' Enclosed Dry Van",
      title: "53-Foot Air-Ride Dry Van Trailers",
      desc: "Weather-tight enclosed trailers engineered for retail distribution, electronics, paper goods, medical equipment, and general dry freight across all 48 states.",
      ctaHref: 'quote.html?service=dryvan',
      ctaLabel: 'Request Dry Van Capacity',
      items: [
        ['Dimensions', "53' L × 102\" W × 110\" H"],
        ['Max Payload', 'Up to 45,000 lbs'],
        ['Suspension', 'Air-Ride & Logistics Posts'],
        ['Active Pool', '75+ Owned Trailers'],
      ],
    },
    reefer: {
      img: 'assets/images/service-reefer.jpg',
      alt: 'JS Transportation refrigerated temperature-controlled reefer fleet',
      badge: 'Temperature Controlled · -10°F to +65°F',
      title: "53-Foot Refrigerated (Reefer) Units",
      desc: "Precision multi-temp cold-chain trailers with continuous thermal monitoring and audit logs built for FDA, USDA, food & beverage, pharma, and animal health freight.",
      ctaHref: 'quote.html?service=reefer',
      ctaLabel: 'Request Reefer Capacity',
      items: [
        ['Temp Range', '-10°F Frozen to +65°F'],
        ['Compliance', 'FDA, USDA & FSMA Ready'],
        ['Monitoring', 'Continuous Temp Telemetry'],
        ['Performance', '98% On-Time Cold Chain'],
      ],
    },
    tractors: {
      img: 'assets/images/real-truck-3.webp',
      alt: 'JS Transportation late-model Peterbilt Class-8 tractor unit #063',
      badge: 'Class-8 Power Units · 40+ Owned',
      title: 'Late-Model Sleeper Tractors',
      desc: "Company-owned Peterbilt and Kenworth tractors operated by experienced career drivers (90% retention) with live 15-minute GPS tracking and direct 24/7 dispatch.",
      ctaHref: 'quote.html?service=dedicated',
      ctaLabel: 'Request Dedicated Fleet',
      items: [
        ['Fleet Size', '40+ Owned Power Units'],
        ['Driver Retention', '90% Veteran Team'],
        ['Coverage', '48 Contiguous States'],
        ['Authority', 'USDOT 1721987 · MC 633631'],
      ],
    },
    maintenance: {
      img: 'assets/images/real-truck-5.webp',
      alt: 'JS Transportation Kansas City headquarters and in-house maintenance facility',
      badge: 'Edwardsville, KS Headquarters',
      title: 'In-House Maintenance & Terminal Yard',
      desc: "Every tractor and trailer is inspected and serviced by our own Kansas City mechanics before dispatch — minimizing roadside breakdowns and protecting your delivery windows.",
      ctaHref: 'contact.html',
      ctaLabel: 'Connect With KC Dispatch',
      items: [
        ['Location', '9327 Woodend Rd, Edwardsville, KS'],
        ['Preventive Care', 'In-House DOT Inspections'],
        ['Dispatch Hours', '24/7 Live Operations Desk'],
        ['Certification', 'NMSDC Certified MBE'],
      ],
    },
  };

  tabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      const data = SPECS[btn.dataset.fleetTab];
      if (!data) return;
      tabs.forEach((t) => {
        t.classList.remove('is-active');
        t.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('is-active');
      btn.setAttribute('aria-selected', 'true');

      img.style.opacity = '0.35';
      setTimeout(() => {
        img.src = data.img;
        img.alt = data.alt;
        img.style.opacity = '1';
      }, 110);

      if (badge) badge.textContent = data.badge;
      title.textContent = data.title;
      if (desc) desc.textContent = data.desc;
      if (cta) {
        cta.href = data.ctaHref;
        const span = cta.querySelector('span');
        if (span) span.textContent = data.ctaLabel;
        else cta.textContent = data.ctaLabel;
      }
      if (grid) {
        grid.innerHTML = data.items
          .map(([k, v]) => `<div class="fleet-spec-kv"><span>${k}</span><strong>${v}</strong></div>`)
          .join('');
      }
    });
  });
}

function initCorridorLaneSwitcher() {
  const tabs = document.querySelectorAll('[data-corridor-tab]');
  const routeEl = document.getElementById('corridorRoute');
  const transitEl = document.getElementById('corridorTransit');
  const cadenceEl = document.getElementById('corridorCadence');
  const detailEl = document.getElementById('corridorDetail');

  if (!tabs.length || !routeEl) return;

  const CORRIDORS = {
    northeast: {
      route: 'Kansas City, KS ↔ Hershey, PA & Northeast',
      transit: '36–48 Hours Direct FTL',
      cadence: 'Daily & Dedicated Lanes · 15-Min GPS',
      detail: 'Direct I-70 / I-76 corridor connecting Midwest production plants to Pennsylvania, New Jersey, and Northeast distribution centers with instant digital POD.',
    },
    midwest: {
      route: 'Kansas City ↔ Chicago, IL · Columbus, OH · Indianapolis',
      transit: 'Same-Day to Next-Day',
      cadence: 'High-Frequency Drop & Hook · 15-Min GPS',
      detail: 'Core regional Midwest lanes supporting food & beverage, retail replenishment, and manufacturing facilities with staged 53-foot trailer pools.',
    },
    southeast: {
      route: 'Kansas City ↔ Atlanta, GA · Nashville, TN · Charlotte, NC',
      transit: '24–36 Hours Direct FTL',
      cadence: 'Dry Van & Cold Chain (-10°F to +65°F)',
      detail: 'Temperature-controlled and enclosed dry van runs into major Southeast distribution hubs with continuous climate monitoring and proactive ETA alerts.',
    },
    nationwide: {
      route: 'Edwardsville, KS Hub ↔ All 48 Contiguous States',
      transit: 'Solo & Expedited Team Options',
      cadence: 'Asset-Based 3PL · 24/7 Dispatch',
      detail: 'Coast-to-coast OTR freight coverage dispatched directly from our Kansas City headquarters with zero brokered handoffs and full chain-of-custody transparency.',
    },
  };

  tabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      const data = CORRIDORS[btn.dataset.corridorTab];
      if (!data) return;
      tabs.forEach((t) => {
        t.classList.remove('is-active');
        t.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('is-active');
      btn.setAttribute('aria-selected', 'true');
      routeEl.textContent = data.route;
      if (transitEl) transitEl.textContent = data.transit;
      if (cadenceEl) cadenceEl.textContent = data.cadence;
      if (detailEl) detailEl.textContent = data.detail;
    });
  });
}

function initServicesDossier() {
  const rows = document.querySelectorAll('[data-service-row]');
  const img = document.getElementById('serviceStageImg');
  const tag = document.getElementById('serviceStageTag');
  const title = document.getElementById('serviceStageTitle');
  const desc = document.getElementById('serviceStageDesc');
  const specs = document.getElementById('serviceStageSpecs');
  const cta = document.getElementById('serviceStageCta');

  if (!rows.length || !img || !title) return;

  const activate = (row) => {
    rows.forEach((r) => r.classList.remove('is-active'));
    row.classList.add('is-active');

    img.style.opacity = '0.35';
    setTimeout(() => {
      img.src = row.dataset.img;
      img.alt = row.dataset.title;
      img.style.opacity = '1';
    }, 110);

    if (tag) tag.textContent = row.dataset.tag || '';
    title.textContent = row.dataset.title || '';
    if (desc) desc.textContent = row.dataset.desc || '';
    if (cta) cta.href = row.dataset.href || 'quote.html';
    if (specs) {
      const items = (row.dataset.specs || '').split('|').filter(Boolean);
      specs.innerHTML = items.map((s) => `<span class="spec-chip">${s}</span>`).join('');
    }
  };

  rows.forEach((row) => {
    row.addEventListener('mouseenter', () => {
      if (window.matchMedia('(hover: hover)').matches) activate(row);
    });
    row.addEventListener('click', () => {
      activate(row);
      if (window.innerWidth <= 1024) {
        const stage = document.querySelector('.service-stage');
        stage?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
    row.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        activate(row);
      }
    });
  });
}

function initDocumentSwitcher() {
  const tabs = document.querySelectorAll('[data-doc-tab]');
  const docTitle = document.getElementById('docCardTitle');
  const docId = document.getElementById('docCardId');
  const docBadge = document.getElementById('docCardBadge');
  const docList = document.getElementById('docCardKv');

  if (!tabs.length || !docTitle || !docList) return;

  const DOCS = {
    pod: {
      title: 'POD — Proof of Delivery',
      id: 'pod_1776795596434',
      badge: 'SIGNED & VERIFIED',
      rows: [
        ['Shipper / Load', 'Load #Hershey Load · Hershey Foods Corp'],
        ['Origin', 'Edwardsville, KS (Kansas City HQ)'],
        ['Destination', 'Hershey, PA'],
        ['Delivered', 'May 30, 2025 · 11:32 PM EST'],
        ['Bill of Lading', 'bol_jst_hershey_2025_001 · Verified'],
      ],
    },
    bol: {
      title: 'BOL — Bill of Lading',
      id: 'bol_jst_hershey_2025_001',
      badge: 'DIGITALLY ARCHIVED',
      rows: [
        ['Carrier Authority', 'JS Transportation · MC 633631'],
        ['Equipment', '53ft Enclosed Dry Van / Reefer'],
        ['Seal & Verification', 'Verified at Pick-Up'],
        ['GPS Sync Interval', 'Live Every 15 Minutes'],
        ['Chain of Custody', '100% Asset-Based Driver'],
      ],
    },
    rate: {
      title: 'Rate Confirmation & Updates',
      id: 'rc_jst_corridor_2025_048',
      badge: 'LOCKED & TRANSPARENT',
      rows: [
        ['Billing Clarity', 'Zero Hidden Broker Fees'],
        ['Pick-Up Alert', 'Automated Dispatch Ping'],
        ['In-Transit Updates', 'Predictive ETA Telemetry'],
        ['Dispatch Desk', '24/7 Direct Line (913) 422-6657'],
        ['Tracking Portal', 'CTL Dispatch Shareable Link'],
      ],
    },
  };

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const key = tab.dataset.docTab;
      const data = DOCS[key];
      if (!data) return;
      tabs.forEach((t) => t.classList.remove('is-active'));
      tab.classList.add('is-active');
      docTitle.textContent = data.title;
      if (docId) docId.textContent = data.id;
      if (docBadge) docBadge.textContent = data.badge;
      docList.innerHTML = data.rows
        .map(([k, v]) => `<div class="doc-kv"><span>${k}</span><strong>${v}</strong></div>`)
        .join('');
    });
  });
}

/**
 * Continuous auto-scrolling + user-scrollable (mouse drag & touch swipe) full-color partner logo strip
 */
function initPartnersCarousel(reducedMotion) {
  const scroller = document.getElementById('partnersCarousel');
  if (!scroller) return;

  let isPaused = false;
  let isDragging = false;
  let dragStartX = 0;
  let dragStartScroll = 0;
  let resumeTimer = null;

  const pauseBriefly = () => {
    isPaused = true;
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => {
      if (!isDragging) isPaused = false;
    }, 1600);
  };

  scroller.addEventListener('mouseenter', () => { isPaused = true; });
  scroller.addEventListener('mouseleave', () => {
    isDragging = false;
    scroller.classList.remove('is-dragging');
    isPaused = false;
  });

  // Desktop click-and-drag horizontal scroll
  scroller.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') {
      isPaused = true;
      clearTimeout(resumeTimer);
      return;
    }
    isDragging = true;
    isPaused = true;
    dragStartX = e.clientX;
    dragStartScroll = scroller.scrollLeft;
    scroller.classList.add('is-dragging');
    scroller.setPointerCapture?.(e.pointerId);
  });

  scroller.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartX;
    scroller.scrollLeft = dragStartScroll - dx;
  });

  const endDrag = () => {
    if (isDragging) {
      isDragging = false;
      scroller.classList.remove('is-dragging');
    }
    pauseBriefly();
  };
  scroller.addEventListener('pointerup', endDrag);
  scroller.addEventListener('pointercancel', endDrag);
  scroller.addEventListener('touchstart', () => { isPaused = true; clearTimeout(resumeTimer); }, { passive: true });
  scroller.addEventListener('touchend', pauseBriefly, { passive: true });
  scroller.addEventListener('wheel', pauseBriefly, { passive: true });

  // Seamless infinite wrap + smooth auto-motion
  let lastTs = performance.now();
  const speedPxPerSec = 52;

  function step(now) {
    const dt = Math.min((now - lastTs) / 1000, 0.05);
    lastTs = now;
    const half = scroller.scrollWidth / 2;

    if (half > 0) {
      if (!reducedMotion && !isPaused && !isDragging) {
        scroller.scrollLeft += speedPxPerSec * dt;
      }
      if (scroller.scrollLeft >= half) {
        scroller.scrollLeft -= half;
      } else if (scroller.scrollLeft <= 0 && isDragging) {
        scroller.scrollLeft += half;
      }
    }
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

/**
 * TERMINAL INDUSTRIES × FALLEN BREED FUSION:
 * 1. Interactive 4-Pillar Modular Freight OS Switcher + 3D Corridor Launch
 * 2. Live Real-Time Freight & Lane ROI Savings Calculator with custom audit form
 */
function initTerminalFusionModules() {
  // --- A. Modular Freight OS Switcher ---
  const modTabs = document.querySelectorAll('.ti-mod-tab');
  const modImg = document.getElementById('tiModImg');
  const modHud = document.getElementById('tiModHud');
  const modMetric = document.getElementById('tiModMetric');
  const modCode = document.getElementById('tiModCode');
  const modTitle = document.getElementById('tiModTitle');
  const modDesc = document.getElementById('tiModDesc');
  const launch3DBtn = document.getElementById('tiLaunch3DBtn');

  if (modTabs.length && modImg && modTitle) {
    modTabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        modTabs.forEach((t) => {
          t.classList.remove('is-active');
          t.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('is-active');
        btn.setAttribute('aria-selected', 'true');

        modImg.style.opacity = '0.3';
        setTimeout(() => {
          modImg.src = btn.dataset.modImg || modImg.src;
          modImg.alt = btn.dataset.modTitle || 'JS Freight OS Module';
          modImg.style.opacity = '1';
        }, 120);

        if (modHud) modHud.textContent = btn.dataset.modHud || '';
        if (modMetric) modMetric.textContent = btn.dataset.modMetric || '';
        if (modCode) modCode.textContent = btn.dataset.modCode || '';
        modTitle.textContent = btn.dataset.modTitle || '';
        if (modDesc) modDesc.textContent = btn.dataset.modDesc || '';
      });
    });

    // Bridge straight into the Fallen-Breed 3D Corridor Showroom on click!
    launch3DBtn?.addEventListener('click', () => {
      const showroomTrigger = document.getElementById('jsCornerShowroom');
      if (showroomTrigger) {
        showroomTrigger.click();
      } else {
        const firstCard = document.querySelector('.service-visual-card h3');
        firstCard?.click();
      }
    });
  }

  // --- B. Interactive Freight & Lane ROI Savings Calculator ---
  const loadsEl = document.getElementById('roiLoads');
  const milesEl = document.getElementById('roiMiles');
  const weeksEl = document.getElementById('roiWeeks');
  const dwellEl = document.getElementById('roiDwell');
  const riskEl = document.getElementById('roiRisk');
  const riskLabel = document.getElementById('roiRiskLabel');
  const modeBtns = document.querySelectorAll('.ti-mode-pill');

  const totalEl = document.getElementById('roiTotalSavings');
  const pctEl = document.getElementById('roiSavingsPct');
  const rateBreakEl = document.getElementById('roiBreakRate');
  const detentionBreakEl = document.getElementById('roiBreakDetention');
  const ontimeBreakEl = document.getElementById('roiBreakOntime');

  if (!loadsEl || !milesEl || !totalEl) return;

  let activeRate = 2.65;
  let activeMode = 'dryvan';

  const fmtUsd = (n) => `$${Math.round(n).toLocaleString('en-US')}`;

  // Smooth fintech-style odometer animation when slider/inputs change
  const currentVals = { total: 0, pct: 0, rate: 0, detention: 0, ontime: 0 };
  let roiAnimRaf = 0;
  let firstCalc = true;

  function renderVals(v) {
    totalEl.textContent = fmtUsd(v.total);
    if (pctEl) pctEl.textContent = `${Math.round(v.pct)}%`;
    if (rateBreakEl) rateBreakEl.textContent = fmtUsd(v.rate);
    if (detentionBreakEl) detentionBreakEl.textContent = fmtUsd(v.detention);
    if (ontimeBreakEl) ontimeBreakEl.textContent = fmtUsd(v.ontime);
  }

  function animateTo(target) {
    if (firstCalc || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      firstCalc = false;
      Object.assign(currentVals, target);
      renderVals(currentVals);
      return;
    }
    if (roiAnimRaf) cancelAnimationFrame(roiAnimRaf);
    const start = { ...currentVals };
    const t0 = performance.now();
    const dur = 280;
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const ease = 1 - Math.pow(1 - p, 3);
      currentVals.total = start.total + (target.total - start.total) * ease;
      currentVals.pct = start.pct + (target.pct - start.pct) * ease;
      currentVals.rate = start.rate + (target.rate - start.rate) * ease;
      currentVals.detention = start.detention + (target.detention - start.detention) * ease;
      currentVals.ontime = start.ontime + (target.ontime - start.ontime) * ease;
      renderVals(currentVals);
      if (p < 1) {
        roiAnimRaf = requestAnimationFrame(step);
      } else {
        Object.assign(currentVals, target);
        renderVals(currentVals);
      }
    };
    roiAnimRaf = requestAnimationFrame(step);
  }

  function recalcRoi() {
    const loads = Math.max(1, Math.min(2000, Number(loadsEl.value) || 1));
    const miles = Math.max(50, Math.min(5000, Number(milesEl.value) || 50));
    const weeks = Math.max(1, Math.min(52, Number(weeksEl?.value) || 50));
    const dwell = Math.max(0, Math.min(24, Number(dwellEl?.value) || 0));
    const risk = Math.max(1, Math.min(10, Number(riskEl?.value) || 6));

    const riskText = risk <= 3 ? 'LOW' : risk <= 6 ? 'MEDIUM' : risk <= 8 ? 'MODERATE-HIGH' : 'CRITICAL';
    if (riskLabel) riskLabel.textContent = `${risk} · ${riskText}`;

    const annualLoads = loads * weeks;
    const annualSpend = annualLoads * miles * activeRate;

    // 1. Direct Asset-Based Rate Advantage (eliminates typical 8–14% third-party broker margin)
    const ratePct = 0.065 + risk * 0.0075;
    const rateSavings = annualSpend * ratePct;

    // 2. Drop & Hook & Detention Avoidance ($75/hr typical detention × reduced dwell efficiency)
    const modeBoost = activeMode === 'drophook' ? 0.78 : activeMode === 'reefer' ? 0.65 : 0.58;
    const detentionSavings = annualLoads * dwell * 75 * modeBoost * (0.7 + risk * 0.05);

    // 3. 98% On-Time Compliance & Chargeback Avoidance
    const ontimeSavings = annualLoads * (42 + risk * 14);

    const totalSavings = rateSavings + detentionSavings + ontimeSavings;
    const pct = Math.min(34, Math.max(8, Math.round((totalSavings / Math.max(1, annualSpend)) * 100)));

    animateTo({
      total: totalSavings,
      pct,
      rate: rateSavings,
      detention: detentionSavings,
      ontime: ontimeSavings,
    });
  }

  [loadsEl, milesEl, weeksEl, dwellEl, riskEl].forEach((inp) => {
    inp?.addEventListener('input', recalcRoi);
  });

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      modeBtns.forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      activeRate = Number(btn.dataset.rate) || 2.65;
      activeMode = btn.dataset.roiMode || 'dryvan';
      recalcRoi();
    });
  });

  recalcRoi();

  // Custom ROI Lead Capture Form
  const leadForm = document.getElementById('roiLeadForm');
  const leadEmail = document.getElementById('roiWorkEmail');
  const leadMsg = document.getElementById('roiLeadMsg');
  leadForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = (leadEmail?.value || '').trim();
    if (!email) return;
    if (leadMsg) {
      leadMsg.innerHTML = `ROI snapshot (${totalEl.textContent}/yr est.) queued for <strong>${email}</strong>. Our KC pricing desk will respond same day — or call <a href="tel:+19134226657">(913) 422-6657</a>.`;
    }
    if (leadEmail) leadEmail.value = '';
  });
}
