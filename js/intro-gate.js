/**
 * JS TRANSPORTATION — CLEAN CINEMA OPENING GATE
 * Pure black cinema letterbox framing over our photorealistic midnight JS aerial city grid,
 * subtle slow drone drift, quiet brand wordmark & "Press to Start", and an effortless
 * cinema dissolve directly onto the real twilight Peterbilt fleet hero.
 */

export function initIntroGate() {
  const gate = document.getElementById('jsIntroGate');
  if (!gate) return;

  const params = new URLSearchParams(window.location.search);
  const skipParam = params.has('skipIntro');
  const fromInternal =
    document.referrer &&
    document.referrer.indexOf(window.location.host) !== -1 &&
    !/\/(index\.html)?(\?.*)?$/.test(new URL(document.referrer).pathname);

  if (skipParam || fromInternal) {
    gate.classList.add('is-dismissed');
    gate.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('intro-locked');
    return;
  }

  document.documentElement.classList.add('intro-locked');

  const canvas = document.getElementById('jsIntroCanvas');
  const startBtn = document.getElementById('jsIntroStartBtn');
  const skipBtn = document.getElementById('jsIntroSkip');
  const soundBtn = document.getElementById('jsIntroSound');
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let soundEnabled = true;
  let launched = false;
  let launchTime = 0;
  let rafId = null;
  let disposed = false;

  gate.classList.add('is-ready');

  if (soundBtn) {
    soundBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      soundEnabled = !soundEnabled;
      soundBtn.textContent = soundEnabled ? 'SOUND: ON' : 'SOUND: OFF';
      soundBtn.setAttribute('aria-pressed', String(soundEnabled));
    });
  }

  function playSubtleDiveTone() {
    if (!soundEnabled || reducedMotion) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(58, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.95);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.16);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.1);
    } catch {
      // Audio optional
    }
  }

  function triggerStart(immediate = false) {
    if (launched) return;
    launched = true;
    launchTime = performance.now();
    if (!immediate) playSubtleDiveTone();
    gate.classList.add('is-launching');

    const delay = immediate || reducedMotion ? 160 : 1120;
    setTimeout(() => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      gate.classList.add('is-dismissed');
      gate.setAttribute('aria-hidden', 'true');
      document.documentElement.classList.remove('intro-locked');
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', onKeyDown);
      window.dispatchEvent(new CustomEvent('js-intro-dismissed'));
      if (window.ScrollTrigger && typeof window.ScrollTrigger.refresh === 'function') {
        window.ScrollTrigger.refresh();
      }
    }, delay);
  }

  let touchStartPt = null;
  function bindInstantActivate(el, immediate = false) {
    if (!el) return;
    el.addEventListener('pointerdown', (e) => {
      touchStartPt = { x: e.clientX, y: e.clientY };
    }, { passive: true });
    el.addEventListener('pointerup', (e) => {
      if (e.pointerType !== 'touch') return;
      if (touchStartPt && Math.hypot(e.clientX - touchStartPt.x, e.clientY - touchStartPt.y) < 18) {
        e.preventDefault();
        e.stopPropagation();
        triggerStart(immediate);
      }
    });
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      triggerStart(immediate);
    });
  }

  bindInstantActivate(startBtn, false);
  bindInstantActivate(skipBtn, true);

  gate.addEventListener('click', (e) => {
    if (e.target.closest('button')) return;
    triggerStart(false);
  });
  gate.addEventListener('touchend', (e) => {
    if (e.target.closest('button')) return;
    triggerStart(false);
  }, { passive: true });

  const onKeyDown = (e) => {
    if (launched) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      triggerStart(false);
    } else if (e.key === 'Escape') {
      triggerStart(true);
    }
  };
  window.addEventListener('keydown', onKeyDown);

  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const bgWrap = document.getElementById('jsIntroBg');
  const bgImgEl = bgWrap ? bgWrap.querySelector('img') : null;
  const aerialImg = bgImgEl || new Image();
  let aerialReady = Boolean(aerialImg.complete && aerialImg.naturalWidth > 0);
  if (!aerialReady) {
    aerialImg.addEventListener('load', () => {
      aerialReady = true;
      gate.classList.add('is-canvas-ready');
    }, { once: true });
    if (!bgImgEl) aerialImg.src = 'assets/images/intro-aerial-city.jpg';
  } else {
    gate.classList.add('is-canvas-ready');
  }

  let W = 0;
  let H = 0;
  let DPR = 1;
  const startTs = performance.now();

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  function render(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(render);

    const elapsed = (now - startTs) / 1000;
    const diveProgress = launched ? Math.min(1, (now - launchTime) / 1080) : 0;
    const diveEase = 1 - Math.pow(1 - diveProgress, 3);
    const masterOpacity = launched && !reducedMotion
      ? Math.max(0, 1 - Math.max(0, (diveProgress - 0.55) / 0.45))
      : 1;

    ctx.clearRect(0, 0, W, H);
    if (masterOpacity <= 0.005) return;

    ctx.save();
    ctx.globalAlpha = masterOpacity;

    if (aerialReady) {
      ctx.fillStyle = '#050a14';
      ctx.fillRect(0, 0, W, H);
    }

    const idleZoom = reducedMotion ? 1.03 : 1.03 + Math.sin(elapsed * 0.2) * 0.018;
    const zoom = launched && !reducedMotion ? idleZoom + diveEase * 1.65 : idleZoom;
    const driftX = reducedMotion || launched ? 0 : Math.sin(elapsed * 0.14) * 7;
    const driftY = reducedMotion || launched ? 0 : Math.cos(elapsed * 0.12) * 5;

    const imgAspect = aerialReady && aerialImg.naturalWidth > 0 ? aerialImg.naturalWidth / aerialImg.naturalHeight : 16 / 9;
    const viewAspect = W / H;
    let baseW;
    let baseH;
    if (viewAspect > imgAspect) {
      baseW = W;
      baseH = baseW / imgAspect;
    } else {
      baseH = H;
      baseW = baseH * imgAspect;
    }

    ctx.save();
    ctx.translate(W * 0.5 + driftX, H * 0.5 + driftY);
    ctx.scale(zoom, zoom);
    if (aerialReady && aerialImg.naturalWidth > 0) {
      ctx.drawImage(aerialImg, -baseW * 0.5, -baseH * 0.5, baseW, baseH);
    }
    ctx.restore();

    // Soft natural editorial vignette focusing cleanly on the wordmark
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.22, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
    vig.addColorStop(0, 'rgba(6, 12, 22, 0.28)');
    vig.addColorStop(0.6, 'rgba(6, 12, 22, 0.34)');
    vig.addColorStop(1, 'rgba(3, 6, 12, 0.78)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    ctx.restore();
  }

  resize();
  window.addEventListener('resize', resize);
  rafId = requestAnimationFrame(render);
}
