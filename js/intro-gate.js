/**
 * JS TRANSPORTATION — CINEMATIC INTERACTIVE SEMI-TRUCK & TRAILER INTRO GATE
 * Full-screen letterboxed midnight interstate experience with live passing
 * 18-wheelers, 53-foot JS Transportation trailers, volumetric headlights,
 * and an interactive "PRESS TO START" gate before exploring the site.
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

  // Allow deep-link ?skipIntro=1 or returning from subpages (About/Services/etc.) to bypass smoothly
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
  const statusEl = document.getElementById('jsIntroStatus');
  const barEl = document.getElementById('jsIntroBar');

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let soundEnabled = true;
  let launched = false;
  let launchTime = 0;
  let rafId = null;
  let disposed = false;

  // Quick 650ms system-ready progress sweep -> activates "READY. PRESS TO START."
  if (barEl) {
    requestAnimationFrame(() => {
      barEl.style.transform = 'scaleX(1)';
    });
  }
  setTimeout(() => {
    gate.classList.add('is-ready');
    if (statusEl) statusEl.textContent = 'READY · CLICK OR PRESS ENTER TO START';
  }, reducedMotion ? 80 : 650);

  if (soundBtn) {
    soundBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      soundEnabled = !soundEnabled;
      soundBtn.textContent = soundEnabled ? 'SOUND: ON' : 'SOUND: OFF';
      soundBtn.setAttribute('aria-pressed', String(soundEnabled));
    });
  }

  // Synthesized subtle deep highway turbo & air-brake launch chime (Web Audio, zero external files)
  function playLaunchAudio() {
    if (!soundEnabled || reducedMotion) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      // Deep diesel sub-rumble swell
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(52, now);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.45);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.9);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.92);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.95);

      // Filtered air-rush whoosh as trailer sweeps past
      const bufferSize = ctx.sampleRate * 0.6;
      const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(320, now);
      filter.frequency.exponentialRampToValueAtTime(980, now + 0.35);
      filter.Q.value = 1.4;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.linearRampToValueAtTime(0.06, now + 0.12);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.6);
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
    if (statusEl) statusEl.textContent = 'DISPATCH ENGAGED · ROLLING OUT';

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
      // Ensure GSAP ScrollTrigger & layout recalculate cleanly once scroll unlocks
      window.dispatchEvent(new CustomEvent('js-intro-dismissed'));
      if (window.ScrollTrigger && typeof window.ScrollTrigger.refresh === 'function') {
        window.ScrollTrigger.refresh();
      }
    }, delay);
  }

  // Responsive instant tap handler for mobile touchscreens (iOS Safari / Android Chrome) + desktop click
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

  // Tapping or clicking anywhere on the intro stage also starts cleanly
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
  // LIVE 60FPS AERIAL MIDNIGHT INTERSTATE + PASSING 18-WHEELER TRAILERS CANVAS
  // =========================================================================
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let W = 0;
  let H = 0;
  let DPR = 1;
  let cityLights = [];
  let aerialRigs = [];
  let heroPassRig = null;
  let nextHeroPassAt = 0.35;
  let startTs = performance.now();

  function seedScene() {
    // 1. Glowing Kansas City night grid lights (warm amber & cool steel city nodes)
    cityLights = [];
    const lightCount = W < 640 ? 220 : 480;
    for (let i = 0; i < lightCount; i++) {
      // Cluster loosely near diagonal highway grid lines for authentic aerial night-city feel
      const angle = (Math.random() < 0.5 ? -0.18 : 1.38) + (Math.random() - 0.5) * 0.25;
      const dist = (Math.random() - 0.5) * Math.max(W, H) * 1.15;
      const perp = (Math.random() - 0.5) * Math.max(W, H) * 0.9;
      const cx = W * 0.5 + Math.cos(angle) * dist - Math.sin(angle) * perp;
      const cy = H * 0.5 + Math.sin(angle) * dist + Math.cos(angle) * perp;
      const warm = Math.random() < 0.78;
      cityLights.push({
        x: cx,
        y: cy,
        r: 0.7 + Math.random() * 1.9,
        alpha: 0.16 + Math.random() * 0.55,
        color: warm ? (Math.random() < 0.65 ? '#ffaa44' : '#ffd08a') : '#b8d4ff',
        twinkleOffset: Math.random() * Math.PI * 2,
      });
    }

    // 2. Fleet of aerial top-down semi-trucks & 53' trailers cruising the intersecting highways
    aerialRigs = [];
    const lanes = [
      // Main diagonal East-West Interstate (I-70) — 4 lanes
      { type: 'main', dir: 1, laneOffset: -26, speed: 92 },
      { type: 'main', dir: 1, laneOffset: -10, speed: 118 },
      { type: 'main', dir: -1, laneOffset: 10, speed: 105 },
      { type: 'main', dir: -1, laneOffset: 26, speed: 84 },
      // Crossing North-South Interstate (I-35) — 2 lanes
      { type: 'cross', dir: 1, laneOffset: -12, speed: 96 },
      { type: 'cross', dir: -1, laneOffset: 12, speed: 88 },
    ];

    lanes.forEach((ln, idx) => {
      const count = ln.type === 'main' ? 2 : 2;
      for (let k = 0; k < count; k++) {
        aerialRigs.push({
          ...ln,
          progress: (k / count) + (idx * 0.17) % 1,
          trailerLen: 46 + Math.random() * 14,
          isBranded: Math.random() < 0.75,
        });
      }
    });

    // 3. Dramatic foreground cinematic side-profile 18-wheeler + 53' JS Trailer already rolling into frame!
    const heroScale = W < 640 ? 0.56 : Math.min(1.06, Math.max(0.76, W / 1380));
    heroPassRig = {
      active: true,
      dir: 1,
      x: W * 0.28,
      speed: W < 640 ? 155 : 235,
      scale: heroScale,
      yRatio: W < 640 ? 0.79 : 0.81,
    };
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

  // Draw one aerial top-down Class-8 Semi-Truck + 53' JS Trailer along a highway axis
  function drawAerialSemiRig(rig) {
    const len = rig.trailerLen;
    const w = 9.5;
    const cabLen = 14;

    ctx.save();
    // Subtle dark drop shadow
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(-len * 0.5 - 2, -w * 0.5 + 3, len + cabLen + 6, w + 2);

    // Bright twin volumetric LED headlight cones reaching ahead (+X)
    const headX = len * 0.5 + cabLen + 2;
    const beamGrad = ctx.createLinearGradient(headX, 0, headX + 82, 0);
    beamGrad.addColorStop(0, 'rgba(255, 246, 224, 0.42)');
    beamGrad.addColorStop(0.45, 'rgba(255, 228, 175, 0.12)');
    beamGrad.addColorStop(1, 'rgba(255, 228, 175, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(headX, -w * 0.35);
    ctx.lineTo(headX + 82, -w * 2.4);
    ctx.lineTo(headX + 82, w * 2.4);
    ctx.lineTo(headX, w * 0.35);
    ctx.closePath();
    ctx.fill();

    // Glowing crimson taillight trail behind trailer (-X)
    const tailGrad = ctx.createLinearGradient(-len * 0.5, 0, -len * 0.5 - 48, 0);
    tailGrad.addColorStop(0, 'rgba(249, 115, 22, 0.55)');
    tailGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = tailGrad;
    ctx.fillRect(-len * 0.5 - 48, -w * 0.45, 48, w * 0.9);

    // 53' White / Silver Aluminum Trailer Roof
    ctx.fillStyle = rig.isBranded ? '#dce3ee' : '#aeb8c6';
    ctx.fillRect(-len * 0.5, -w * 0.5, len, w);

    // Signature JS Crimson Livery Stripe along trailer roof edges
    if (rig.isBranded) {
      ctx.fillStyle = '#EA580C';
      ctx.fillRect(-len * 0.5 + 3, -w * 0.5, len - 6, 1.5);
      ctx.fillRect(-len * 0.5 + 3, w * 0.5 - 1.5, len - 6, 1.5);
    }

    // Coupling gap + Obsidian Black Peterbilt Tractor Cab
    ctx.fillStyle = '#12161f';
    ctx.fillRect(len * 0.5 + 2, -w * 0.44, cabLen, w * 0.88);
    // Chrome grille bar + bright LED headlights
    ctx.fillStyle = '#eef4ff';
    ctx.fillRect(headX - 1.5, -w * 0.38, 2, 2.2);
    ctx.fillRect(headX - 1.5, w * 0.38 - 2.2, 2, 2.2);

    // Tiny amber cab clearance dots
    ctx.fillStyle = '#ffb020';
    ctx.fillRect(len * 0.5 + cabLen * 0.55, -2.5, 1.5, 1.5);
    ctx.fillRect(len * 0.5 + cabLen * 0.55, 1.0, 1.5, 1.5);

    ctx.restore();
  }

  // Draw the dramatic side-profile Hero Class-8 Semi-Truck + 53' JS Transportation Trailer passing across foreground
  function drawHeroSideTrailer(rig, elapsed) {
    if (!rig || !rig.active) return;
    const s = rig.scale;
    const groundY = H * rig.yRatio;

    ctx.save();
    ctx.translate(rig.x, groundY);
    ctx.scale(rig.dir * s, s);

    // Subtle air-ride highway suspension micro-bounce
    const bounce = Math.sin(elapsed * 9) * 0.9;
    ctx.translate(0, bounce);

    // Long volumetric LED headlight cone piercing the midnight mist ahead (+X)
    const beamX = 112;
    const beamGrad = ctx.createLinearGradient(beamX, -28, beamX + 340, -18);
    beamGrad.addColorStop(0, 'rgba(255, 248, 230, 0.48)');
    beamGrad.addColorStop(0.28, 'rgba(205, 224, 255, 0.16)');
    beamGrad.addColorStop(1, 'rgba(205, 224, 255, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(beamX, -32);
    ctx.lineTo(beamX + 340, -78);
    ctx.lineTo(beamX + 340, 14);
    ctx.lineTo(beamX, -18);
    ctx.closePath();
    ctx.fill();

    // Glowing wet-asphalt reflection underneath full 18-wheeler
    const underGrad = ctx.createLinearGradient(-340, 0, 125, 0);
    underGrad.addColorStop(0, 'rgba(249, 115, 22, 0.25)');
    underGrad.addColorStop(0.7, 'rgba(15, 20, 30, 0.45)');
    underGrad.addColorStop(1, 'rgba(255, 240, 200, 0.32)');
    ctx.fillStyle = underGrad;
    ctx.fillRect(-340, 0, 470, 8);

    // Crimson taillight glow streak behind rear of 53' trailer (-330)
    const tailGlow = ctx.createLinearGradient(-330, -26, -455, -26);
    tailGlow.addColorStop(0, 'rgba(249, 115, 22, 0.58)');
    tailGlow.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = tailGlow;
    ctx.fillRect(-455, -36, 125, 22);

    // === 53-FOOT JS TRANSPORTATION TRAILER (-330 to -16) ===
    const tGrad = ctx.createLinearGradient(0, -108, 0, -24);
    tGrad.addColorStop(0, '#dde4ee');
    tGrad.addColorStop(0.55, '#c4cddb');
    tGrad.addColorStop(1, '#9ea8b8');
    ctx.fillStyle = tGrad;
    ctx.fillRect(-330, -108, 314, 84);

    // Subtle vertical aluminum panel ribs
    ctx.strokeStyle = 'rgba(10, 14, 22, 0.09)';
    ctx.lineWidth = 1;
    for (let px = -318; px < -20; px += 18) {
      ctx.beginPath();
      ctx.moveTo(px, -108);
      ctx.lineTo(px, -24);
      ctx.stroke();
    }

    // JS Signature Crimson + Obsidian Livery Band
    ctx.fillStyle = '#EA580C';
    ctx.fillRect(-330, -48, 314, 11);
    ctx.fillStyle = '#0b192c';
    ctx.fillRect(-330, -37, 314, 6);

    // Crisp Brand Wordmark on 53' Trailer Side
    ctx.save();
    if (rig.dir < 0) {
      // Flip text back upright if traveling right-to-left
      ctx.scale(-1, 1);
      ctx.fillStyle = '#0a0d14';
      ctx.font = '800 22px "Barlow Condensed", Impact, sans-serif';
      ctx.fillText('JS TRANSPORTATION', 78, -68);
      ctx.fillStyle = '#EA580C';
      ctx.font = '700 8px monospace';
      ctx.fillText('KANSAS CITY · 48 STATES · EST. 2008', 78, -56);
    } else {
      ctx.fillStyle = '#0a0d14';
      ctx.font = '800 22px "Barlow Condensed", Impact, sans-serif';
      ctx.fillText('JS TRANSPORTATION', -285, -68);
      ctx.fillStyle = '#EA580C';
      ctx.font = '700 8px monospace';
      ctx.fillText('KANSAS CITY · 48 STATES · EST. 2008', -285, -56);
    }
    ctx.restore();

    // Aerodynamic Dark Trailer Side Skirt + Amber LED Markers
    ctx.fillStyle = '#0e1118';
    ctx.fillRect(-248, -24, 165, 14);
    ctx.fillStyle = '#ffb020';
    [-324, -180, -24].forEach((mx) => {
      ctx.fillRect(mx, -26, 4, 2.5);
    });
    // Rear Red Tail LED
    ctx.fillStyle = '#ff223c';
    ctx.fillRect(-332, -32, 3, 7);

    // === CLASS-8 LONG-NOSE PETERBILT TRACTOR (-12 to +116) ===
    // Chassis frame
    ctx.fillStyle = '#0d1016';
    ctx.fillRect(-44, -22, 158, 10);

    // High-roof sleeper + aerodynamic curved roof fairing
    ctx.fillStyle = '#11151e';
    ctx.beginPath();
    ctx.moveTo(-12, -24);
    ctx.lineTo(-12, -106);
    ctx.quadraticCurveTo(18, -104, 48, -82);
    ctx.lineTo(54, -82);
    ctx.lineTo(54, -24);
    ctx.closePath();
    ctx.fill();

    // Long sculpted hood + curved fender
    ctx.fillStyle = '#0d1119';
    ctx.fillRect(54, -64, 56, 40);
    // Chrome + Crimson hood pinstripe
    ctx.fillStyle = '#e6edf7';
    ctx.fillRect(-10, -52, 118, 2);
    ctx.fillStyle = '#EA580C';
    ctx.fillRect(-10, -49, 118, 3);

    // Tinted cab windshield + side window
    ctx.fillStyle = '#1e2c42';
    ctx.fillRect(28, -76, 22, 18);
    // Chrome visor
    ctx.fillStyle = '#dfe7f2';
    ctx.fillRect(46, -81, 10, 4);

    // Tall Chrome Vertical Exhaust Stack + Miter Tip
    ctx.fillStyle = '#eef4fb';
    ctx.fillRect(21, -118, 4.5, 92);
    ctx.fillRect(19, -121, 5, 4);

    // Polished Aluminum Cylindrical Fuel Tank
    const tankGrad = ctx.createLinearGradient(0, -26, 0, -10);
    tankGrad.addColorStop(0, '#eef4fb');
    tankGrad.addColorStop(0.5, '#9aa5b6');
    tankGrad.addColorStop(1, '#4b5563');
    ctx.fillStyle = tankGrad;
    ctx.fillRect(14, -25, 48, 14);

    // Chrome Radiator Grille + Curved Front Bumper + Bright LED Headlight
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(108, -66, 6, 44);
    ctx.fillRect(106, -24, 14, 12);
    ctx.fillStyle = '#fff9e6';
    ctx.fillRect(111, -34, 5, 6);

    // Amber Roof Clearance Lights
    ctx.fillStyle = '#ffb020';
    ctx.fillRect(48, -84, 5, 2.5);

    // Spinning Polished Chrome Alcoa Wheels (Trailer Tandems + Tractor Drive Tandems + Steer)
    const wheelXs = [-306, -278, -36, -8, 92];
    const spin = elapsed * 18;
    wheelXs.forEach((wx) => {
      ctx.save();
      ctx.translate(wx, -11);
      ctx.beginPath();
      ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
      ctx.fillStyle = '#0c0e13';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, 7.2, 0, Math.PI * 2);
      ctx.fillStyle = '#dce4ef';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = '#1f2937';
      ctx.fill();
      // Rotating lug highlights
      ctx.fillStyle = '#1f2937';
      for (let k = 0; k < 5; k++) {
        const a = spin + (k / 5) * Math.PI * 2;
        ctx.fillRect(Math.cos(a) * 4.8 - 0.8, Math.sin(a) * 4.8 - 0.8, 1.6, 1.6);
      }
      ctx.restore();
    });

    ctx.restore();
  }

  // Draw the HUGE cinematic Transition 18-Wheeler & 53' JS Trailer that physically pulls open the website!
  function drawTransitionCarrierTruck(progress, elapsed) {
    // Fast-response torque launch so the truck & website reveal begin moving immediately on tap!
    const ease = 1 - Math.pow(1 - progress, 2.35);

    const scale = W < 640
      ? Math.max(0.76, Math.min(1.05, W / 390))
      : Math.max(1.75, Math.min(2.55, H / 360));

    // Trailer local span is [-330 .. +120] => total length 450 * scale
    const trailerRearLocal = -330;
    const truckNoseLocal = 120;
    const totalSpanPx = (truckNoseLocal - trailerRearLocal) * scale;

    // Start with front cab already bursting onto the left edge so movement is immediate on mobile & desktop
    const startCenterX = -truckNoseLocal * scale + 35;
    const endCenterX = W - trailerRearLocal * scale + 60;
    const truckX = startCenterX + (endCenterX - startCenterX) * ease;

    // The exact vertical reveal seam follows right behind the trailer's rear tail-lights!
    const revealX = Math.max(0, Math.min(W + 40, truckX + trailerRearLocal * scale + 24 * scale));

    return { truckX, scale, revealX, totalSpanPx };
  }

  function paintTransitionTruckSprite(truckX, scale, elapsed) {
    const groundY = H * 0.67;

    ctx.save();
    ctx.translate(truckX, groundY);
    ctx.scale(scale, scale);

    // Subtle heavy-torque diesel engine vibration
    const rumble = Math.sin(elapsed * 42) * 0.45;
    ctx.translate(0, rumble);

    // 1. High-speed crimson + white aerodynamic slipstream curtain trailing the rear bumper (blends wipe seam!)
    const wakeGrad = ctx.createLinearGradient(-330, 0, -430, 0);
    wakeGrad.addColorStop(0, 'rgba(234, 88, 12, 0.48)');
    wakeGrad.addColorStop(0.35, 'rgba(249, 115, 22, 0.16)');
    wakeGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = wakeGrad;
    ctx.fillRect(-430, -H / scale, 106, (H * 2) / scale);

    // Horizontal wind-speed streaks trailing off top & bottom of 53' trailer
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    [-108, -94, -52, -24, -10].forEach((sy, idx) => {
      const len = 65 + (idx % 3) * 35;
      ctx.fillRect(-330 - len, sy, len, 1.3);
    });

    // 2. Massive blazing twin LED headlight beams slicing far ahead into the intro sky (+X)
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

    // Dark grounded shadow under entire 18-wheeler
    ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
    ctx.fillRect(-335, -3, 460, 11);

    // 3. GIANT 53-FOOT JS TRANSPORTATION TRAILER (-330 to -14)
    const tGrad = ctx.createLinearGradient(0, -114, 0, -24);
    tGrad.addColorStop(0, '#eef2f7');
    tGrad.addColorStop(0.55, '#d5dde8');
    tGrad.addColorStop(1, '#aeb8c7');
    ctx.fillStyle = tGrad;
    ctx.fillRect(-330, -114, 316, 90);

    // Aluminum top/bottom rub rails & panel ribs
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

    // Bold JS Crimson + Obsidian Livery Band
    ctx.fillStyle = '#EA580C';
    ctx.fillRect(-330, -52, 316, 13);
    ctx.fillStyle = '#0b192c';
    ctx.fillRect(-330, -39, 316, 7);

    // Hexagonal JS Emblem on Trailer Front Quarter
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

    // Crisp Brand Wordmark & DOT Authority on Trailer Side
    ctx.fillStyle = '#0b192c';
    ctx.font = '800 25px "Barlow Condensed", Impact, sans-serif';
    ctx.fillText('JS TRANSPORTATION', -266, -77);
    ctx.fillStyle = '#EA580C';
    ctx.font = '700 8.2px monospace';
    ctx.fillText('KANSAS CITY, KS  //  48 STATES  //  EST. 2008', -266, -63);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 6.8px monospace';
    ctx.fillText('USDOT 1721987  •  MC 633631  •  (913) 422-6657', -266, -43.5);

    // DOT Red/White Reflective Conspicuity Tape + Aero Skirt + Amber Markers + Red Tail LEDs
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

    // 4. GIANT CLASS-8 PETERBILT LONG-NOSE TRACTOR (-12 to +120)
    ctx.fillStyle = '#0c0f16';
    ctx.fillRect(-44, -22, 160, 10);

    // Sleeper Cab + Curved Aero Fairing
    ctx.fillStyle = '#111620';
    ctx.beginPath();
    ctx.moveTo(-12, -24);
    ctx.lineTo(-12, -112);
    ctx.quadraticCurveTo(20, -108, 50, -86);
    ctx.lineTo(56, -86);
    ctx.lineTo(56, -24);
    ctx.closePath();
    ctx.fill();

    // Sculpted Long Hood + Wheel Arch
    ctx.fillStyle = '#0d111a';
    ctx.fillRect(56, -68, 56, 44);
    ctx.fillStyle = '#eef4fb';
    ctx.fillRect(-10, -54, 120, 2.2);
    ctx.fillStyle = '#EA580C';
    ctx.fillRect(-10, -51, 120, 3.5);

    // Tinted Cab Glass + Chrome Sun Visor + West Coast Mirror
    ctx.fillStyle = '#1c2b44';
    ctx.fillRect(28, -80, 24, 20);
    ctx.fillStyle = '#e5edf7';
    ctx.fillRect(48, -85, 11, 4.5);
    ctx.fillRect(49, -76, 2.5, 16);

    // Tall Polished Chrome Exhaust Stack + Miter Tip
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(20, -124, 5, 98);
    ctx.fillRect(18, -128, 5.5, 4.5);

    // Polished Cylindrical Aluminum Fuel Tank + Straps
    const tankGrad = ctx.createLinearGradient(0, -26, 0, -9);
    tankGrad.addColorStop(0, '#f4f7fb');
    tankGrad.addColorStop(0.5, '#9aa5b6');
    tankGrad.addColorStop(1, '#3f4756');
    ctx.fillStyle = tankGrad;
    ctx.fillRect(14, -26, 50, 15);
    ctx.fillStyle = '#ffffff';
    [22, 40, 56].forEach((sx) => ctx.fillRect(sx, -26, 2, 15));

    // Iconic Chrome Grille + Heavy Front Bumper + Blazing LED Headlight
    ctx.fillStyle = '#f4f7fb';
    ctx.fillRect(110, -70, 7, 46);
    ctx.fillRect(108, -24, 15, 13);
    ctx.fillStyle = '#fff9e6';
    ctx.fillRect(113, -36, 6, 7);
    ctx.fillStyle = '#ffb020';
    ctx.fillRect(50, -88, 6, 3);

    // High-Speed Spinning Polished Silver Alcoa Wheels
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
    const speedBoost = launched ? 1 + launchProgress * 3.2 : 1;

    // Clear entire canvas so area behind the passing transition truck reveals the REAL website underneath!
    ctx.clearRect(0, 0, W, H);

    // Compute live truck-wipe reveal boundary when PRESS TO START has been clicked
    const transitionState = launched && !reducedMotion
      ? drawTransitionCarrierTruck(launchProgress, elapsed)
      : null;
    const revealX = transitionState ? transitionState.revealX : 0;

    // Clip the midnight aerial intro backdrop to [revealX .. W] so everything behind the truck shows the live site!
    ctx.save();
    ctx.beginPath();
    ctx.rect(revealX, 0, Math.max(0, W - revealX), H);
    ctx.clip();

    // 1. Deep midnight obsidian sky-to-asphalt backdrop
    const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.48, 40, W * 0.5, H * 0.5, Math.max(W, H) * 0.85);
    bgGrad.addColorStop(0, '#0c111b');
    bgGrad.addColorStop(0.55, '#07090e');
    bgGrad.addColorStop(1, '#071120');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // 2. Subtle aerial Kansas City night grid lights
    for (let i = 0; i < cityLights.length; i++) {
      const l = cityLights[i];
      const pulse = reducedMotion ? 1 : 0.72 + 0.28 * Math.sin(elapsed * 2.1 + l.twinkleOffset);
      ctx.globalAlpha = l.alpha * pulse;
      ctx.fillStyle = l.color;
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 3. Glowing Aerial Interstate Highways (Main I-70 Diagonal + Crossing I-35 Highway)
    const mainAngle = -0.17;
    const crossAngle = 1.36;
    const span = Math.hypot(W, H) * 1.25;

    function drawHighwayCorridor(angle, roadWidth, isMain) {
      ctx.save();
      ctx.translate(W * 0.5, H * 0.5);
      ctx.rotate(angle);

      // Warm ambient highway corridor glow
      const glowGrad = ctx.createLinearGradient(0, -roadWidth * 1.4, 0, roadWidth * 1.4);
      glowGrad.addColorStop(0, 'rgba(245, 158, 11, 0)');
      glowGrad.addColorStop(0.5, isMain ? 'rgba(234, 88, 12, 0.14)' : 'rgba(245, 158, 11, 0.10)');
      glowGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = glowGrad;
      ctx.fillRect(-span * 0.5, -roadWidth * 1.4, span, roadWidth * 2.8);

      // Asphalt deck
      ctx.fillStyle = 'rgba(12, 15, 22, 0.92)';
      ctx.fillRect(-span * 0.5, -roadWidth * 0.5, span, roadWidth);

      // Center median amber line + outer silver shoulder lines
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-span * 0.5, 0);
      ctx.lineTo(span * 0.5, 0);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = 1;
      ctx.setLineDash([12, 18]);
      [-roadWidth * 0.25, roadWidth * 0.25].forEach((ly) => {
        ctx.beginPath();
        ctx.moveTo(-span * 0.5, ly);
        ctx.lineTo(span * 0.5, ly);
        ctx.stroke();
      });
      ctx.setLineDash([]);

      // Warm golden highway streetlight nodes along corridor edges
      for (let lx = -span * 0.48; lx < span * 0.48; lx += 84) {
        [-roadWidth * 0.54, roadWidth * 0.54].forEach((ly) => {
          const halo = ctx.createRadialGradient(lx, ly, 0.5, lx, ly, 16);
          halo.addColorStop(0, 'rgba(255, 210, 130, 0.85)');
          halo.addColorStop(0.4, 'rgba(245, 158, 11, 0.22)');
          halo.addColorStop(1, 'rgba(245, 158, 11, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(lx, ly, 16, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // Moving aerial semi-trucks & 53' trailers on this corridor
      for (let i = 0; i < aerialRigs.length; i++) {
        const r = aerialRigs[i];
        if ((isMain && r.type !== 'main') || (!isMain && r.type !== 'cross')) continue;
        if (!reducedMotion) {
          r.progress += (r.dir * r.speed * speedBoost * dt) / span;
          if (r.progress > 1.1) r.progress -= 1.2;
          if (r.progress < -0.1) r.progress += 1.2;
        }
        const rx = (r.progress - 0.5) * span;
        ctx.save();
        ctx.translate(rx, r.laneOffset);
        if (r.dir < 0) ctx.rotate(Math.PI);
        drawAerialSemiRig(r);
        ctx.restore();
      }

      ctx.restore();
    }

    drawHighwayCorridor(crossAngle, 44, false);
    drawHighwayCorridor(mainAngle, 76, true);

    // 4. Subtle foreground highway horizon strip + passing hero side-profile 18-wheeler & 53' JS Trailer
    const groundY = H * (heroPassRig ? heroPassRig.yRatio : 0.76);
    const roadRibbon = ctx.createLinearGradient(0, groundY - 12, 0, groundY + 34);
    roadRibbon.addColorStop(0, 'rgba(255,255,255,0)');
    roadRibbon.addColorStop(0.35, 'rgba(234, 88, 12, 0.14)');
    roadRibbon.addColorStop(0.42, 'rgba(255, 255, 255, 0.16)');
    roadRibbon.addColorStop(1, 'rgba(11, 25, 44, 0)');
    ctx.fillStyle = roadRibbon;
    ctx.fillRect(0, groundY - 12, W, 46);

    if (heroPassRig) {
      if (!reducedMotion) {
        if (heroPassRig.active) {
          heroPassRig.x += heroPassRig.dir * heroPassRig.speed * speedBoost * dt;
          const offRight = heroPassRig.dir > 0 && heroPassRig.x - 420 * heroPassRig.scale > W + 120;
          const offLeft = heroPassRig.dir < 0 && heroPassRig.x + 420 * heroPassRig.scale < -120;
          if (offRight || offLeft) {
            heroPassRig.active = false;
            nextHeroPassAt = elapsed + 1.4;
          }
        } else if (elapsed >= nextHeroPassAt) {
          heroPassRig.active = true;
          heroPassRig.dir = heroPassRig.dir > 0 ? -1 : 1;
          heroPassRig.x = heroPassRig.dir > 0 ? -420 * heroPassRig.scale : W + 420 * heroPassRig.scale;
        }
      } else {
        heroPassRig.active = true;
        heroPassRig.dir = 1;
        heroPassRig.x = W * 0.56;
      }
      drawHeroSideTrailer(heroPassRig, elapsed);
    }

    // 5. Dramatic radial cinema vignette focusing attention onto center JS brand & PRESS TO START
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.46, Math.min(W, H) * 0.18, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
    vig.addColorStop(0, 'rgba(11, 25, 44, 0.28)');
    vig.addColorStop(0.65, 'rgba(11, 25, 44, 0.55)');
    vig.addColorStop(1, 'rgba(7, 17, 32, 0.92)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    // End intro backdrop clip
    ctx.restore();

    // 6. On PRESS TO START: render the GIANT 18-Wheeler & 53' JS Trailer roaring across the wipe seam!
    if (transitionState) {
      paintTransitionTruckSprite(transitionState.truckX, transitionState.scale, elapsed);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  rafId = requestAnimationFrame(render);
}
