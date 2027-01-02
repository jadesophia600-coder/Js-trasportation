/**
 * JS TRANSPORTATION — REFINED EDITORIAL LIGHTBOX & SUBTLE SPATIAL DEPTH
 * Clean, calm, agency-grade quick-view drawer for showcase items — zero video-game chrome,
 * zero floating corner widgets, zero synthetic sound clutter.
 */

export function playSpatialClick() {
  // Intentionally silent for calm enterprise agency polish
}

export function initSpatial3D() {
  const modalApi = injectEditorialLightbox();
  bindEditorialCards(modalApi);
}

function injectEditorialLightbox() {
  let root = document.getElementById('jsEditorialModal');
  if (!root) {
    root = document.createElement('div');
    root.id = 'jsEditorialModal';
    root.className = 'js-ed-modal';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-hidden', 'true');
    root.setAttribute('aria-labelledby', 'jsEdTitle');
    root.innerHTML = `
      <div class="js-ed-modal__backdrop" id="jsEdBackdrop"></div>
      <div class="js-ed-modal__card">
        <button type="button" class="js-ed-modal__close" id="jsEdClose" aria-label="Close detail view">&times;</button>
        <div class="js-ed-modal__media" id="jsEdMediaWrap">
          <img id="jsEdImg" alt="" />
        </div>
        <div class="js-ed-modal__body">
          <span class="js-ed-modal__eyebrow" id="jsEdCategory">JS Transportation</span>
          <h2 class="js-ed-modal__title" id="jsEdTitle"></h2>
          <p class="js-ed-modal__desc" id="jsEdDesc"></p>
          <ul class="js-ed-modal__specs" id="jsEdSpecs"></ul>
          <div class="js-ed-modal__actions">
            <a href="quote.html" class="btn btn--primary" id="jsEdPrimary" data-nav-transition>Request a Quote</a>
            <a href="services.html" class="btn btn--outline-dark" id="jsEdSecondary" data-nav-transition>Learn More</a>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(root);
  }

  const backdrop = document.getElementById('jsEdBackdrop');
  const closeBtn = document.getElementById('jsEdClose');
  let isOpen = false;

  const close = () => {
    if (!isOpen) return;
    isOpen = false;
    root.classList.remove('is-open');
    root.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('spatial-modal-open');
  };

  const open = (item) => {
    const mediaWrap = document.getElementById('jsEdMediaWrap');
    const imgEl = document.getElementById('jsEdImg');
    const catEl = document.getElementById('jsEdCategory');
    const titleEl = document.getElementById('jsEdTitle');
    const descEl = document.getElementById('jsEdDesc');
    const specsEl = document.getElementById('jsEdSpecs');
    const primaryEl = document.getElementById('jsEdPrimary');
    const secondaryEl = document.getElementById('jsEdSecondary');

    if (catEl) catEl.textContent = item.category || 'JS Transportation';
    if (titleEl) titleEl.textContent = item.title || '';
    if (descEl) descEl.textContent = item.desc || '';

    if (imgEl && mediaWrap) {
      if (item.image) {
        mediaWrap.style.display = '';
        imgEl.src = item.image;
        imgEl.alt = item.title || '';
      } else {
        mediaWrap.style.display = 'none';
      }
    }

    if (specsEl) {
      const specs = item.specs || [
        "Owned 53' dry van & temperature-controlled trailers",
        '15-minute CTL GPS load visibility & instant POD',
        '98% verified on-time delivery across 48 states',
        '24/7 Kansas City direct dispatch — (913) 422-6657',
      ];
      specsEl.innerHTML = specs.map((s) => `<li>${s}</li>`).join('');
    }

    if (primaryEl) {
      primaryEl.href = item.primaryHref || 'quote.html';
      primaryEl.textContent = item.primaryLabel || 'Request a Quote';
    }
    if (secondaryEl) {
      if (item.secondaryHref) {
        secondaryEl.href = item.secondaryHref;
        secondaryEl.textContent = item.secondaryLabel || 'View Full Details';
        secondaryEl.style.display = 'inline-flex';
      } else {
        secondaryEl.style.display = 'none';
      }
    }

    isOpen = true;
    root.classList.add('is-open');
    root.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('spatial-modal-open');
  };

  closeBtn?.addEventListener('click', close);
  backdrop?.addEventListener('click', close);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) close();
  });

  // Native iOS-style swipe-down-to-dismiss on mobile bottom sheet
  const sheetCard = root.querySelector('.js-ed-modal__card');
  if (sheetCard) {
    let startY = 0;
    let deltaY = 0;
    let tracking = false;

    sheetCard.addEventListener(
      'touchstart',
      (e) => {
        if (!isOpen || window.innerWidth > 780 || sheetCard.scrollTop > 4) return;
        startY = e.touches[0].clientY;
        deltaY = 0;
        tracking = true;
        sheetCard.style.transition = 'none';
      },
      { passive: true }
    );

    sheetCard.addEventListener(
      'touchmove',
      (e) => {
        if (!tracking) return;
        deltaY = Math.max(0, e.touches[0].clientY - startY);
        if (deltaY > 0) {
          sheetCard.style.transform = `translateY(${deltaY}px)`;
        }
      },
      { passive: true }
    );

    const endSwipe = () => {
      if (!tracking) return;
      tracking = false;
      sheetCard.style.transition = '';
      sheetCard.style.transform = '';
      if (deltaY > 75) close();
    };
    sheetCard.addEventListener('touchend', endSwipe, { passive: true });
    sheetCard.addEventListener('touchcancel', endSwipe, { passive: true });
  }

  return { open, close };
}

function bindEditorialCards(modalApi) {
  const selectors = '.service-visual-card, .industry-tile, .why-photo-tile';
  document.querySelectorAll(selectors).forEach((card) => {
    if (card.dataset.edBound === '1') return;
    card.dataset.edBound = '1';
    card.style.cursor = 'pointer';

    card.addEventListener('click', (e) => {
      if (e.target.closest('a, button')) return;
      const img = card.querySelector('img');
      const titleEl = card.querySelector('h3, h4, .service-visual-card__title, .why-photo-tile__title');
      const descEl = card.querySelector('p, .service-visual-card__desc');
      const linkEl = card.querySelector('a[href]');
      const isIndustry = card.classList.contains('industry-tile');
      const isWhy = card.classList.contains('why-photo-tile');

      modalApi.open({
        category: isIndustry ? 'Industries We Serve' : isWhy ? 'Why Choose JS' : 'Transportation Services',
        title: (titleEl?.textContent || 'JS Transportation').trim(),
        desc: (descEl?.textContent || 'Reliable asset-based freight capacity backed by owned late-model equipment, 98% on-time execution, and 24/7 Kansas City dispatch.').trim(),
        image: img ? img.currentSrc || img.getAttribute('src') : '',
        primaryHref: 'quote.html',
        primaryLabel: 'Request a Quote',
        secondaryHref: linkEl ? linkEl.getAttribute('href') : 'services.html',
        secondaryLabel: 'Explore Services',
      });
    });
  });
}
