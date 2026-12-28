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

  // 6. Terminal × Fallen Breed Modular Freight OS & Live ROI Savings Calculator
  initTerminalFusionModules();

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

  const fmtUsd = (n) => `$ ${Math.round(n).toLocaleString('en-US')}`;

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

    totalEl.textContent = fmtUsd(totalSavings);
    if (pctEl) pctEl.textContent = `${pct}%`;
    if (rateBreakEl) rateBreakEl.textContent = fmtUsd(rateSavings);
    if (detentionBreakEl) detentionBreakEl.textContent = fmtUsd(detentionSavings);
    if (ontimeBreakEl) ontimeBreakEl.textContent = fmtUsd(ontimeSavings);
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
