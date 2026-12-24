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

  // 2. GSAP ScrollTrigger Animations
  if (gsap && ScrollTrigger && !reducedMotion) {
    gsap.registerPlugin(ScrollTrigger);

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

    // Scroll-controlled 3D semi-truck camera sweep across hero
    const heroEl = document.querySelector('.hero');
    if (heroEl && truckScene) {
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

    // Scroll reveal blocks (on mobile phones, keep full opacity so dynamic toolbars never leave sections faded!)
    const isMobileViewport = window.innerWidth <= 768;
    if (!isMobileViewport) {
      gsap.utils.toArray('.reveal-up').forEach((el) => {
        gsap.from(el, {
          y: 32,
          opacity: 0,
          duration: 0.8,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 90%',
            once: true,
          },
        });
      });
    }

    // Recalculate ScrollTrigger cleanly after intro dismissal, load, or phone orientation changes
    const refreshST = () => ScrollTrigger.refresh();
    window.addEventListener('js-intro-dismissed', refreshST);
    window.addEventListener('load', refreshST);
    window.addEventListener('orientationchange', () => setTimeout(refreshST, 250));

    // 3D Depth Parallax Layers on Story Visuals
    document.querySelectorAll('[data-parallax-depth]').forEach((el) => {
      const depth = parseFloat(el.getAttribute('data-parallax-depth')) || 30;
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

  // 3. Subtle Interactive 3D Perspective Tilt on Featured Visual Stages
  if (!reducedMotion && window.matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('[data-tilt-3d]').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(1100px) rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg)`;
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = 'perspective(1100px) rotateX(0deg) rotateY(0deg)';
      });
    });
  }

  // 4. Interactive Services Dossier Switcher (Home Page)
  initServicesDossier();

  // 5. Interactive Freight Visibility Document Switcher (Home & Technology)
  initDocumentSwitcher();

  // 6. Auto-Moving & User-Scrollable Full-Color Partner Logos Carousel
  initPartnersCarousel(reducedMotion);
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
