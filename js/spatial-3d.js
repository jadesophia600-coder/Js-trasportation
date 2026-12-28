/**
 * JS TRANSPORTATION — FALLEN-BREED-STYLE 3D SPATIAL DISPLAY, SHOWROOM INSPECTOR & HUD
 * Gives every clickable card, tile, and navigation link across all 9 pages:
 *  1. Interactive 3D perspective tilt + specular light tracking on hover/touch
 *  2. Fallen-Breed 3D Spatial Showroom Inspector Modal on card click (true CSS 3D orbit/tilt stage,
 *     extruded 3D slab depth, specular glare, segmented STATS bars & SPECIFICATIONS dossier)
 *  3. 3D perspective arrival animation when landing on any page + persistent bottom-right SOUND/LOCATION HUD
 */

const SOUND_KEY = 'js_spatial_sound_enabled';

function isSoundOn() {
  try {
    const v = localStorage.getItem(SOUND_KEY);
    return v === null ? true : v === '1';
  } catch {
    return true;
  }
}

function setSoundOn(val) {
  try {
    localStorage.setItem(SOUND_KEY, val ? '1' : '0');
  } catch {
    // ignore
  }
}

let sharedAudioCtx = null;

export function playSpatialClick(kind = 'open') {
  if (!isSoundOn()) return;
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedAudioCtx) sharedAudioCtx = new AudioCtx();
    if (sharedAudioCtx.state === 'suspended') sharedAudioCtx.resume();
    const ctx = sharedAudioCtx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (kind === 'nav') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(64, now + 0.16);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.075, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
    } else if (kind === 'close') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.09);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.045, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);
    } else {
      // Crisp spatial showroom open chime
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(480, now + 0.11);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    }
  } catch {
    // Audio optional
  }
}

export function initSpatial3D(activePageId = 'home') {
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Trigger smooth 3D spatial arrival when arriving from another internal page
  try {
    if (!reducedMotion && sessionStorage.getItem('js_nav_3d_arrive') === '1') {
      sessionStorage.removeItem('js_nav_3d_arrive');
      const main = document.getElementById('main-content');
      if (main) {
        main.classList.add('js-3d-arriving');
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            main.classList.add('is-arrived');
          });
        });
        setTimeout(() => {
          main.classList.remove('js-3d-arriving', 'is-arrived');
        }, 720);
      }
    }
  } catch {
    // ignore storage errors
  }

  injectBottomCornerHud(activePageId);
  const modalApi = injectSpatialModal();
  bindInteractive3DCards(modalApi, reducedMotion);
}

/* ==========================================================================
   PERSISTENT FALLEN-BREED BOTTOM-RIGHT CORNER HUD (SOUND + LOCATION)
   ========================================================================== */
function injectBottomCornerHud(activePageId) {
  if (document.getElementById('jsCornerHud')) return;

  const locationMap = {
    home: 'HOME',
    about: 'ABOUT',
    services: 'SERVICES',
    technology: 'TECHNOLOGY',
    drive: 'CAREERS',
    blog: 'DISPATCH',
    contact: 'CONTACT',
    quote: 'QUOTE',
    privacy: 'LEGAL',
  };
  const locLabel = locationMap[activePageId] || 'HOME';

  const hud = document.createElement('div');
  hud.id = 'jsCornerHud';
  hud.className = activePageId === 'home' ? 'js-corner-hud' : 'js-corner-hud is-visible';
  hud.innerHTML = `
    <button type="button" class="js-corner-hud__btn" id="jsCornerSound" aria-pressed="${isSoundOn()}">
      <span class="js-corner-hud__icon" aria-hidden="true">◉</span>
      <span id="jsCornerSoundText">SOUND: ${isSoundOn() ? 'ON' : 'OFF'}</span>
    </button>
    <a href="privacy.html" class="js-corner-hud__link" data-nav-transition>POLICIES</a>
    <div class="js-corner-hud__loc">LOCATION: <strong>${locLabel}</strong></div>
  `;
  document.body.appendChild(hud);

  if (activePageId === 'home') {
    const syncHud = () => {
      hud.classList.toggle('is-visible', (window.scrollY || 0) > 120);
    };
    window.addEventListener('scroll', syncHud, { passive: true });
    syncHud();
  }

  const soundBtn = document.getElementById('jsCornerSound');
  const soundText = document.getElementById('jsCornerSoundText');
  soundBtn?.addEventListener('click', () => {
    const next = !isSoundOn();
    setSoundOn(next);
    soundBtn.setAttribute('aria-pressed', String(next));
    if (soundText) soundText.textContent = next ? 'SOUND: ON' : 'SOUND: OFF';
    if (next) playSpatialClick('open');
  });
}

/* ==========================================================================
   FALLEN-BREED 3D SPATIAL SHOWROOM INSPECTOR MODAL
   ========================================================================== */
function injectSpatialModal() {
  let root = document.getElementById('jsSpatialModal');
  if (!root) {
    root = document.createElement('div');
    root.id = 'jsSpatialModal';
    root.className = 'js-spatial-modal';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-hidden', 'true');
    root.setAttribute('aria-labelledby', 'jsSpatialTitle');
    root.innerHTML = `
      <div class="js-spatial-modal__backdrop" id="jsSpatialBackdrop">
        <div class="js-spatial-modal__tunnel" aria-hidden="true"></div>
      </div>

      <div class="js-spatial-modal__shell">
        <!-- Fallen-Breed Top White Cinema Header Strip -->
        <div class="js-spatial-modal__topbar">
          <span class="js-spatial-modal__topbar-meta">JS TRANSPORTATION // 3D DISPLAY</span>
          <span class="js-spatial-modal__topbar-cat" id="jsSpatialTopCat">FREIGHT CAPABILITY</span>
          <button type="button" class="js-spatial-modal__close" id="jsSpatialClose" aria-label="Close 3D Display">
            <span>CLOSE</span>
            <span aria-hidden="true">&times;</span>
          </button>
        </div>

        <!-- 3-Column Fallen-Breed 3D Showroom Body -->
        <div class="js-spatial-modal__grid">
          <!-- Interactive 3D Stage -->
          <div class="js-spatial-stage" id="jsSpatialStage">
            <div class="js-spatial-stage__hint">DRAG OR MOVE TO ORBIT IN 3D</div>
            <div class="js-spatial-stage__scene">
              <div class="js-spatial-card3d" id="jsSpatialCard3D">
                <div class="js-spatial-card3d__face js-spatial-card3d__front">
                  <img id="jsSpatialImg" src="" alt="" />
                  <div class="js-spatial-card3d__graphic" id="jsSpatialGraphic"></div>
                  <div class="js-spatial-card3d__glare" id="jsSpatialGlare"></div>
                  <div class="js-spatial-card3d__float-tag" id="jsSpatialFloatTag">48-STATE ASSET CARRIER</div>
                </div>
                <div class="js-spatial-card3d__edge js-spatial-card3d__edge--right" aria-hidden="true"></div>
                <div class="js-spatial-card3d__edge js-spatial-card3d__edge--left" aria-hidden="true"></div>
                <div class="js-spatial-card3d__edge js-spatial-card3d__edge--bottom" aria-hidden="true"></div>
              </div>
              <div class="js-spatial-stage__shadow" aria-hidden="true"></div>
            </div>

            <div class="js-spatial-stage__controls">
              <button type="button" class="js-spatial-ctrl-btn" id="jsSpatialRotLeft" aria-label="Rotate Left">&lsaquo;</button>
              <button type="button" class="js-spatial-ctrl-btn js-spatial-ctrl-btn--wide is-active" id="jsSpatialAutoBtn">AUTO 3D</button>
              <button type="button" class="js-spatial-ctrl-btn" id="jsSpatialRotRight" aria-label="Rotate Right">&rsaquo;</button>
            </div>
          </div>

          <!-- Center Dossier Info -->
          <div class="js-spatial-dossier">
            <span class="js-spatial-badge" id="jsSpatialBadge">ASSET-BASED FREIGHT</span>
            <h2 class="js-spatial-title" id="jsSpatialTitle">JS TRANSPORTATION</h2>
            <p class="js-spatial-desc" id="jsSpatialDesc"></p>

            <div class="js-spatial-actions">
              <a href="quote.html" class="js-spatial-cta js-spatial-cta--primary" id="jsSpatialPrimaryCta" data-nav-transition>
                REQUEST A QUOTE &nearr;
              </a>
              <a href="services.html" class="js-spatial-cta js-spatial-cta--secondary" id="jsSpatialSecondaryCta" data-nav-transition>
                EXPLORE FULL DETAILS &rarr;
              </a>
            </div>

            <div class="js-spatial-footnote">
              USDOT 1721987 &middot; MC 633631 &middot; 24/7 Kansas City Dispatch:
              <a href="tel:+19134226657">(913) 422-6657</a>
            </div>
          </div>

          <!-- Right Fallen-Breed Segmented STATS & SPECIFICATIONS Column -->
          <aside class="js-spatial-stats">
            <div class="js-spatial-stats__head">
              <h3>STATS</h3>
              <div class="js-spatial-stats__avail">
                Availability: <span class="dot"></span> <strong>Active 48-State</strong>
              </div>
            </div>
            <div class="js-spatial-meters" id="jsSpatialMeters"></div>

            <div class="js-spatial-specs">
              <h4>SPECIFICATIONS</h4>
              <ul id="jsSpatialSpecs"></ul>
            </div>
          </aside>
        </div>
      </div>
    `;
    document.body.appendChild(root);
  }

  const backdrop = document.getElementById('jsSpatialBackdrop');
  const closeBtn = document.getElementById('jsSpatialClose');
  const stage = document.getElementById('jsSpatialStage');
  const card3d = document.getElementById('jsSpatialCard3D');
  const glare = document.getElementById('jsSpatialGlare');
  const autoBtn = document.getElementById('jsSpatialAutoBtn');
  const rotLeftBtn = document.getElementById('jsSpatialRotLeft');
  const rotRightBtn = document.getElementById('jsSpatialRotRight');

  let isOpen = false;
  let autoOrbit = true;
  let dragging = false;
  let dragStart = { x: 0, y: 0 };
  let targetRotX = 5;
  let targetRotY = -14;
  let curRotX = 5;
  let curRotY = -14;
  let rafId = null;
  let orbitPhase = 0;

  function renderOrbit() {
    if (!isOpen) return;
    rafId = requestAnimationFrame(renderOrbit);

    if (autoOrbit && !dragging) {
      orbitPhase += 0.018;
      targetRotY = Math.sin(orbitPhase) * 22;
      targetRotX = Math.cos(orbitPhase * 0.7) * 7 + 3;
    }

    curRotX += (targetRotX - curRotX) * 0.1;
    curRotY += (targetRotY - curRotY) * 0.1;

    if (card3d) {
      card3d.style.transform = `rotateX(${curRotX.toFixed(2)}deg) rotateY(${curRotY.toFixed(2)}deg) translateZ(18px)`;
    }
    if (glare) {
      const gx = 50 + (curRotY / 35) * 42;
      const gy = 50 - (curRotX / 25) * 42;
      glare.style.background = `radial-gradient(circle at ${gx.toFixed(1)}% ${gy.toFixed(1)}%, rgba(255,255,255,0.28) 0%, rgba(249,115,22,0.08) 32%, rgba(255,255,255,0) 68%)`;
    }
  }

  // Interactive pointer / touch 3D orbit inside stage
  stage?.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    dragging = true;
    autoOrbit = false;
    autoBtn?.classList.remove('is-active');
    dragStart = { x: e.clientX, y: e.clientY, rx: targetRotX, ry: targetRotY };
    stage.setPointerCapture?.(e.pointerId);
  });

  stage?.addEventListener('pointermove', (e) => {
    if (!isOpen) return;
    if (dragging) {
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      targetRotY = Math.max(-42, Math.min(42, dragStart.ry + dx * 0.34));
      targetRotX = Math.max(-26, Math.min(26, dragStart.rx - dy * 0.26));
    } else if (!autoOrbit && e.pointerType === 'mouse') {
      const rect = stage.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      targetRotY = nx * 36;
      targetRotX = -ny * 22;
    }
  });

  const endDrag = () => {
    dragging = false;
  };
  stage?.addEventListener('pointerup', endDrag);
  stage?.addEventListener('pointercancel', endDrag);

  autoBtn?.addEventListener('click', () => {
    autoOrbit = !autoOrbit;
    autoBtn.classList.toggle('is-active', autoOrbit);
    playSpatialClick('open');
  });

  rotLeftBtn?.addEventListener('click', () => {
    autoOrbit = false;
    autoBtn?.classList.remove('is-active');
    targetRotY = Math.max(-42, targetRotY - 18);
    playSpatialClick('open');
  });

  rotRightBtn?.addEventListener('click', () => {
    autoOrbit = false;
    autoBtn?.classList.remove('is-active');
    targetRotY = Math.min(42, targetRotY + 18);
    playSpatialClick('open');
  });

  function closeModal() {
    if (!isOpen) return;
    isOpen = false;
    if (rafId) cancelAnimationFrame(rafId);
    root.classList.remove('is-open');
    root.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('spatial-modal-open');
    playSpatialClick('close');
  }

  function openModal(item) {
    const imgEl = document.getElementById('jsSpatialImg');
    const graphicEl = document.getElementById('jsSpatialGraphic');
    const floatTag = document.getElementById('jsSpatialFloatTag');
    const topCat = document.getElementById('jsSpatialTopCat');
    const badge = document.getElementById('jsSpatialBadge');
    const title = document.getElementById('jsSpatialTitle');
    const desc = document.getElementById('jsSpatialDesc');
    const primaryCta = document.getElementById('jsSpatialPrimaryCta');
    const secondaryCta = document.getElementById('jsSpatialSecondaryCta');
    const metersEl = document.getElementById('jsSpatialMeters');
    const specsEl = document.getElementById('jsSpatialSpecs');

    if (topCat) topCat.textContent = item.category || 'JS TRANSPORTATION';
    if (badge) badge.textContent = item.badge || item.category || 'ASSET-BASED CARRIER';
    if (title) title.textContent = item.title || 'JS TRANSPORTATION';
    if (desc) desc.textContent = item.desc || 'Family-owned, asset-based freight carrier operating nationwide from Kansas City since 2008.';
    if (floatTag) floatTag.textContent = item.floatTag || '48-STATE ASSET FLEET';

    if (imgEl && graphicEl) {
      if (item.image) {
        imgEl.src = item.image;
        imgEl.alt = item.title || 'JS Transportation Showcase';
        imgEl.style.display = 'block';
        imgEl.style.objectFit = item.isLogo ? 'contain' : 'cover';
        imgEl.style.padding = item.isLogo ? '38px' : '0';
        imgEl.style.background = item.isLogo ? '#ffffff' : '#0b192c';
        graphicEl.style.display = 'none';
      } else {
        imgEl.style.display = 'none';
        graphicEl.style.display = 'flex';
        graphicEl.innerHTML = `
          <span class="js-spatial-graphic__kicker">${item.category || 'JS TELEMETRY'}</span>
          <strong class="js-spatial-graphic__hero">${item.heroMetric || item.title}</strong>
          <span class="js-spatial-graphic__sub">KANSAS CITY HQ &middot; 48 STATES &middot; EST. 2008</span>
        `;
      }
    }

    if (primaryCta) {
      primaryCta.href = item.primaryHref || 'quote.html';
      primaryCta.textContent = item.primaryLabel || 'REQUEST A QUOTE ↗';
    }
    if (secondaryCta) {
      if (item.secondaryHref) {
        secondaryCta.href = item.secondaryHref;
        secondaryCta.textContent = item.secondaryLabel || 'VIEW FULL PAGE →';
        secondaryCta.style.display = 'inline-flex';
      } else {
        secondaryCta.style.display = 'none';
      }
    }

    const stats = item.stats || [
      { label: 'Reliability', score: 5 },
      { label: '48-State Reach', score: 5 },
      { label: 'On-Time Rate', score: 5 },
      { label: 'Live Visibility', score: 5 },
      { label: 'Fleet Capacity', score: 4 },
    ];
    if (metersEl) {
      metersEl.innerHTML = stats
        .map((st) => {
          const bars = [1, 2, 3, 4, 5]
            .map((n) => `<span class="js-spatial-bar${n <= st.score ? ' is-filled' : ''}"></span>`)
            .join('');
          return `
            <div class="js-spatial-meter">
              <div class="js-spatial-meter__label">${st.label}</div>
              <div class="js-spatial-meter__bars">${bars}</div>
            </div>
          `;
        })
        .join('');
    }

    const specs = item.specs || [
      'Asset-based company fleet & 53\' trailers',
      '15-minute CTL GPS telemetry & instant POD',
      '98% on-time delivery nationwide',
      'In-house Kansas City maintenance shop',
      '24/7 direct dispatch — (913) 422-6657',
    ];
    if (specsEl) {
      specsEl.innerHTML = specs.map((s) => `<li>${s}</li>`).join('');
    }

    // Reset 3D orientation to dramatic hero angle
    autoOrbit = true;
    autoBtn?.classList.add('is-active');
    orbitPhase = 0.55;
    curRotX = 14;
    curRotY = -28;
    targetRotX = 6;
    targetRotY = -12;

    isOpen = true;
    root.classList.add('is-open');
    root.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('spatial-modal-open');
    playSpatialClick('open');

    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(renderOrbit);
  }

  closeBtn?.addEventListener('click', closeModal);
  backdrop?.addEventListener('click', closeModal);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) closeModal();
  });

  // Intercept links inside the modal to close cleanly before navigating with 3D warp
  root.querySelectorAll('a[data-nav-transition]').forEach((a) => {
    a.addEventListener('click', () => {
      isOpen = false;
      if (rafId) cancelAnimationFrame(rafId);
      root.classList.remove('is-open');
      document.documentElement.classList.remove('spatial-modal-open');
    });
  });

  return { openModal, closeModal };
}

/* ==========================================================================
   AUTO-BIND 3D TILT + CLICK-TO-3D-SHOWROOM ACROSS ALL SHOWCASE CARDS
   ========================================================================== */
function extractCardPayload(el) {
  const img = el.querySelector('img');
  const titleEl = el.querySelector('h2, h3, h4, .service-visual-card__title, .why-photo-tile__title, .stat-cell__label, strong');
  const descEl = el.querySelector('p, .service-visual-card__desc, .stat-cell__detail, blockquote');
  const linkEl = el.querySelector('a[href]');
  const statNum = el.querySelector('.stat-cell__number');
  const isPartner = el.classList.contains('partner-tile');
  const isIndustry = el.classList.contains('industry-tile');
  const isWhyPhoto = el.classList.contains('why-photo-tile');
  const isService = el.classList.contains('service-visual-card') || el.classList.contains('service-detail-card');
  const isDriver = el.classList.contains('path-card') || el.classList.contains('oo-card');
  const isBlog = el.classList.contains('blog-card');

  let category = 'JS TRANSPORTATION';
  let badge = 'ASSET-BASED CARRIER';
  let primaryHref = 'quote.html';
  let primaryLabel = 'REQUEST A QUOTE ↗';
  let secondaryHref = linkEl ? linkEl.getAttribute('href') : 'services.html';
  let secondaryLabel = linkEl ? `${(linkEl.textContent || 'EXPLORE').trim().replace(/[→↗]/g, '').trim()} →` : 'VIEW SERVICES →';
  let stats = [
    { label: 'Reliability', score: 5 },
    { label: '48-State Reach', score: 5 },
    { label: 'On-Time Rate', score: 5 },
    { label: 'Live Visibility', score: 5 },
    { label: 'Fleet Readiness', score: 5 },
  ];
  let specs = [
    'Owned 53\' dry van & temperature-controlled trailers',
    '15-minute live GPS tracking via CTL Dispatch',
    '98% verified on-time delivery performance',
    'Family-owned in Kansas City since 2008',
    'NMSDC Certified Minority Business Enterprise (MBE)',
  ];

  if (isService) {
    category = 'TRANSPORTATION SERVICE';
    badge = '48-STATE FREIGHT SOLUTION';
    specs = [
      'Dedicated asset-based trucks & 53\' trailers',
      'Direct Kansas City I-70 / I-35 central hub dispatch',
      'Instant digital POD, BOL & automated milestone alerts',
      'Zero broker handoffs — direct JS carrier accountability',
      'Custom contract, spot, and recurring lane pricing',
    ];
  } else if (isIndustry) {
    category = 'INDUSTRY VERTICAL';
    badge = 'SPECIALIZED SUPPLY CHAIN';
    secondaryHref = 'services.html';
    secondaryLabel = 'EXPLORE FREIGHT SERVICES →';
    specs = [
      'Proven Fortune 500 shipper compliance & SOPs',
      'Temperature-controlled (-10°F to +65°F) & dry van',
      'Drop & hook trailer pools for high-velocity DCs',
      'FDA / USDA food-grade & biotech freight handling',
      '24/7 Kansas City live operations oversight',
    ];
  } else if (isWhyPhoto) {
    category = 'WHY CHOOSE JS';
    badge = 'OPERATIONAL ADVANTAGE';
    secondaryHref = 'about.html';
    secondaryLabel = 'OUR STORY SINCE 2008 →';
  } else if (isDriver) {
    category = 'DRIVER CAREERS';
    badge = 'CDL-A OPPORTUNITIES';
    primaryHref = 'drive.html#apply';
    primaryLabel = 'APPLY TO DRIVE ↗';
    secondaryHref = 'drive.html';
    secondaryLabel = 'VIEW ALL DRIVER PATHS →';
    stats = [
      { label: 'Driver Retention', score: 5 },
      { label: 'Equipment Quality', score: 5 },
      { label: 'Home Time Balance', score: 5 },
      { label: 'Transparent Pay', score: 5 },
      { label: 'Dispatch Support', score: 5 },
    ];
    specs = [
      '90% driver retention — built by drivers, for drivers',
      'Late-model Peterbilt & Kenworth fleet',
      'In-house Kansas City maintenance & zero downtime focus',
      'Company Driver, Owner-Operator & Team CDL-A paths',
      'Fast-track recruiting: Text "DRIVE" to (913) 209-9946',
    ];
  } else if (isPartner) {
    category = 'TRUSTED SHIPPER PARTNER';
    badge = 'ENTERPRISE FREIGHT CLIENT';
    const alt = img ? img.getAttribute('alt') || 'Enterprise Partner' : 'Enterprise Partner';
    return {
      category,
      badge,
      title: alt,
      desc: `JS Transportation delivers reliable, high-visibility 48-state dry van, refrigerated, and dedicated truckload capacity trusted by industry leaders including ${alt}.`,
      image: img ? img.currentSrc || img.getAttribute('src') : '',
      isLogo: true,
      floatTag: 'VERIFIED ENTERPRISE PARTNER',
      primaryHref: 'quote.html',
      primaryLabel: 'SHIP WITH JS ↗',
      secondaryHref: 'about.html',
      secondaryLabel: 'ABOUT JS TRANSPORTATION →',
      stats,
      specs,
    };
  } else if (isBlog) {
    category = 'FREIGHT & CDL INSIGHTS';
    badge = 'DISPATCH JOURNAL';
    secondaryHref = 'blog.html';
    secondaryLabel = 'READ ALL ARTICLES →';
  }

  const title = (titleEl ? titleEl.textContent : el.getAttribute('aria-label') || 'JS Transportation').trim();
  const desc = descEl
    ? descEl.textContent.trim()
    : `Discover how JS Transportation delivers ${title} across 48 states with owned equipment, 98% on-time delivery, and live 15-minute CTL GPS visibility.`;

  return {
    category,
    badge,
    title,
    desc,
    heroMetric: statNum ? statNum.textContent.trim() : title,
    image: img ? img.currentSrc || img.getAttribute('src') : '',
    isLogo: false,
    floatTag: `${category} // 3D VIEW`,
    primaryHref,
    primaryLabel,
    secondaryHref,
    secondaryLabel,
    stats,
    specs,
  };
}

function bindInteractive3DCards(modalApi, reducedMotion) {
  const selectors = [
    '.service-visual-card',
    '.industry-tile',
    '.why-photo-tile',
    '.path-card',
    '.oo-card',
    '.partner-tile',
    '.blog-card',
    '.why-card',
    '.testimonial-card',
    '.stat-cell',
    '.service-detail-card',
    '.value-card',
  ];

  const cards = document.querySelectorAll(selectors.join(','));
  cards.forEach((card) => {
    if (card.dataset.spatialBound === '1') return;
    card.dataset.spatialBound = '1';
    card.classList.add('js-spatial-interactive');

    // Add crisp subtle 3D badge hint on visual cards
    if (
      card.classList.contains('service-visual-card') ||
      card.classList.contains('industry-tile') ||
      card.classList.contains('why-photo-tile')
    ) {
      const hint = document.createElement('span');
      hint.className = 'js-spatial-chip';
      hint.setAttribute('aria-hidden', 'true');
      hint.textContent = '3D VIEW';
      card.appendChild(hint);
    }

    // Subtle real-time 3D perspective tilt on desktop pointer hover
    if (!reducedMotion && window.matchMedia('(hover: hover)').matches) {
      card.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        const rect = card.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        const rx = (-ny * 7.5).toFixed(2);
        const ry = (nx * 9.5).toFixed(2);
        card.style.transform = `perspective(1000px) rotateX(${rx}deg) rotateY(${ry}deg) translateZ(8px)`;
      });
      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    }

    // Clicking anywhere on the card surface (outside a real link/button) opens the Fallen-Breed 3D Display!
    card.addEventListener('click', (e) => {
      // Allow actual navigation links & buttons inside cards to trigger their own 3D page warp
      if (e.target.closest('a, button, input, select, textarea, summary')) return;
      // Ignore partner carousel drag gestures
      if (card.closest('.partners-carousel.is-dragging')) return;

      e.preventDefault();
      const payload = extractCardPayload(card);
      modalApi.openModal(payload);
    });
  });
}
