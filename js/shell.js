/**
 * JS TRANSPORTATION — SHARED HUD SHELL, MOBILE DRAWER, TRANSITIONS & FOOTER
 * Translates Fallen Breed's floating 3-column tactical HUD & frosted mobile drawer
 * into JS Transportation's obsidian / crimson / chrome freight identity.
 */

import { JS_CONFIG } from './config.js';
import { initSpatial3D, playSpatialClick } from './spatial-3d.js';

export function getJsLogoSvg(className = 'hud-logo-svg') {
  return `
    <svg class="${className}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <polygon points="32,3 58,18 58,46 32,61 6,46 6,18" fill="#0b192c" stroke="#EA580C" stroke-width="2.5"/>
      <path d="M13 22.5L29 13.5V49.5L13 40.5V31.5L21 36V23.5L13 28V22.5Z" fill="#FFFFFF"/>
      <path d="M35 13.5L51 22.5V29L42 24V28.5L51 33.5V41.5L35 50.5V44L44 39V34.5L35 29.5V13.5Z" fill="#EA580C"/>
    </svg>
  `;
}

export function initShell(activePageId = 'home') {
  const activeRoute =
    JS_CONFIG.nav.find((n) => n.id === activePageId) ||
    (activePageId === 'quote'
      ? { id: 'quote', label: 'Request a Quote', hudName: 'Capacity · Quote Desk' }
      : activePageId === 'privacy'
        ? { id: 'privacy', label: 'Privacy & Terms', hudName: 'Legal · Privacy & Terms' }
        : JS_CONFIG.nav[0]);

  if (!document.querySelector('link[rel="icon"]')) {
    const fav = document.createElement('link');
    fav.rel = 'icon';
    fav.type = 'image/jpeg';
    fav.href = 'assets/images/favicon.jpg';
    document.head.appendChild(fav);
  }

  injectSkipAndGrain();
  injectHeader(activePageId, activeRoute);
  injectMobileDrawer(activePageId);
  injectFooter();
  injectPageTransitionOverlay();
  if (activePageId === 'home') injectChapterRail();
  bindShellInteractions(activeRoute);
  initSpatial3D(activePageId);
}

function injectSkipAndGrain() {
  if (!document.querySelector('.skip-link')) {
    const skip = document.createElement('a');
    skip.href = '#main-content';
    skip.className = 'skip-link';
    skip.textContent = 'Skip to main content';
    document.body.prepend(skip);
  }
  if (!document.querySelector('.film-grain')) {
    const grain = document.createElement('div');
    grain.className = 'film-grain';
    grain.setAttribute('aria-hidden', 'true');
    document.body.appendChild(grain);
  }
}

function injectHeader(activePageId, activeRoute) {
  const target = document.getElementById('site-header');
  if (!target) return;

  const navLinksHtml = JS_CONFIG.nav
    .map((item) => {
      const isActive = item.id === activePageId ? ' is-active' : '';
      const ariaCurrent = item.id === activePageId ? ' aria-current="page"' : '';
      return `
        <a href="${item.href}" class="hud-nav__link${isActive}" data-hud-preview="${item.hudName}" data-nav-transition${ariaCurrent}>
          <span class="hud-nav__labels">
            <span class="hud-nav__label">${item.label}</span>
            <span class="hud-nav__label" aria-hidden="true">${item.label}</span>
          </span>
        </a>
      `;
    })
    .join('');

  target.className = 'hud-header';
  target.setAttribute('role', 'banner');
  target.innerHTML = `
    <div class="hud-header__inner">
      <div class="hud-brand-cluster">
        <a href="index.html" class="hud-logo-link" aria-label="JS Transportation Home" data-nav-transition>
          ${getJsLogoSvg('hud-logo-svg')}
          <span class="hud-logo-wordmark">
            <strong>JS TRANS</strong>
            <span>EST. 2008 · KC METRO</span>
          </span>
        </a>
        <div class="hud-location" id="hudLocation" aria-live="polite">
          <span class="hud-location__dot" aria-hidden="true"></span>
          <span class="hud-location__stack">
            <span class="hud-location__text hud-location__text--current">${activeRoute.hudName}</span>
            <span class="hud-location__text hud-location__text--preview" id="hudLocationPreview">${activeRoute.hudName}</span>
          </span>
        </div>
      </div>

      <nav class="hud-nav" aria-label="Primary Navigation">
        ${navLinksHtml}
      </nav>

      <div class="hud-utility">
        <a href="${JS_CONFIG.company.contact.phoneHref}" class="hud-dispatch-pill" title="24/7 Dispatch & Recruiting">
          <span class="hud-dispatch-pill__pulse" aria-hidden="true"></span>
          <span>24/7 · ${JS_CONFIG.company.contact.phoneDisplay}</span>
        </a>
        <a href="quote.html" class="hud-quote-btn${activePageId === 'quote' ? ' is-active' : ''}" data-hud-preview="Capacity · Quote Desk" data-nav-transition>
          <span>Request a Quote</span>
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
            <path d="M2 10L10 2M10 2H4M10 2V8" stroke="currentColor" stroke-width="1.5"/>
          </svg>
        </a>
      </div>

      <div class="hud-mobile-actions">
        <a href="quote.html" class="hud-mobile-call" data-nav-transition>Get a Quote</a>
        <button
          type="button"
          class="hud-mobile-toggle"
          id="mobileDrawerToggle"
          aria-expanded="false"
          aria-controls="mobileDrawerPanel"
          aria-label="Open navigation menu"
        >
          <span></span>
          <span></span>
          <span></span>
        </button>
      </div>
      <div class="hud-scroll-progress" id="hudScrollProgress" aria-hidden="true"></div>
    </div>
  `;
}

function injectMobileDrawer(activePageId) {
  if (document.getElementById('mobileDrawerPanel')) return;

  const allItems = [
    ...JS_CONFIG.nav,
    { id: 'quote', label: 'Request a Quote', href: 'quote.html', accent: true },
  ];

  const linksHtml = allItems
    .map((item, idx) => {
      const num = String(idx + 1).padStart(2, '0');
      const cls = [
        'mobile-drawer__link',
        item.id === activePageId ? 'is-active' : '',
        item.accent ? 'mobile-drawer__link--accent' : '',
      ]
        .filter(Boolean)
        .join(' ');
      return `
        <a href="${item.href}" class="${cls}" data-nav-transition>
          <span>${item.label}</span>
          <span class="num">/ ${num}</span>
        </a>
      `;
    })
    .join('');

  const wrapper = document.createElement('div');
  wrapper.innerHTML = `
    <div class="mobile-drawer-backdrop" id="mobileDrawerBackdrop" aria-hidden="true"></div>
    <aside class="mobile-drawer" id="mobileDrawerPanel" aria-label="Mobile Navigation" aria-hidden="true">
      <nav class="mobile-drawer__nav">${linksHtml}</nav>
      <div class="mobile-drawer__footer">
        <div>24/7 DISPATCH: <a href="${JS_CONFIG.company.contact.phoneHref}" style="color:#fff">${JS_CONFIG.company.contact.phoneDisplay}</a></div>
        <div>TEXT "DRIVE": <a href="${JS_CONFIG.company.contact.recruitSmsHref}" style="color:#fff">${JS_CONFIG.company.contact.recruitSmsDisplay}</a></div>
        <div>EMAIL: <a href="${JS_CONFIG.company.contact.emailHref}" style="color:#fff">${JS_CONFIG.company.contact.email}</a></div>
        <div>HQ: ${JS_CONFIG.company.headquarters.street}, ${JS_CONFIG.company.headquarters.cityStateZip}</div>
        <div>USDOT ${JS_CONFIG.company.authority.usdot} · MC ${JS_CONFIG.company.authority.mc}</div>
      </div>
    </aside>
    <button type="button" class="mobile-drawer__close" id="mobileDrawerClose" aria-label="Close navigation menu">&times;</button>
  `;
  document.body.appendChild(wrapper);
}

function injectMobileQuickbar(activePageId) {
  if (document.getElementById('mobileQuickbar')) return;
  const c = JS_CONFIG.company.contact;
  const bar = document.createElement('nav');
  bar.id = 'mobileQuickbar';
  bar.className = 'mobile-quickbar';
  bar.setAttribute('aria-label', 'Quick Mobile Actions');
  bar.innerHTML = `
    <a href="${c.phoneHref}" class="mobile-quickbar__btn">
      <span>Call 24/7</span>
    </a>
    <a href="quote.html" class="mobile-quickbar__btn mobile-quickbar__btn--primary" data-nav-transition>
      <span>${activePageId === 'quote' ? 'Capacity Desk' : 'Request Quote'}</span>
    </a>
    <a href="${activePageId === 'drive' ? c.recruitSmsHref : 'drive.html'}" class="mobile-quickbar__btn" ${activePageId === 'drive' ? '' : 'data-nav-transition'}>
      <span>${activePageId === 'drive' ? 'Text DRIVE' : 'Drive With JS'}</span>
    </a>
  `;
  document.body.appendChild(bar);
}

function injectFooter() {
  const target = document.getElementById('site-footer');
  if (!target) return;

  const c = JS_CONFIG.company;
  target.className = 'site-footer';
  target.setAttribute('role', 'contentinfo');
  target.innerHTML = `
    <div class="container">
      <div class="site-footer__top">
        <div>
          <a href="index.html" style="display:inline-flex;align-items:center;gap:12px;" data-nav-transition>
            ${getJsLogoSvg('hud-logo-svg')}
            <span class="hud-logo-wordmark">
              <strong style="font-size:1.55rem">JS TRANSPORTATION</strong>
              <span>VISIBILITY · RELIABILITY · TRUST</span>
            </span>
          </a>
          <p class="footer-brand__desc">
            Family-owned and operated asset-based carrier &amp; 3PL headquartered in the Kansas City metro.
            Built by drivers, proven by 100M+ miles across 48 states since 2008.
          </p>
          <div class="footer-badges">
            <span class="footer-authority-tag">USDOT ${c.authority.usdot} · MC ${c.authority.mc}</span>
            <span class="footer-mbe-pill">
              <img src="assets/images/mbe-certification.png" alt="NMSDC Minority Business Enterprise Certified" loading="lazy" width="24" height="24" />
              <span>NMSDC MBE Certified</span>
            </span>
          </div>
        </div>

        <div>
          <h3 class="footer-col__title">Navigation</h3>
          <ul class="footer-links">
            <li><a href="index.html" data-nav-transition>Home</a></li>
            <li><a href="about.html" data-nav-transition>About Us</a></li>
            <li><a href="services.html" data-nav-transition>Transportation Services</a></li>
            <li><a href="technology.html" data-nav-transition>Technology &amp; Visibility</a></li>
            <li><a href="drive.html" data-nav-transition>Drive With Us</a></li>
            <li><a href="drive.html#owner-operators" data-nav-transition>Owner Operators</a></li>
            <li><a href="blog.html" data-nav-transition>Freight &amp; CDL Blog</a></li>
            <li><a href="contact.html" data-nav-transition>Contact</a></li>
            <li><a href="quote.html" data-nav-transition>Request a Quote</a></li>
          </ul>
        </div>

        <div>
          <h3 class="footer-col__title">Core Freight</h3>
          <ul class="footer-links">
            <li><a href="services.html#dry-van" data-nav-transition>Dry Van Freight</a></li>
            <li><a href="services.html#refrigerated" data-nav-transition>Refrigerated (Reefer)</a></li>
            <li><a href="services.html#ftl" data-nav-transition>Full Truckload (FTL)</a></li>
            <li><a href="services.html#drop-hook" data-nav-transition>Drop &amp; Hook Programs</a></li>
            <li><a href="services.html#dedicated" data-nav-transition>Dedicated Lanes</a></li>
            <li><a href="services.html#nationwide" data-nav-transition>Nationwide 48-State 3PL</a></li>
          </ul>
        </div>

        <div>
          <h3 class="footer-col__title">24/7 Dispatch &amp; HQ</h3>
          <ul class="footer-contact-list">
            <li class="footer-contact-item">
              <span>Main Dispatch &amp; Office</span>
              <a href="${c.contact.phoneHref}">${c.contact.phoneDisplay}</a>
            </li>
            <li class="footer-contact-item">
              <span>Fast Driver Recruiting (Text "DRIVE")</span>
              <a href="${c.contact.recruitSmsHref}">${c.contact.recruitSmsDisplay}</a>
            </li>
            <li class="footer-contact-item">
              <span>Freight &amp; General Inquiries</span>
              <a href="${c.contact.emailHref}">${c.contact.email}</a>
            </li>
            <li class="footer-contact-item">
              <span>Kansas City Headquarters</span>
              <a href="${c.headquarters.mapsUrl}" target="_blank" rel="noopener noreferrer">
                ${c.headquarters.street}, ${c.headquarters.cityStateZip}
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div class="site-footer__wordmark" aria-hidden="true">
        <div class="site-footer__wordmark-text">JS TRANSPORTATION</div>
      </div>

      <div class="site-footer__bottom">
        <div>
          &copy; ${new Date().getFullYear()} ${c.legalName || c.name} (jstranskc.com) · All Rights Reserved ·
          <a href="${c.privacyUrl}" data-nav-transition style="text-decoration:underline;color:#d8dce3">Privacy Policy &amp; Terms</a>
        </div>
        <div class="footer-social">
          <a href="${c.social.facebook}" target="_blank" rel="noopener noreferrer">Facebook</a>
          <a href="${c.social.linkedin}" target="_blank" rel="noopener noreferrer">LinkedIn</a>
          <a href="${c.headquarters.mapsUrl}" target="_blank" rel="noopener noreferrer">Directions</a>
        </div>
      </div>
    </div>
  `;
}

function injectPageTransitionOverlay() {
  if (document.getElementById('jsPageTransition')) return;
  const el = document.createElement('div');
  el.id = 'jsPageTransition';
  el.className = 'js-page-transition';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `
    ${getJsLogoSvg('hud-logo-svg')}
    <div class="js-page-transition__label" id="jsPageTransitionLabel">JS Transportation</div>
    <div class="js-page-transition__rail"><div class="js-page-transition__bar" id="jsPageTransitionBar"></div></div>
  `;
  document.body.appendChild(el);
}

function injectChapterRail() {
  if (document.getElementById('fbChapterRail')) return;
  const chapters = [
    { id: 'heroSection', label: '01 · Overview' },
    { id: 'brand-story', label: '02 · Story' },
    { id: 'company-stats', label: '03 · Proof' },
    { id: 'services-overview', label: '04 · Services' },
    { id: 'technology-visibility', label: '05 · Visibility' },
    { id: 'freight-os-platform', label: '06 · ROI & Platform' },
    { id: 'drive-with-js', label: '07 · Drive With JS' },
    { id: 'latest-blog', label: '08 · Insights' },
  ].filter((c) => document.getElementById(c.id));

  if (chapters.length < 3) return;

  const rail = document.createElement('nav');
  rail.id = 'fbChapterRail';
  rail.className = 'fb-chapter-rail';
  rail.setAttribute('aria-label', 'Page Chapters');
  rail.innerHTML = chapters
    .map(
      (c, i) => `
      <button type="button" class="fb-chapter-rail__item${i === 0 ? ' is-active' : ''}" data-chapter-target="${c.id}" aria-label="${c.label}">
        <span class="fb-chapter-rail__label">${c.label}</span>
        <span class="fb-chapter-rail__dot" aria-hidden="true"></span>
      </button>
    `
    )
    .join('');
  document.body.appendChild(rail);

  const items = [...rail.querySelectorAll('[data-chapter-target]')];
  items.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.chapterTarget);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  const syncActive = () => {
    const mid = window.scrollY + window.innerHeight * 0.38;
    let activeId = chapters[0].id;
    for (const c of chapters) {
      const el = document.getElementById(c.id);
      if (el && el.offsetTop <= mid) activeId = c.id;
    }
    items.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.chapterTarget === activeId);
    });
  };
  window.addEventListener('scroll', syncActive, { passive: true });
  syncActive();
}

function bindShellInteractions() {
  const header = document.getElementById('site-header');
  const hudLoc = document.getElementById('hudLocation');
  const hudPreview = document.getElementById('hudLocationPreview');

  const quickbar = document.getElementById('mobileQuickbar');
  const progressBar = document.getElementById('hudScrollProgress');

  // Terminal-style smart floating pill header:
  // - Live scroll progress bar along bottom edge of floating pill
  // - Desktop & Mobile: stays accessible as a frosted floating pill on scroll-up, tucks neatly on deep downward scroll
  let lastY = window.scrollY || window.pageYOffset || 0;
  let ticking = false;

  const updateScrollChrome = () => {
    ticking = false;
    const y = Math.max(0, window.scrollY || window.pageYOffset || 0);
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const pct = Math.min(1, Math.max(0, y / maxScroll));
    const drawerOpen = Boolean(document.getElementById('mobileDrawerPanel')?.classList.contains('is-open'));
    const isMobile = window.innerWidth <= 900;
    const delta = y - lastY;

    if (progressBar) {
      progressBar.style.transform = `scaleX(${pct.toFixed(4)})`;
    }

    if (header) {
      header.classList.toggle('is-scrolled', y > 24);
      if (drawerOpen || y <= 80 || isMobile) {
        // Keep sleek Terminal-style floating frosted pill + scroll progress bar visible on mobile
        header.classList.remove('is-hidden');
      } else {
        // On desktop: smart Terminal floating pill (reappears instantly on upward scroll)
        if (delta > 14 && y > 320) {
          header.classList.add('is-hidden');
        } else if (delta < -6) {
          header.classList.remove('is-hidden');
        }
      }
    }

    if (quickbar) {
      quickbar.classList.toggle('is-visible', y > 280 && !drawerOpen);
    }

    lastY = y;
  };

  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateScrollChrome);
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  header?.addEventListener('focusin', () => header.classList.remove('is-hidden'));
  updateScrollChrome();

  // Fallen-Breed rolling location preview on nav hover
  if (hudLoc && hudPreview) {
    document.querySelectorAll('[data-hud-preview]').forEach((link) => {
      link.addEventListener('mouseenter', () => {
        hudPreview.textContent = link.getAttribute('data-hud-preview');
        hudLoc.classList.add('is-previewing');
      });
      link.addEventListener('mouseleave', () => {
        hudLoc.classList.remove('is-previewing');
      });
    });
  }

  // Mobile Drawer controls
  const toggleBtn = document.getElementById('mobileDrawerToggle');
  const closeBtn = document.getElementById('mobileDrawerClose');
  const panel = document.getElementById('mobileDrawerPanel');
  const backdrop = document.getElementById('mobileDrawerBackdrop');

  const setDrawer = (open) => {
    if (!toggleBtn || !panel || !backdrop || !closeBtn) return;
    toggleBtn.setAttribute('aria-expanded', String(open));
    panel.setAttribute('aria-hidden', String(!open));
    panel.classList.toggle('is-open', open);
    backdrop.classList.toggle('is-open', open);
    closeBtn.classList.toggle('is-open', open);
    document.documentElement.style.overflow = open ? 'hidden' : '';
    document.body.style.overflow = open ? 'hidden' : '';
    if (header) header.classList.toggle('is-hidden', !open && window.scrollY > 40);
    if (quickbar) quickbar.classList.toggle('is-visible', !open && window.scrollY > 260);
  };

  toggleBtn?.addEventListener('click', () => {
    const isOpen = toggleBtn.getAttribute('aria-expanded') === 'true';
    setDrawer(!isOpen);
  });
  closeBtn?.addEventListener('click', () => setDrawer(false));
  backdrop?.addEventListener('click', () => setDrawer(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setDrawer(false);
  });

  // Smooth Fallen-Breed 3D spatial exit transition for ALL internal page links across the site
  const transitionEl = document.getElementById('jsPageTransition');
  const transitionLabel = document.getElementById('jsPageTransitionLabel');
  const transitionBar = document.getElementById('jsPageTransitionBar');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (!link) return;
    const href = link.getAttribute('href');
    if (
      !href ||
      href.startsWith('#') ||
      href.startsWith('http') ||
      href.startsWith('tel:') ||
      href.startsWith('mailto:') ||
      href.startsWith('sms:') ||
      link.getAttribute('target') === '_blank' ||
      link.hasAttribute('download')
    ) {
      return;
    }
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || reducedMotion) return;

    // Same page anchor check
    const currentFile = window.location.pathname.split('/').pop() || 'index.html';
    const [targetFile] = href.split('#');
    if ((targetFile === currentFile || targetFile === '') && href.includes('#')) {
      setDrawer(false);
      return;
    }

    e.preventDefault();
    setDrawer(false);

    if (transitionEl) {
      const destLabel = link.getAttribute('data-hud-preview') || link.textContent?.trim() || 'JS Transportation';
      if (transitionLabel) transitionLabel.textContent = destLabel.replace(/[→↓↗]/g, '').trim();
      transitionEl.classList.add('is-active');
      if (transitionBar) {
        requestAnimationFrame(() => {
          transitionBar.style.transform = 'scaleX(1)';
        });
      }
      setTimeout(() => {
        window.location.href = href;
      }, 210);
    } else {
      window.location.href = href;
    }
  });

  // Reset transition overlay on back/forward cache restore
  window.addEventListener('pageshow', () => {
    const mainEl = document.getElementById('main-content');
    if (mainEl) mainEl.classList.remove('js-3d-departing');
    if (transitionEl) transitionEl.classList.remove('is-active');
    if (transitionBar) transitionBar.style.transform = 'scaleX(0)';
  });
}
