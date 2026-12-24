/**
 * JS TRANSPORTATION — FALLEN-BREED-STYLE PHOTOREALISTIC AERIAL NIGHT INTERSTATE INTRO GATE
 * Pure cinema letterbox frame over a live drifting photorealistic night-city interstate
 * interchange with overhead passing 18-wheelers & 53' JS trailers, atmospheric cloud mist,
 * minimalist "PRESS TO START", and a giant 53' JS trailer wipe that physically hauls open the site.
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

  // Subtle cinematic diesel sub-rumble + air-rush whoosh on PRESS TO START
  function playLaunchAudio() {
    if (!soundEnabled || reducedMotion) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(50, now);
      osc.frequency.exponentialRampToValueAtTime(88, now + 0.45);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.92);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.13, now + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.94);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.96);

      const bufferSize = ctx.sampleRate * 0.62;
      const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(300, now);
      filter.frequency.exponentialRampToValueAtTime(920, now + 0.36);
      filter.Q.value = 1.4;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.linearRampToValueAtTime(0.055, now + 0.12);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.62);
    } catch {
      // Ignore if audio context is blocked
    }
  }

  function triggerStart(immediate = false) {
    if (launched) return;
    launched = true;
    launchTime = performance.now();

    if (!immediate) playLaunchAudio();

    gate.classList.add('is-launching');

    const durationMs = W < 640 ? 1320 : 1680;
    const delay = immediate || reducedMotion ? 180 : durationMs + 60;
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

  // Instant touch & click handling across mobile + desktop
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

  // =========================================================================
  // PHOTOREALISTIC AERIAL INTERSTATE + OVERHEAD PASSING 18-WHEELERS CANVAS
  // =========================================================================
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Reuse the already-loading frame-0 <img> element so canvas draws immediately with zero second fetch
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
  let highwayRigs = [];
  let cloudWisps = [];
  let startTs = performance.now();

  function seedScene() {
    // 1. Photorealistic bird's-eye Class-8 semi-trucks & 53' JS trailers cruising
    //    directly along the real East-West (I-70) & North-South (I-35) decks in the photo!
    //    laneNorm is fraction of the cover-fitted image dimension so rigs stay locked in-lane on any screen.
    highwayRigs = [
      // Eastbound & Westbound along the central horizontal interstate
      { axis: 'h', dir: 1, laneNorm: 0.0155, progress: 0.14, speed: 62, trailerLen: 34, isBranded: true },
      { axis: 'h', dir: 1, laneNorm: 0.0235, progress: 0.62, speed: 52, trailerLen: 32, isBranded: true },
      { axis: 'h', dir: -1, laneNorm: -0.0155, progress: 0.36, speed: 66, trailerLen: 35, isBranded: true },
      { axis: 'h', dir: -1, laneNorm: -0.0235, progress: 0.84, speed: 56, trailerLen: 31, isBranded: false },
      // Northbound & Southbound along the central vertical interstate
      { axis: 'v', dir: 1, laneNorm: -0.0115, progress: 0.22, speed: 58, trailerLen: 33, isBranded: true },
      { axis: 'v', dir: 1, laneNorm: -0.0185, progress: 0.74, speed: 50, trailerLen: 30, isBranded: false },
      { axis: 'v', dir: -1, laneNorm: 0.0115, progress: 0.48, speed: 64, trailerLen: 34, isBranded: true },
      { axis: 'v', dir: -1, laneNorm: 0.0185, progress: 0.91, speed: 54, trailerLen: 31, isBranded: true },
    ];

    // 2. Slow high-altitude night mist clouds drifting softly across the aerial view
    cloudWisps = [
      { x: 0.12, y: 0.22, r: 0.34, vx: 0.008, alpha: 0.22 },
      { x: 0.82, y: 0.18, r: 0.38, vx: 0.006, alpha: 0.20 },
      { x: 0.28, y: 0.82, r: 0.36, vx: 0.007, alpha: 0.19 },
      { x: 0.78, y: 0.78, r: 0.40, vx: 0.005, alpha: 0.22 },
      { x: 0.52, y: 0.34, r: 0.28, vx: 0.009, alpha: 0.12 },
    ];
  }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    seedScene();
  }

  // Draw one realistic high-altitude top-down 18-wheeler + 53' JS trailer along the real highway deck
  function drawAerialSemiRig(rig, scaleFactor) {
    const len = rig.trailerLen * scaleFactor;
    const w = 5.6 * scaleFactor;
    const cabLen = 9.2 * scaleFactor;
    const headX = len * 0.5 + cabLen + 1.4;

    ctx.save();

    // Soft grounded shadow onto asphalt
    ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
    ctx.fillRect(-len * 0.5 - 1.2, -w * 0.5 + 2, len + cabLen + 3.4, w + 1.4);

    // Warm volumetric twin LED headlight beams piercing forward (+X)
    const beamLen = 70 * scaleFactor;
    const beamGrad = ctx.createLinearGradient(headX, 0, headX + beamLen, 0);
    beamGrad.addColorStop(0, 'rgba(255, 244, 214, 0.46)');
    beamGrad.addColorStop(0.38, 'rgba(255, 214, 145, 0.14)');
    beamGrad.addColorStop(1, 'rgba(255, 214, 145, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(headX, -w * 0.34);
    ctx.lineTo(headX + beamLen, -w * 2.3);
    ctx.lineTo(headX + beamLen, w * 2.3);
    ctx.lineTo(headX, w * 0.34);
    ctx.closePath();
    ctx.fill();

    // Subtle warm red/orange taillight trail behind trailer (-X)
    const tailLen = 34 * scaleFactor;
    const tailGrad = ctx.createLinearGradient(-len * 0.5, 0, -len * 0.5 - tailLen, 0);
    tailGrad.addColorStop(0, 'rgba(249, 115, 22, 0.52)');
    tailGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = tailGrad;
    ctx.fillRect(-len * 0.5 - tailLen, -w * 0.4, tailLen, w * 0.8);

    // 53' Silver/White Aluminum Trailer Roof with soft top-down metallic gradient
    const roofGrad = ctx.createLinearGradient(0, -w * 0.5, 0, w * 0.5);
    roofGrad.addColorStop(0, rig.isBranded ? '#eef3fa' : '#c6cfdc');
    roofGrad.addColorStop(0.5, rig.isBranded ? '#d8e1ed' : '#aeb8c7');
    roofGrad.addColorStop(1, rig.isBranded ? '#b9c4d4' : '#94a0b2');
    ctx.fillStyle = roofGrad;
    ctx.fillRect(-len * 0.5, -w * 0.5, len, w);

    // JS Logistics Orange edge pinstripe on branded trailers
    if (rig.isBranded) {
      ctx.fillStyle = '#EA580C';
      ctx.fillRect(-len * 0.5 + 2, -w * 0.5, len - 4, 1.0 * scaleFactor);
      ctx.fillRect(-len * 0.5 + 2, w * 0.5 - 1.0 * scaleFactor, len - 4, 1.0 * scaleFactor);
    }

    // Dark Midnight Navy Class-8 Tractor Cab + Twin LED Headlights + Amber Clearance Dots
    ctx.fillStyle = '#101829';
    ctx.fillRect(len * 0.5 + 1.3, -w * 0.44, cabLen, w * 0.88);
    ctx.fillStyle = '#fff9e8';
    ctx.fillRect(headX - 1.3, -w * 0.34, 1.5 * scaleFactor, 1.5 * scaleFactor);
    ctx.fillRect(headX - 1.3, w * 0.34 - 1.5 * scaleFactor, 1.5 * scaleFactor, 1.5 * scaleFactor);

    ctx.fillStyle = '#ffb020';
    ctx.fillRect(len * 0.5 + cabLen * 0.52, -1.5 * scaleFactor, 0.95 * scaleFactor, 0.95 * scaleFactor);
    ctx.fillRect(len * 0.5 + cabLen * 0.52, 0.55 * scaleFactor, 0.95 * scaleFactor, 0.95 * scaleFactor);

    ctx.restore();
  }

  // Compute giant 53' JS Trailer wipe kinematics when PRESS TO START is triggered
  function drawTransitionCarrierTruck(progress) {
    const ease = 1 - Math.pow(1 - progress, 2.35);

    const scale = W < 640
      ? Math.max(0.76, Math.min(1.05, W / 390))
      : Math.max(1.75, Math.min(2.55, H / 360));

    const trailerRearLocal = -330;
    const truckNoseLocal = 120;

    const startCenterX = -truckNoseLocal * scale + 35;
    const endCenterX = W - trailerRearLocal * scale + 60;
    const truckX = startCenterX + (endCenterX - startCenterX) * ease;
    const revealX = Math.max(0, Math.min(W + 40, truckX + trailerRearLocal * scale + 24 * scale));

    return { truckX, scale, revealX };
  }

  // Render the giant Class-8 Peterbilt + 53' JS Transportation Trailer physically hauling open the site
  function paintTransitionTruckSprite(truckX, scale, elapsed) {
    const groundY = H * 0.67;

    ctx.save();
    ctx.translate(truckX, groundY);
    ctx.scale(scale, scale);

    const rumble = Math.sin(elapsed * 42) * 0.45;
    ctx.translate(0, rumble);

    // Aerodynamic slipstream curtain behind rear bumper blending wipe seam
    const wakeGrad = ctx.createLinearGradient(-330, 0, -430, 0);
    wakeGrad.addColorStop(0, 'rgba(234, 88, 12, 0.48)');
    wakeGrad.addColorStop(0.35, 'rgba(249, 115, 22, 0.16)');
    wakeGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = wakeGrad;
    ctx.fillRect(-430, -H / scale, 106, (H * 2) / scale);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    [-108, -94, -52, -24, -10].forEach((sy, idx) => {
      const len = 65 + (idx % 3) * 35;
      ctx.fillRect(-330 - len, sy, len, 1.3);
    });

    // Twin LED headlight cones ahead
    const beamX = 114;
    const beamGrad = ctx.createLinearGradient(beamX, -32, beamX + 260, -24);
    beamGrad.addColorStop(0, 'rgba(255, 252, 238, 0.72)');
    beamGrad.addColorStop(0.35, 'rgba(205, 226, 255, 0.24)');
    beamGrad.addColorStop(1, 'rgba(205, 226, 255, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(beamX, -38);
    ctx.lineTo(beamX + 260, -96);
    ctx.lineTo(beamX + 260, 28);
    ctx.lineTo(beamX, -14);
    ctx.closePath();
    ctx.fill();

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
    ctx.fillRect(-335, -3, 460, 11);

    // 53-foot JS Transportation trailer
    const tGrad = ctx.createLinearGradient(0, -114, 0, -24);
    tGrad.addColorStop(0, '#eef2f7');
    tGrad.addColorStop(0.55, '#d5dde8');
    tGrad.addColorStop(1, '#aeb8c7');
    ctx.fillStyle = tGrad;
    ctx.fillRect(-330, -114, 316, 90);

    ctx.fillStyle = '#9aa4b4';
    ctx.fillRect(-330, -114, 316, 4);
    ctx.fillRect(-330, -28, 316, 4);
    ctx.strokeStyle = 'rgba(10, 14, 22, 0.08)';
    ctx.lineWidth = 1;
    for (let px = -316; px < -18; px += 16) {
      ctx.beginPath();
      ctx.moveTo(px, -114);
      ctx.lineTo(px, -24);
      ctx.stroke();
    }

    // JS Logistics Orange + Deep Navy Livery Band
    ctx.fillStyle = '#EA580C';
    ctx.fillRect(-330, -52, 316, 13);
    ctx.fillStyle = '#0b192c';
    ctx.fillRect(-330, -39, 316, 7);

    // Hexagonal JS Emblem
    ctx.save();
    ctx.translate(-292, -80);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const hx = Math.cos(a) * 16;
      const hy = Math.sin(a) * 16;
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.fillStyle = '#0b192c';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#EA580C';
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 15px "Barlow Condensed", Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('JS', 0, 1);
    ctx.restore();

    // Trailer typography
    ctx.fillStyle = '#0b192c';
    ctx.font = '800 25px "Barlow Condensed", Impact, sans-serif';
    ctx.fillText('JS TRANSPORTATION', -266, -77);
    ctx.fillStyle = '#EA580C';
    ctx.font = '700 8.2px monospace';
    ctx.fillText('KANSAS CITY, KS  //  48 STATES  //  EST. 2008', -266, -63);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 6.8px monospace';
    ctx.fillText('USDOT 1721987  •  MC 633631  •  (913) 422-6657', -266, -43.5);

    // Reflective conspicuity tape + skirt + markers
    for (let tx = -324; tx < -20; tx += 18) {
      ctx.fillStyle = ((tx / 18) & 1) === 0 ? '#F97316' : '#ffffff';
      ctx.fillRect(tx, -31, 11, 2.5);
    }
    ctx.fillStyle = '#0d1017';
    ctx.fillRect(-252, -24, 170, 14);
    ctx.fillStyle = '#ffb020';
    [-324, -176, -24].forEach((mx) => ctx.fillRect(mx, -26, 4.5, 2.5));
    ctx.fillStyle = '#ff223c';
    ctx.fillRect(-333, -36, 4, 9);

    // Class-8 Long-Nose Tractor
    ctx.fillStyle = '#0c0f16';
    ctx.fillRect(-44, -22, 160, 10);

    ctx.fillStyle = '#111620';
    ctx.beginPath();
    ctx.moveTo(-12, -24);
    ctx.lineTo(-12, -112);
    ctx.quadraticCurveTo(20, -108, 50, -86);
    ctx.lineTo(56, -86);
    ctx.lineTo(56, -24);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#0d111a';
    ctx.fillRect(56, -68, 56, 44);
    ctx.fillStyle = '#eef4fb';
    ctx.fillRect(-10, -54, 120, 2.2);
    ctx.fillStyle = '#EA580C';
    ctx.fillRect(-10, -51, 120, 3.5);

    ctx.fillStyle = '#1c2b44';
    ctx.fillRect(28, -80, 24, 20);
    ctx.fillStyle = '#e5edf7';
    ctx.fillRect(48, -85, 11, 4.5);
    ctx.fillRect(49, -76, 2.5, 16);

    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(20, -124, 5, 98);
    ctx.fillRect(18, -128, 5.5, 4.5);

    const tankGrad = ctx.createLinearGradient(0, -26, 0, -9);
    tankGrad.addColorStop(0, '#f4f7fb');
    tankGrad.addColorStop(0.5, '#9aa5b6');
    tankGrad.addColorStop(1, '#3f4756');
    ctx.fillStyle = tankGrad;
    ctx.fillRect(14, -26, 50, 15);
    ctx.fillStyle = '#ffffff';
    [22, 40, 56].forEach((sx) => ctx.fillRect(sx, -26, 2, 15));

    ctx.fillStyle = '#f4f7fb';
    ctx.fillRect(110, -70, 7, 46);
    ctx.fillRect(108, -24, 15, 13);
    ctx.fillStyle = '#fff9e6';
    ctx.fillRect(113, -36, 6, 7);
    ctx.fillStyle = '#ffb020';
    ctx.fillRect(50, -88, 6, 3);

    const wheelXs = [-306, -278, -36, -8, 92];
    const spin = elapsed * 36;
    wheelXs.forEach((wx) => {
      ctx.save();
      ctx.translate(wx, -11);
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fillStyle = '#0c0e13';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, 7.6, 0, Math.PI * 2);
      ctx.fillStyle = '#e5ecf5';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
      ctx.fillStyle = '#1f2937';
      ctx.fill();
      ctx.fillStyle = '#1f2937';
      for (let k = 0; k < 6; k++) {
        const a = spin + (k / 6) * Math.PI * 2;
        ctx.fillRect(Math.cos(a) * 5 - 0.9, Math.sin(a) * 5 - 0.9, 1.8, 1.8);
      }
      ctx.restore();
    });

    ctx.restore();
  }

  let prevTs = performance.now();

  function render(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(render);

    const dt = Math.min((now - prevTs) / 1000, 0.05);
    prevTs = now;
    const elapsed = (now - startTs) / 1000;
    const wipeDuration = W < 640 ? 1280 : 1640;
    const launchProgress = launched ? Math.min(1, (now - launchTime) / wipeDuration) : 0;
    const speedBoost = launched ? 1 + launchProgress * 2.8 : 1;

    ctx.clearRect(0, 0, W, H);

    const transitionState = launched && !reducedMotion
      ? drawTransitionCarrierTruck(launchProgress)
      : null;
    const revealX = transitionState ? transitionState.revealX : 0;

    // Clip photorealistic aerial intro backdrop to [revealX .. W]
    ctx.save();
    ctx.beginPath();
    ctx.rect(revealX, 0, Math.max(0, W - revealX), H);
    ctx.clip();

    // Sync CSS fallback layer clip just in case image hasn't swapped to canvas yet
    if (bgWrap && !aerialReady && revealX > 0) {
      bgWrap.style.clipPath = `inset(0 0 0 ${revealX}px)`;
    }

    // 1. Deep night base fallback only when canvas owns the background
    if (aerialReady) {
      ctx.fillStyle = '#060c16';
      ctx.fillRect(0, 0, W, H);
    }

    // 2. Photorealistic Aerial Night-City Interstate Interchange with slow drone breathing zoom
    const droneZoom = reducedMotion ? 1.04 : 1.04 + Math.sin(elapsed * 0.22) * 0.025 + (launched ? launchProgress * 0.04 : 0);
    const droneDriftX = reducedMotion ? 0 : Math.sin(elapsed * 0.16) * 10;
    const droneDriftY = reducedMotion ? 0 : Math.cos(elapsed * 0.14) * 6;

    const imgAspect = aerialReady && aerialImg.naturalWidth > 0 ? aerialImg.naturalWidth / aerialImg.naturalHeight : 16 / 9;
    const viewAspect = W / H;
    let drawW;
    let drawH;
    if (viewAspect > imgAspect) {
      drawW = W * droneZoom;
      drawH = drawW / imgAspect;
    } else {
      drawH = H * droneZoom;
      drawW = drawH * imgAspect;
    }
    const dx = (W - drawW) * 0.5 + droneDriftX;
    const dy = (H - drawH) * 0.5 + droneDriftY;

    if (aerialReady && aerialImg.naturalWidth > 0) {
      ctx.drawImage(aerialImg, dx, dy, drawW, drawH);
    }

    // 3. Subtle cool-cinema color grade & warm central interchange bloom
    const centerGlow = ctx.createRadialGradient(
      W * 0.5 + droneDriftX,
      H * 0.5 + droneDriftY,
      20,
      W * 0.5 + droneDriftX,
      H * 0.5 + droneDriftY,
      Math.max(W, H) * 0.42
    );
    centerGlow.addColorStop(0, 'rgba(249, 115, 22, 0.12)');
    centerGlow.addColorStop(0.45, 'rgba(11, 25, 44, 0.16)');
    centerGlow.addColorStop(1, 'rgba(4, 9, 18, 0.58)');
    ctx.fillStyle = centerGlow;
    ctx.fillRect(0, 0, W, H);

    // 4. Live Bird's-Eye Class-8 18-Wheelers & 53' JS Trailers locked into the actual highway lanes!
    const rigScale = Math.max(0.75, Math.min(1.18, drawH / 840));
    const spanH = W + 240;
    const spanV = H + 240;

    for (let i = 0; i < highwayRigs.length; i++) {
      const r = highwayRigs[i];
      if (!reducedMotion) {
        const span = r.axis === 'h' ? spanH : spanV;
        r.progress += (r.dir * r.speed * speedBoost * dt) / span;
        if (r.progress > 1.08) r.progress -= 1.16;
        if (r.progress < -0.08) r.progress += 1.16;
      }

      ctx.save();
      if (r.axis === 'h') {
        const rx = r.progress * spanH - 120;
        const ry = H * 0.5 + droneDriftY + r.laneNorm * drawH;
        ctx.translate(rx, ry);
        if (r.dir < 0) ctx.rotate(Math.PI);
      } else {
        const rx = W * 0.5 + droneDriftX + r.laneNorm * drawW;
        const ry = r.progress * spanV - 120;
        ctx.translate(rx, ry);
        ctx.rotate(r.dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
      }
      drawAerialSemiRig(r, rigScale);
      ctx.restore();
    }

    // 5. Slow drifting high-altitude atmospheric clouds/mist (Fallen Breed altitude depth)
    for (let i = 0; i < cloudWisps.length; i++) {
      const c = cloudWisps[i];
      if (!reducedMotion) {
        c.x += c.vx * dt;
        if (c.x > 1.35) c.x = -0.35;
      }
      const cx = c.x * W;
      const cy = c.y * H;
      const cr = c.r * Math.max(W, H);
      const mist = ctx.createRadialGradient(cx, cy, cr * 0.05, cx, cy, cr);
      mist.addColorStop(0, `rgba(18, 28, 44, ${c.alpha})`);
      mist.addColorStop(0.55, `rgba(10, 18, 30, ${c.alpha * 0.45})`);
      mist.addColorStop(1, 'rgba(6, 12, 22, 0)');
      ctx.fillStyle = mist;
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Subtle readability shadow halo right behind the white wordmark + dramatic cinema edge vignette
    const wordmarkShade = ctx.createRadialGradient(W * 0.5, H * 0.5, 10, W * 0.5, H * 0.5, Math.min(W, H) * 0.42);
    wordmarkShade.addColorStop(0, 'rgba(4, 10, 20, 0.42)');
    wordmarkShade.addColorStop(0.65, 'rgba(4, 10, 20, 0.16)');
    wordmarkShade.addColorStop(1, 'rgba(4, 10, 20, 0)');
    ctx.fillStyle = wordmarkShade;
    ctx.fillRect(0, 0, W, H);

    const edgeVig = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.34, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
    edgeVig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    edgeVig.addColorStop(1, 'rgba(0, 0, 0, 0.72)');
    ctx.fillStyle = edgeVig;
    ctx.fillRect(0, 0, W, H);

    ctx.restore();

    // 7. On PRESS TO START: Giant 53' JS Trailer drives across & wipes open the real website!
    if (transitionState) {
      paintTransitionTruckSprite(transitionState.truckX, transitionState.scale, elapsed);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  rafId = requestAnimationFrame(render);
}
