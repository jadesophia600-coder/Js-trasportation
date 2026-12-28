/**
 * JS TRANSPORTATION — FALLEN-BREED-STYLE CINEMATIC AERIAL JS INTERCHANGE & 3D DRONE-DIVE INTRO
 * High-altitude photorealistic midnight city grid whose illuminated interstate highways form "JS",
 * with live glowing highway traffic lights, drifting atmospheric night clouds, pure black cinema
 * letterbox bars, and a full 60fps 3D altitude cloud-dive straight into the live website on PRESS TO START.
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

  // Synthesized Fallen-Breed-style cinematic altitude dive: deep sub-bass swell + atmospheric wind rush
  function playDiveAudio() {
    if (!soundEnabled || reducedMotion) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      // Deep cinematic sub-bass descent pulse
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc2.type = 'triangle';
      osc.frequency.setValueAtTime(64, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 1.55);
      osc2.frequency.setValueAtTime(128, now);
      osc2.frequency.exponentialRampToValueAtTime(52, now + 1.4);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.15, now + 0.25);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.85);

      osc.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc2.start(now);
      osc.stop(now + 1.9);
      osc2.stop(now + 1.9);

      // High-altitude cloud wind-rush whoosh sweeping upward in filter cutoff during dive
      const dur = 1.75;
      const bufferSize = Math.floor(ctx.sampleRate * dur);
      const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuf;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(220, now);
      filter.frequency.exponentialRampToValueAtTime(1400, now + 1.1);
      filter.frequency.exponentialRampToValueAtTime(320, now + 1.7);
      filter.Q.value = 1.1;

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.linearRampToValueAtTime(0.075, now + 0.45);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.72);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + dur);
    } catch {
      // Audio optional
    }
  }

  function triggerStart(immediate = false) {
    if (launched) return;
    launched = true;
    launchTime = performance.now();

    if (!immediate) playDiveAudio();

    gate.classList.add('is-launching');

    const diveDurationMs = W < 640 ? 1550 : 1850;
    const delay = immediate || reducedMotion ? 160 : diveDurationMs + 80;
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
  // 60FPS CINEMA DRONE ENGINE: GLOWING "JS" INTERCHANGE + TRAFFIC + CLOUD DIVE
  // =========================================================================
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const bgWrap = document.getElementById('jsIntroBg');
  const bgImgEl = bgWrap ? bgWrap.querySelector('img') : null;
  const aerialImg = bgImgEl || new Image();
  let aerialReady = Boolean(aerialImg.complete && aerialImg.naturalWidth > 0);
  if (!aerialReady) {
    aerialImg.addEventListener(
      'load',
      () => {
        aerialReady = true;
        gate.classList.add('is-canvas-ready');
      },
      { once: true }
    );
    if (!bgImgEl) aerialImg.src = 'assets/images/intro-aerial-city.jpg';
  } else {
    gate.classList.add('is-canvas-ready');
  }

  let W = 0;
  let H = 0;
  let DPR = 1;
  let startTs = performance.now();

  // Subtle realistic highway light-trails flowing along the "J" and "S" interstate curves
  // Normalized [0..1] polyline paths matching the real glowing highways in intro-aerial-city.jpg!
  const jHighwayPath = [
    { x: 0.415, y: 0.0 },
    { x: 0.417, y: 0.25 },
    { x: 0.418, y: 0.56 },
    { x: 0.412, y: 0.72 },
    { x: 0.355, y: 0.785 },
    { x: 0.245, y: 0.805 },
    { x: 0.145, y: 0.895 },
    { x: 0.065, y: 1.0 },
  ];

  const sHighwayPath = [
    { x: 0.885, y: 0.0 },
    { x: 0.755, y: 0.17 },
    { x: 0.625, y: 0.215 },
    { x: 0.545, y: 0.315 },
    { x: 0.568, y: 0.435 },
    { x: 0.685, y: 0.52 },
    { x: 0.735, y: 0.645 },
    { x: 0.705, y: 0.77 },
    { x: 0.595, y: 0.80 },
    { x: 0.51, y: 0.79 },
  ];

  let trafficPulses = [];
  let cloudLayers = [];
  let diveStreaks = [];
  let highPlane = { x: -0.14, y: 0.26, vx: 0.052, vy: 0.011 };

  function samplePolyline(pts, t) {
    const clamped = Math.max(0, Math.min(1, t));
    const segs = pts.length - 1;
    const raw = clamped * segs;
    const idx = Math.min(segs - 1, Math.floor(raw));
    const frac = raw - idx;
    const a = pts[idx];
    const b = pts[idx + 1];
    return {
      x: a.x + (b.x - a.x) * frac,
      y: a.y + (b.y - a.y) * frac,
      angle: Math.atan2(b.y - a.y, b.x - a.x),
    };
  }

  function seedScene() {
    // 1. Realistic micro-scale glowing semi-truck headlights & taillights gliding along the J & S highways
    trafficPulses = [];
    for (let i = 0; i < 16; i++) {
      const isJ = i < 8;
      trafficPulses.push({
        path: isJ ? jHighwayPath : sHighwayPath,
        t: (i % 8) / 8 + Math.random() * 0.05,
        dir: i % 2 === 0 ? 1 : -1,
        laneShift: i % 2 === 0 ? 0.0045 : -0.0045,
        speed: 0.042 + Math.random() * 0.024,
        warm: Math.random() < 0.72,
      });
    }

    // 2. Multi-altitude atmospheric night clouds that drift lazily in idle & rush past lens during 3D dive!
    cloudLayers = [
      { x: 0.14, y: 0.18, r: 0.34, vx: 0.008, depth: 1.35, alpha: 0.24 },
      { x: 0.86, y: 0.20, r: 0.36, vx: 0.006, depth: 1.5, alpha: 0.25 },
      { x: 0.16, y: 0.82, r: 0.35, vx: 0.007, depth: 1.45, alpha: 0.22 },
      { x: 0.84, y: 0.84, r: 0.38, vx: 0.005, depth: 1.65, alpha: 0.24 },
      { x: 0.46, y: 0.36, r: 0.26, vx: 0.011, depth: 2.1, alpha: 0.14 },
      { x: 0.56, y: 0.64, r: 0.28, vx: 0.009, depth: 2.25, alpha: 0.15 },
    ];

    // 3. Radial golden highway speed-light streaks visible during the 3D altitude dive
    diveStreaks = [];
    for (let i = 0; i < 42; i++) {
      diveStreaks.push({
        angle: (i / 42) * Math.PI * 2 + (Math.random() - 0.5) * 0.12,
        dist: 0.08 + Math.random() * 0.38,
        len: 0.06 + Math.random() * 0.16,
        warm: Math.random() < 0.76,
      });
    }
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

  let prevTs = performance.now();

  function render(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(render);

    const dt = Math.min((now - prevTs) / 1000, 0.05);
    prevTs = now;
    const elapsed = (now - startTs) / 1000;

    const diveDuration = W < 640 ? 1520 : 1820;
    const diveProgress = launched ? Math.min(1, (now - launchTime) / diveDuration) : 0;

    // Smooth cinema dive curve: gentle start -> thrilling exponential plunge -> seamless dissolve into live site!
    const diveEase = diveProgress < 0.5
      ? 2 * diveProgress * diveProgress
      : 1 - Math.pow(-2 * diveProgress + 2, 3) / 2;

    // Canvas fades smoothly out across the final 24% of the dive to reveal the live JS Hero underneath!
    const masterOpacity = launched && !reducedMotion
      ? Math.max(0, 1 - Math.max(0, (diveProgress - 0.72) / 0.28))
      : 1;

    ctx.clearRect(0, 0, W, H);
    if (masterOpacity <= 0.005) return;

    ctx.save();
    ctx.globalAlpha = masterOpacity;

    // Base midnight slate fallback when canvas owns stage
    if (aerialReady) {
      ctx.fillStyle = '#050a14';
      ctx.fillRect(0, 0, W, H);
    }

    // 1. High-Altitude Photorealistic "JS" Night-City Interchange with Idle Drone Orbit + 3D Plunge Zoom
    const idleZoom = reducedMotion ? 1.03 : 1.035 + Math.sin(elapsed * 0.24) * 0.02;
    const plungeZoom = launched && !reducedMotion ? idleZoom + Math.pow(diveEase, 1.85) * 5.2 : idleZoom;
    const idleDriftX = reducedMotion || launched ? 0 : Math.sin(elapsed * 0.17) * 9;
    const idleDriftY = reducedMotion || launched ? 0 : Math.cos(elapsed * 0.15) * 6;
    const plungeRoll = launched && !reducedMotion ? Math.sin(diveProgress * Math.PI) * 0.048 : Math.sin(elapsed * 0.12) * 0.008;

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
    ctx.translate(W * 0.5 + idleDriftX, H * 0.5 + idleDriftY);
    ctx.rotate(plungeRoll);
    ctx.scale(plungeZoom, plungeZoom);

    if (aerialReady && aerialImg.naturalWidth > 0) {
      ctx.drawImage(aerialImg, -baseW * 0.5, -baseH * 0.5, baseW, baseH);
    }

    // 2. Live Photorealistic Moving Headlight / Taillight Traffic Gliding Along the Glowing "JS" Highways!
    const trafficSpeedBoost = launched ? 1 + diveEase * 3.5 : 1;
    for (let i = 0; i < trafficPulses.length; i++) {
      const p = trafficPulses[i];
      if (!reducedMotion) {
        p.t += p.dir * p.speed * trafficSpeedBoost * dt;
        if (p.t > 1) p.t -= 1;
        if (p.t < 0) p.t += 1;
      }
      const pt = samplePolyline(p.path, p.t);
      const perpAngle = pt.angle + Math.PI * 0.5;
      const px = (pt.x + Math.cos(perpAngle) * p.laneShift - 0.5) * baseW;
      const py = (pt.y + Math.sin(perpAngle) * p.laneShift - 0.5) * baseH;
      const dirAngle = p.dir > 0 ? pt.angle : pt.angle + Math.PI;

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(dirAngle);

      // Soft warm headlight beam
      const beam = ctx.createLinearGradient(0, 0, 26, 0);
      beam.addColorStop(0, p.warm ? 'rgba(255, 244, 210, 0.78)' : 'rgba(235, 245, 255, 0.72)');
      beam.addColorStop(1, 'rgba(255, 220, 150, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(0, -1.2);
      ctx.lineTo(26, -5.5);
      ctx.lineTo(26, 5.5);
      ctx.lineTo(0, 1.2);
      ctx.closePath();
      ctx.fill();

      // Tiny crisp amber/red taillight streak behind
      const tail = ctx.createLinearGradient(0, 0, -18, 0);
      tail.addColorStop(0, 'rgba(249, 115, 22, 0.72)');
      tail.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = tail;
      ctx.fillRect(-18, -1.1, 18, 2.2);

      // Bright pinhead light core
      ctx.fillStyle = '#fff9eb';
      ctx.fillRect(-1.2, -1.1, 3.2, 2.2);

      ctx.restore();
    }

    ctx.restore();

    // 3. Multi-Depth High-Altitude Clouds (Drift gently in idle; physically part & rush past lens during 3D dive!)
    for (let i = 0; i < cloudLayers.length; i++) {
      const c = cloudLayers[i];
      if (!reducedMotion && !launched) {
        c.x += c.vx * dt;
        if (c.x > 1.35) c.x = -0.35;
      }
      const spread = launched && !reducedMotion ? 1 + diveEase * c.depth * 2.4 : 1;
      const cx = W * 0.5 + (c.x - 0.5) * W * spread;
      const cy = H * 0.5 + (c.y - 0.5) * H * spread;
      const cr = c.r * Math.max(W, H) * (launched ? 1 + diveEase * 0.8 : 1);
      const cloudAlpha = launched ? c.alpha * Math.max(0, 1 - diveProgress * 0.9) : c.alpha;

      const mist = ctx.createRadialGradient(cx, cy, cr * 0.05, cx, cy, cr);
      mist.addColorStop(0, `rgba(22, 34, 54, ${cloudAlpha})`);
      mist.addColorStop(0.55, `rgba(11, 20, 34, ${cloudAlpha * 0.45})`);
      mist.addColorStop(1, 'rgba(6, 12, 22, 0)');
      ctx.fillStyle = mist;
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3B. Passing High-Altitude Cargo Aircraft Silhouette + Blinking Wing Strobes (Fallen Breed Depth!)
    if (!reducedMotion) {
      highPlane.x += highPlane.vx * (launched ? 2.4 : 1) * dt;
      highPlane.y += highPlane.vy * (launched ? 2.4 : 1) * dt;
      if (highPlane.x > 1.22) {
        highPlane.x = -0.18;
        highPlane.y = 0.2 + Math.random() * 0.26;
      }
    }
    const px = highPlane.x * W;
    const py = highPlane.y * H;
    const planeScale = (W < 640 ? 0.65 : 1) * (launched ? 1 + diveEase * 1.4 : 1);
    const planeAlpha = launched ? Math.max(0, 1 - diveProgress * 1.6) : 0.92;
    if (planeAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = masterOpacity * planeAlpha;
      ctx.translate(px, py);
      ctx.rotate(Math.atan2(highPlane.vy * H, highPlane.vx * W));
      ctx.scale(planeScale, planeScale);

      // Soft cast shadow onto clouds below
      ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
      ctx.beginPath();
      ctx.ellipse(-8, 18, 28, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Sleek twin-jet cargo aircraft top-down silhouette
      ctx.fillStyle = '#070d18';
      ctx.beginPath();
      ctx.moveTo(26, 0);
      ctx.lineTo(6, -3.5);
      ctx.lineTo(-4, -26);
      ctx.lineTo(-10, -26);
      ctx.lineTo(-6, -3.5);
      ctx.lineTo(-20, -2.5);
      ctx.lineTo(-26, -10);
      ctx.lineTo(-29, -10);
      ctx.lineTo(-26, 0);
      ctx.lineTo(-29, 10);
      ctx.lineTo(-26, 10);
      ctx.lineTo(-20, 2.5);
      ctx.lineTo(-6, 3.5);
      ctx.lineTo(-10, 26);
      ctx.lineTo(-4, 26);
      ctx.lineTo(6, 3.5);
      ctx.closePath();
      ctx.fill();

      // Subtle moonlight highlight along fuselage spine
      ctx.fillStyle = 'rgba(226, 232, 240, 0.28)';
      ctx.fillRect(-20, -1, 42, 1.4);

      // Blinking FAA wingtip strobes (red port, green starboard, flashing white tail)
      const strobe = Math.sin(elapsed * 7.5) > 0.55;
      ctx.fillStyle = 'rgba(239, 68, 68, 0.9)';
      ctx.beginPath();
      ctx.arc(-7, -25.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(34, 197, 94, 0.9)';
      ctx.beginPath();
      ctx.arc(-7, 25.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
      if (strobe) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-25, 0, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3C. Terminal-Style Subtle Satellite Lock-On Crosshair Framing the Glowing "JS" Core
    const lockSize = Math.min(W, H) * (launched ? Math.max(0.18, 0.44 - diveEase * 0.24) : 0.46 + Math.sin(elapsed * 1.4) * 0.012);
    const lockAlpha = launched ? Math.max(0, 0.52 - diveProgress * 0.75) : 0.28;
    if (lockAlpha > 0.01) {
      const lx = W * 0.5 - lockSize * 0.58;
      const ly = H * 0.5 - lockSize * 0.42;
      const lw = lockSize * 1.16;
      const lh = lockSize * 0.84;
      const arm = 18;
      ctx.save();
      ctx.strokeStyle = launched ? `rgba(249, 115, 22, ${lockAlpha + 0.35})` : `rgba(255, 255, 255, ${lockAlpha})`;
      ctx.lineWidth = 1.25;
      // 4 crisp corner brackets
      ctx.beginPath();
      ctx.moveTo(lx, ly + arm); ctx.lineTo(lx, ly); ctx.lineTo(lx + arm, ly);
      ctx.moveTo(lx + lw - arm, ly); ctx.lineTo(lx + lw, ly); ctx.lineTo(lx + lw, ly + arm);
      ctx.moveTo(lx, ly + lh - arm); ctx.lineTo(lx, ly + lh); ctx.lineTo(lx + arm, ly + lh);
      ctx.moveTo(lx + lw - arm, ly + lh); ctx.lineTo(lx + lw, ly + lh); ctx.lineTo(lx + lw, ly + lh - arm);
      ctx.stroke();

      // Subtle satellite coordinate stamp above top-left bracket
      ctx.fillStyle = `rgba(226, 232, 240, ${lockAlpha + 0.14})`;
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.fillText(launched ? 'TARGET LOCK // ENGAGING KC CORRIDOR' : '39.0608 N · 94.8191 W // KC INTERCHANGE', lx, ly - 8);
      ctx.restore();
    }

    // 4. Radial Golden Highway Speed-Streaks & Cloud-Break Bloom During High-Speed 3D Altitude Dive!
    if (launched && !reducedMotion && diveProgress > 0.08) {
      const streakIntensity = Math.sin(Math.min(1, (diveProgress - 0.08) / 0.82) * Math.PI);
      const maxR = Math.hypot(W, H) * 0.62;
      ctx.save();
      ctx.translate(W * 0.5, H * 0.5);
      for (let i = 0; i < diveStreaks.length; i++) {
        const s = diveStreaks[i];
        const rStart = (s.dist + diveEase * 0.65) * maxR;
        const rEnd = rStart + (s.len + diveEase * 0.25) * maxR;
        const x1 = Math.cos(s.angle) * rStart;
        const y1 = Math.sin(s.angle) * rStart;
        const x2 = Math.cos(s.angle) * rEnd;
        const y2 = Math.sin(s.angle) * rEnd;

        const sg = ctx.createLinearGradient(x1, y1, x2, y2);
        const col = s.warm ? '255, 196, 110' : '220, 236, 255';
        sg.addColorStop(0, `rgba(${col}, 0)`);
        sg.addColorStop(0.5, `rgba(${col}, ${(0.28 * streakIntensity).toFixed(3)})`);
        sg.addColorStop(1, `rgba(${col}, 0)`);
        ctx.strokeStyle = sg;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.restore();

      // Atmospheric cloud-break lens bloom near peak dive before revealing live hero
      const bloomAlpha = Math.sin(Math.min(1, Math.max(0, (diveProgress - 0.42) / 0.5)) * Math.PI) * 0.34;
      if (bloomAlpha > 0.01) {
        const bloom = ctx.createRadialGradient(W * 0.5, H * 0.5, 10, W * 0.5, H * 0.5, Math.max(W, H) * 0.68);
        bloom.addColorStop(0, `rgba(255, 215, 160, ${bloomAlpha})`);
        bloom.addColorStop(0.45, `rgba(11, 25, 44, ${bloomAlpha * 0.7})`);
        bloom.addColorStop(1, 'rgba(5, 10, 20, 0)');
        ctx.fillStyle = bloom;
        ctx.fillRect(0, 0, W, H);
      }
    }

    // 5. Center Readability Depth Halo & Pure Cinema Vignette
    const wordmarkShade = ctx.createRadialGradient(W * 0.5, H * 0.5, 12, W * 0.5, H * 0.5, Math.min(W, H) * 0.42);
    wordmarkShade.addColorStop(0, 'rgba(4, 10, 20, 0.34)');
    wordmarkShade.addColorStop(0.65, 'rgba(4, 10, 20, 0.14)');
    wordmarkShade.addColorStop(1, 'rgba(4, 10, 20, 0)');
    ctx.fillStyle = wordmarkShade;
    ctx.fillRect(0, 0, W, H);

    const edgeVig = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.32, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
    edgeVig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    edgeVig.addColorStop(1, 'rgba(0, 0, 0, 0.74)');
    ctx.fillStyle = edgeVig;
    ctx.fillRect(0, 0, W, H);

    // 6. Terminal Industries Chamfered Cinema Aperture Shutters Opening Smoothly at Dive Climax!
    if (launched && !reducedMotion && diveProgress > 0.58) {
      const slitT = Math.min(1, (diveProgress - 0.58) / 0.34);
      const slitEase = 1 - Math.pow(1 - slitT, 3);
      const apertureH = H * 0.5 * (1 - slitEase);
      if (apertureH > 2) {
        ctx.fillStyle = 'rgba(7, 15, 28, 0.92)';
        ctx.fillRect(0, 0, W, apertureH);
        ctx.fillRect(0, H - apertureH, W, apertureH);
        ctx.fillStyle = 'rgba(249, 115, 22, 0.75)';
        ctx.fillRect(0, apertureH - 1.5, W, 1.5);
        ctx.fillRect(0, H - apertureH, W, 1.5);
      }
    }

    ctx.restore();
  }

  resize();
  window.addEventListener('resize', resize);
  rafId = requestAnimationFrame(render);
}
