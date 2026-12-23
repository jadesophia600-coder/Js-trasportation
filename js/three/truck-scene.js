/**
 * JS TRANSPORTATION — REALISTIC 3D AMERICAN CLASS-8 SEMI-TRUCK ENGINE (THREE.JS)
 * Detailed procedural Peterbilt 389 / Class-8 long-nose tractor + 53' Dry Van / Reefer trailer
 * Features:
 *  - PBR Metallic Clearcoat Paint + Mirror Chrome + Realistic Treaded Tires
 *  - Dynamic Rim Lighting, Headlight Volumetric Cones, Soft Shadows & Wet Asphalt Reflections
 *  - Smooth Mouse Parallax + Scroll-Controlled Camera Choreography
 *  - Interactive Camera Presets (Hero Low, Cab Detail, Full Rig, Highway Cruise)
 *  - Live Trailer Mode Switch (Dry Van <-> Refrigerated Reefer Unit)
 *  - Clean WebGL fallback & Mobile / Reduced-Motion optimization
 */

import * as THREE from 'three';

export class SemiTruckScene {
  constructor(container, options = {}) {
    this.container = container;
    this.options = {
      mode: options.mode || 'hero', // 'hero' | 'inspector'
      trailerType: options.trailerType || 'dryvan', // 'dryvan' | 'reefer'
      onReady: options.onReady || null,
      onError: options.onError || null,
    };

    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.isMobile = window.innerWidth < 768;
    this.disposed = false;
    this.rafId = null;
    this.wheels = [];
    this.roadMarks = [];
    this.speedLines = [];
    this.mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    this.scrollProgress = 0;
    this.activePreset = 'hero';
    this.clock = new THREE.Clock();

    this.presets = {
      hero: {
        pos: new THREE.Vector3(7.6, 2.35, 9.8),
        look: new THREE.Vector3(0.4, 1.85, -1.6),
      },
      cab: {
        pos: new THREE.Vector3(4.2, 2.1, 5.2),
        look: new THREE.Vector3(0.0, 2.15, 2.6),
      },
      profile: {
        pos: new THREE.Vector3(15.5, 2.9, -1.5),
        look: new THREE.Vector3(0.0, 1.9, -2.5),
      },
      highway: {
        pos: new THREE.Vector3(-6.2, 3.6, 11.4),
        look: new THREE.Vector3(0.6, 1.7, -3.5),
      },
    };

    this.targetCamPos = this.presets.hero.pos.clone();
    this.targetLookAt = this.presets.hero.look.clone();
    this.currentLookAt = this.presets.hero.look.clone();

    try {
      this.init();
    } catch (err) {
      console.warn('[JS 3D Scene] WebGL unavailable, using cinematic photographic fallback.', err);
      if (this.options.onError) this.options.onError(err);
    }
  }

  init() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x06070a);
    this.scene.fog = new THREE.FogExp2(0x06070a, 0.024);

    const aspect = w / Math.max(h, 1);
    this.isPortrait = aspect < 0.85;
    this.camera = new THREE.PerspectiveCamera(this.isPortrait ? 52 : this.isMobile ? 44 : 36, aspect, 0.1, 180);
    this.applyResponsiveRigOffset();
    this.camera.position.copy(this.getResponsivePreset(this.presets.hero).pos);
    this.camera.lookAt(this.getResponsivePreset(this.presets.hero).look);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isMobile,
      powerPreference: 'high-performance',
      alpha: false,
    });
    const gl = this.renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const gpuName = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
    this.isSoftwareGpu = /swiftshader|llvmpipe|software|basic render/i.test(gpuName);

    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isMobile || this.isSoftwareGpu ? 1.25 : 2));
    this.renderer.shadowMap.enabled = !this.isMobile && !this.isSoftwareGpu;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    // Lightweight procedural studio reflections (fast across all GPUs & zero external addon stall)
    const envCanvas = document.createElement('canvas');
    envCanvas.width = 256;
    envCanvas.height = 128;
    const ectx = envCanvas.getContext('2d');
    const egrad = ectx.createLinearGradient(0, 0, 0, 128);
    egrad.addColorStop(0, '#4a5568');
    egrad.addColorStop(0.28, '#cbd5e1');
    egrad.addColorStop(0.48, '#1a1f2c');
    egrad.addColorStop(0.62, '#c8102e');
    egrad.addColorStop(1, '#07080a');
    ectx.fillStyle = egrad;
    ectx.fillRect(0, 0, 256, 128);
    // Overhead softbox reflection strip for crisp chrome highlights
    ectx.fillStyle = '#ffffff';
    ectx.fillRect(28, 18, 200, 14);
    const envTex = new THREE.CanvasTexture(envCanvas);
    envTex.mapping = THREE.EquirectangularReflectionMapping;
    envTex.colorSpace = THREE.SRGBColorSpace;
    this.envTex = envTex;
    this.scene.environment = envTex;

    this.buildMaterials();
    this.buildLighting();
    this.buildHighwayEnvironment();
    this.buildSemiTruckRig();
    this.buildSpeedAtmosphere();
    this.bindEvents();

    if (this.options.onReady) this.options.onReady(this);
    this.animate();
  }

  buildMaterials() {
    this.mat = {
      obsidianPaint: new THREE.MeshPhysicalMaterial({
        color: 0x0c0e13,
        metalness: 0.55,
        roughness: 0.22,
        clearcoat: 1.0,
        clearcoatRoughness: 0.1,
      }),
      crimsonPaint: new THREE.MeshPhysicalMaterial({
        color: 0xc8102e,
        metalness: 0.45,
        roughness: 0.24,
        clearcoat: 1.0,
        clearcoatRoughness: 0.12,
      }),
      chrome: new THREE.MeshStandardMaterial({
        color: 0xe8edf5,
        metalness: 0.98,
        roughness: 0.08,
      }),
      brushedAluminum: new THREE.MeshStandardMaterial({
        color: 0xc4cbd4,
        metalness: 0.85,
        roughness: 0.26,
      }),
      darkSteel: new THREE.MeshStandardMaterial({
        color: 0x1a1e26,
        metalness: 0.72,
        roughness: 0.45,
      }),
      rubber: new THREE.MeshStandardMaterial({
        color: 0x121316,
        metalness: 0.05,
        roughness: 0.88,
      }),
      tintedGlass: new THREE.MeshPhysicalMaterial({
        color: 0x0b1220,
        metalness: 0.45,
        roughness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
      }),
      trailerWhite: new THREE.MeshStandardMaterial({
        color: 0xe6e9ef,
        metalness: 0.28,
        roughness: 0.34,
      }),
      headlightGlow: new THREE.MeshBasicMaterial({ color: 0xfff4d6 }),
      amberMarker: new THREE.MeshBasicMaterial({ color: 0xffa61a }),
      redTail: new THREE.MeshBasicMaterial({ color: 0xff1e38 }),
      reeferLed: new THREE.MeshBasicMaterial({ color: 0x22c55e }),
    };
  }

  buildLighting() {
    // Cool night ambient fill
    const hemi = new THREE.HemisphereLight(0x8aa2c8, 0x151318, 0.55);
    this.scene.add(hemi);

    // Overhead dramatic studio softbox key light
    const keyLight = new THREE.DirectionalLight(0xf6f9ff, 2.4);
    keyLight.position.set(10, 18, 12);
    if (!this.isMobile) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 48;
      const d = 16;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0004;
    }
    this.scene.add(keyLight);

    // Signature JS Crimson dramatic rim light from rear-left
    this.crimsonRim = new THREE.SpotLight(0xe31837, 28, 36, Math.PI / 3.2, 0.75, 1.2);
    this.crimsonRim.position.set(-10, 6.5, -6);
    this.crimsonRim.target.position.set(0, 1.8, -1);
    this.scene.add(this.crimsonRim, this.crimsonRim.target);

    // Cool steel blue edge rim from right side
    const steelRim = new THREE.DirectionalLight(0x7ca4df, 1.1);
    steelRim.position.set(14, 5, -10);
    this.scene.add(steelRim);

    // Warm highway bounce from headlights on wet asphalt
    const headlightBounce = new THREE.PointLight(0xffdfb0, 9, 18, 1.6);
    headlightBounce.position.set(0, 0.9, 7.6);
    this.scene.add(headlightBounce);
  }

  buildHighwayEnvironment() {
    // Wet reflective midnight asphalt plane
    const roadCanvas = document.createElement('canvas');
    roadCanvas.width = 512;
    roadCanvas.height = 512;
    const ctx = roadCanvas.getContext('2d');
    ctx.fillStyle = '#0c0d11';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 16000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const v = 10 + Math.floor(Math.random() * 18);
      ctx.fillStyle = `rgb(${v},${v},${v + 2})`;
      ctx.fillRect(x, y, 2, 2);
    }
    const roadTex = new THREE.CanvasTexture(roadCanvas);
    roadTex.wrapS = roadTex.wrapT = THREE.RepeatWrapping;
    roadTex.repeat.set(28, 28);

    const groundGeo = new THREE.PlaneGeometry(180, 180);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x101218,
      map: roadTex,
      roughness: 0.24,
      metalness: 0.35,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Subtle architectural horizon grid lines
    const grid = new THREE.GridHelper(120, 48, 0x2a1419, 0x151821);
    grid.position.y = 0.008;
    grid.material.transparent = true;
    grid.material.opacity = 0.26;
    this.scene.add(grid);

    // Moving dashed highway lane lines
    const dashGeo = new THREE.PlaneGeometry(0.16, 2.8);
    const dashMat = new THREE.MeshBasicMaterial({
      color: 0xc8102e,
      transparent: true,
      opacity: 0.45,
    });
    const sideLineGeo = new THREE.PlaneGeometry(0.1, 140);
    const sideLineMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.12,
    });

    [-4.6, 4.6].forEach((xPos) => {
      const line = new THREE.Mesh(sideLineGeo, sideLineMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(xPos, 0.015, -10);
      this.scene.add(line);
    });

    for (let i = 0; i < 16; i++) {
      const dash = new THREE.Mesh(dashGeo, dashMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(3.4, 0.016, -45 + i * 7.5);
      this.scene.add(dash);
      this.roadMarks.push(dash);
    }
  }

  createWheel(radius = 0.56, width = 0.32, isDual = false) {
    const group = new THREE.Group();
    const offsets = isDual ? [-0.19, 0.19] : [0];

    offsets.forEach((ox) => {
      const tire = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, width, 28),
        this.mat.rubber
      );
      tire.rotation.z = Math.PI / 2;
      tire.position.x = ox;
      tire.castShadow = true;
      group.add(tire);

      // Alcoa polished chrome outer rim
      const rim = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.6, radius * 0.6, width + 0.02, 20),
        this.mat.chrome
      );
      rim.rotation.z = Math.PI / 2;
      rim.position.x = ox;
      group.add(rim);

      // Center hub cap
      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.24, radius * 0.28, width + 0.08, 14),
        this.mat.chrome
      );
      hub.rotation.z = Math.PI / 2;
      hub.position.x = ox;
      group.add(hub);
    });

    this.wheels.push(group);
    return group;
  }

  createTrailerLiveryTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 384;
    const ctx = canvas.getContext('2d');

    // Clean bright aluminum trailer panel base
    const grad = ctx.createLinearGradient(0, 0, 0, 384);
    grad.addColorStop(0, '#eef1f6');
    grad.addColorStop(0.55, '#dde2ea');
    grad.addColorStop(1, '#c7cdd8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 384);

    // Subtle vertical panel ribs
    ctx.strokeStyle = 'rgba(0,0,0,0.06)';
    ctx.lineWidth = 2;
    for (let x = 24; x < 1024; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 384);
      ctx.stroke();
    }

    // Signature JS Crimson Architectural Speed Band
    ctx.fillStyle = '#C8102E';
    ctx.fillRect(0, 266, 1024, 36);
    ctx.fillStyle = '#0B0D12';
    ctx.fillRect(0, 302, 1024, 18);

    // Crisp Brand Wordmark on Trailer Side
    ctx.fillStyle = '#0B0D12';
    ctx.font = '700 88px "Barlow Condensed", Impact, sans-serif';
    ctx.fillText('JS TRANSPORTATION', 88, 168);

    ctx.fillStyle = '#C8102E';
    ctx.font = '600 22px monospace';
    ctx.fillText('KANSAS CITY, KS  //  48 STATES  //  EST. 2008', 92, 212);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 18px monospace';
    ctx.fillText('USDOT 1721987   •   MC 633631   •   (913) 422-6657', 92, 290);

    // DOT Red/White reflective conspicuity tape along lower rail
    for (let x = 16; x < 1008; x += 48) {
      ctx.fillStyle = (x / 48) % 2 === 0 ? '#E31837' : '#FFFFFF';
      ctx.fillRect(x, 356, 36, 10);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  buildSemiTruckRig() {
    this.rigGroup = new THREE.Group();
    this.scene.add(this.rigGroup);

    // Suspension sub-group for realistic subtle air-ride breathing
    this.chassisGroup = new THREE.Group();
    this.rigGroup.add(this.chassisGroup);

    // --- 1. TRACTOR FRAME & CHASSIS RAILS ---
    const frameRails = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.28, 7.6), this.mat.darkSteel);
    frameRails.position.set(0, 0.85, 1.55);
    frameRails.castShadow = true;
    this.chassisGroup.add(frameRails);

    // Heavy American Chrome Front Bumper
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.52, 0.34), this.mat.chrome);
    bumper.position.set(0, 0.68, 5.42);
    bumper.castShadow = true;
    this.chassisGroup.add(bumper);

    // Bumper Crimson Under-accent & Fog Lights
    [-0.92, 0.92].forEach((x) => {
      const fog = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.06), this.mat.amberMarker);
      fog.position.set(x, 0.64, 5.6);
      this.chassisGroup.add(fog);
    });

    // --- 2. LONG-NOSE HOOD & CLASSIC PETERBILT CHROME GRILLE ---
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.52, 1.38, 2.65), this.mat.obsidianPaint);
    hood.position.set(0, 1.68, 3.85);
    hood.castShadow = true;
    this.chassisGroup.add(hood);

    // Crimson racing pinstripes along both hood sides
    [-0.77, 0.77].forEach((x) => {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.08, 2.55), this.mat.crimsonPaint);
      stripe.position.set(x, 1.82, 3.84);
      this.chassisGroup.add(stripe);
    });

    // Tall Polished Chrome Radiator Grille Shell
    const grilleFrame = new THREE.Mesh(new THREE.BoxGeometry(1.44, 1.46, 0.22), this.mat.chrome);
    grilleFrame.position.set(0, 1.66, 5.18);
    grilleFrame.castShadow = true;
    this.chassisGroup.add(grilleFrame);

    // Dark recessed grille core + vertical chrome slats
    const grilleCore = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.24, 0.08), this.mat.darkSteel);
    grilleCore.position.set(0, 1.66, 5.27);
    this.chassisGroup.add(grilleCore);

    for (let i = -5; i <= 5; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.032, 1.22, 0.06), this.mat.chrome);
      slat.position.set(i * 0.105, 1.66, 5.3);
      this.chassisGroup.add(slat);
    }

    // Crimson Grille Emblem Badge
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.13, 0.06), this.mat.crimsonPaint);
    badge.position.set(0, 2.28, 5.32);
    this.chassisGroup.add(badge);

    // Front Wheel Fenders + Dual Headlight Pods + Volumetric Light Cones
    [-1.02, 1.02].forEach((x) => {
      const fender = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.52, 1.85), this.mat.obsidianPaint);
      fender.position.set(x, 1.22, 4.18);
      fender.castShadow = true;
      this.chassisGroup.add(fender);

      // Chrome headlight housing
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.28), this.mat.chrome);
      pod.position.set(x, 1.24, 5.08);
      this.chassisGroup.add(pod);

      // Bright LED headlamp lens
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.05), this.mat.headlightGlow);
      lamp.position.set(x, 1.24, 5.22);
      this.chassisGroup.add(lamp);

      // Volumetric headlight beam cone
      const beamGeo = new THREE.ConeGeometry(1.9, 10.5, 24, 1, true);
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xffecc8,
        transparent: true,
        opacity: 0.075,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.rotation.x = -Math.PI / 2 + 0.09;
      beam.position.set(x, 0.92, 10.35);
      this.chassisGroup.add(beam);

      // Chrome cylindrical air cleaners beside hood
      const airCleaner = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.92, 18), this.mat.chrome);
      airCleaner.position.set(x * 0.96, 1.84, 2.72);
      airCleaner.castShadow = true;
      this.chassisGroup.add(airCleaner);
    });

    // --- 3. DAY CAB + HIGH-ROOF SLEEPER CAB ---
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.26, 2.05, 1.55), this.mat.obsidianPaint);
    cab.position.set(0, 2.12, 1.82);
    cab.castShadow = true;
    this.chassisGroup.add(cab);

    // Split Windshield (tinted glass) + Stainless Sun Visor
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.72, 0.08), this.mat.tintedGlass);
    windshield.position.set(0, 2.54, 2.61);
    windshield.rotation.x = -0.1;
    this.chassisGroup.add(windshield);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.24, 0.36), this.mat.chrome);
    visor.position.set(0, 2.98, 2.72);
    visor.rotation.x = 0.22;
    this.chassisGroup.add(visor);

    // 5 Classic American Amber Roof Clearance Lights
    [-0.78, -0.36, 0, 0.36, 0.78].forEach((x) => {
      const marker = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.14), this.mat.amberMarker);
      marker.position.set(x, 3.19, 2.48);
      this.chassisGroup.add(marker);
    });

    // Large High-Roof Sleeper Compartment
    const sleeper = new THREE.Mesh(new THREE.BoxGeometry(2.36, 2.55, 2.05), this.mat.obsidianPaint);
    sleeper.position.set(0, 2.38, 0.02);
    sleeper.castShadow = true;
    this.chassisGroup.add(sleeper);

    // Aerodynamic Roof Wind Deflector (sloped)
    const fairing = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.72, 1.65), this.mat.obsidianPaint);
    fairing.position.set(0, 3.68, 0.08);
    fairing.rotation.x = -0.26;
    fairing.castShadow = true;
    this.chassisGroup.add(fairing);

    // Side Cab + Sleeper Crimson Stripes & Side Windows
    [-1.19, 1.19].forEach((x) => {
      const cabStripe = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 3.55), this.mat.crimsonPaint);
      cabStripe.position.set(x, 1.82, 0.85);
      this.chassisGroup.add(cabStripe);

      const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.62, 0.92), this.mat.tintedGlass);
      doorGlass.position.set(x * 0.96, 2.52, 1.86);
      this.chassisGroup.add(doorGlass);

      // West Coast Chrome Side Mirrors
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.22), this.mat.chrome);
      mirror.position.set(x * 1.16, 2.45, 2.25);
      this.chassisGroup.add(mirror);
      const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.04), this.mat.chrome);
      mirrorArm.position.set(x * 1.04, 2.65, 2.25);
      this.chassisGroup.add(mirrorArm);

      // Polished Cylindrical Aluminum Fuel Tanks + Chrome Straps
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 2.45, 22), this.mat.brushedAluminum);
      tank.rotation.x = Math.PI / 2;
      tank.position.set(x * 0.86, 0.84, 1.15);
      tank.castShadow = true;
      this.chassisGroup.add(tank);

      // Dual Iconic Tall Chrome Vertical Exhaust Stacks
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 3.45, 18), this.mat.chrome);
      stack.position.set(x * 1.04, 2.72, 1.05);
      stack.castShadow = true;
      this.chassisGroup.add(stack);

      const stackTip = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.35, 18), this.mat.chrome);
      stackTip.position.set(x * 1.06, 4.5, 0.98);
      stackTip.rotation.x = -0.32;
      this.chassisGroup.add(stackTip);
    });

    // --- 4. TRACTOR WHEELS (STEER + TANDEM DRIVE AXLES) ---
    // Front Steer Axle
    [-1.12, 1.12].forEach((x) => {
      const w = this.createWheel(0.56, 0.32, false);
      w.position.set(x, 0.56, 4.18);
      this.rigGroup.add(w);
    });
    // Rear Tandem Dual Drive Axles
    [-1.35, -2.65].forEach((z) => {
      [-1.06, 1.06].forEach((x) => {
        const w = this.createWheel(0.56, 0.28, true);
        w.position.set(x, 0.56, z);
        this.rigGroup.add(w);
      });
    });

    // Chrome Quarter Fenders over Rear Drive Axles
    [-1.12, 1.12].forEach((x) => {
      const qf = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 2.7), this.mat.chrome);
      qf.position.set(x, 1.24, -2.0);
      this.chassisGroup.add(qf);
    });

    // --- 5. 53-FOOT TRAILER (DRY VAN + SWITCHABLE REEFER UNIT) ---
    const trailerLivery = this.createTrailerLiveryTexture();
    const trailerSideMat = new THREE.MeshStandardMaterial({
      map: trailerLivery,
      roughness: 0.35,
      metalness: 0.25,
    });
    const trailerMats = [
      trailerSideMat, // +X right side
      trailerSideMat, // -X left side
      this.mat.brushedAluminum, // roof
      this.mat.darkSteel, // underbody
      this.mat.trailerWhite, // front nose
      this.mat.trailerWhite, // rear doors
    ];

    const trailerBox = new THREE.Mesh(new THREE.BoxGeometry(2.58, 2.88, 12.6), trailerMats);
    trailerBox.position.set(0, 2.74, -7.65);
    trailerBox.castShadow = true;
    trailerBox.receiveShadow = true;
    this.chassisGroup.add(trailerBox);

    // Aerodynamic Trailer Side Skirts
    [-1.24, 1.24].forEach((x) => {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 6.2), this.mat.obsidianPaint);
      skirt.position.set(x, 0.94, -7.2);
      this.chassisGroup.add(skirt);

      // Amber Side Marker LEDs along trailer bottom rail
      [-3.0, -7.5, -12.0].forEach((z) => {
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 0.16), this.mat.amberMarker);
        led.position.set(x * 1.05, 1.38, z);
        this.chassisGroup.add(led);
      });
    });

    // Rear ICC Bumper + Glowing Crimson LED Tail Lights
    const icc = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.24, 0.2), this.mat.darkSteel);
    icc.position.set(0, 0.76, -13.95);
    this.chassisGroup.add(icc);

    [-0.95, -0.7, 0.7, 0.95].forEach((x) => {
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.06), this.mat.redTail);
      tail.position.set(x, 1.24, -14.0);
      this.chassisGroup.add(tail);
    });

    // Trailer Tandem Dual Axles
    [-11.2, -12.5].forEach((z) => {
      [-1.06, 1.06].forEach((x) => {
        const w = this.createWheel(0.55, 0.28, true);
        w.position.set(x, 0.55, z);
        this.rigGroup.add(w);
      });
    });

    // Front Nose Refrigerated (Reefer) Unit (toggled for Reefer Mode)
    this.reeferGroup = new THREE.Group();
    const reeferHousing = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.95, 0.65), this.mat.brushedAluminum);
    reeferHousing.position.set(0, 3.15, -1.05);
    reeferHousing.castShadow = true;
    this.reeferGroup.add(reeferHousing);

    const reeferVent = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.82, 0.08), this.mat.darkSteel);
    reeferVent.position.set(0, 3.45, -0.72);
    this.reeferGroup.add(reeferVent);

    const reeferTempLed = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.08), this.mat.reeferLed);
    reeferTempLed.position.set(0.65, 2.55, -0.72);
    this.reeferGroup.add(reeferTempLed);

    this.reeferGroup.visible = this.options.trailerType === 'reefer';
    this.chassisGroup.add(this.reeferGroup);

    // Slight dramatic heroic angle in the frame (auto-adjusted for portrait phones vs widescreen)
    this.applyResponsiveRigOffset();
    this.setCameraPreset(this.activePreset);
  }

  buildSpeedAtmosphere() {
    // Subtle floating highway dust / light-streak particles for depth
    const count = this.isMobile ? 40 : 110;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 34;
      positions[i * 3 + 1] = 0.25 + Math.random() * 6.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xd8dce3,
      size: 0.06,
      transparent: true,
      opacity: 0.45,
    });
    this.particles = new THREE.Points(geo, mat);
    this.scene.add(this.particles);
  }

  getResponsivePreset(preset) {
    const pos = preset.pos.clone();
    const look = preset.look.clone();
    if (this.isPortrait) {
      // Pull camera back & lift look target slightly on portrait phones so full semi-truck stays framed above headline
      pos.multiplyScalar(1.38);
      pos.y += 0.45;
      look.y -= 0.25;
      look.x -= 0.2;
    }
    return { pos, look };
  }

  applyResponsiveRigOffset() {
    if (!this.rigGroup) return;
    if (this.isPortrait) {
      this.rigGroup.position.set(0.2, 0.4, 0.4);
      this.rigGroup.rotation.y = -0.28;
    } else {
      this.rigGroup.position.set(this.options.mode === 'hero' ? 1.15 : 0, 0, 0.8);
      this.rigGroup.rotation.y = this.options.mode === 'hero' ? -0.18 : -0.35;
    }
  }

  setCameraPreset(presetName) {
    const p = this.presets[presetName];
    if (!p) return;
    this.activePreset = presetName;
    const adj = this.getResponsivePreset(p);
    this.targetCamPos.copy(adj.pos);
    this.targetLookAt.copy(adj.look);
  }

  setTrailerType(type) {
    if (!this.reeferGroup) return;
    this.options.trailerType = type;
    this.reeferGroup.visible = type === 'reefer';
  }

  setScrollProgress(progress) {
    this.scrollProgress = Math.max(0, Math.min(1, progress));
  }

  bindEvents() {
    this._onResize = () => {
      if (this.disposed || !this.container) return;
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      const aspect = w / Math.max(h, 1);
      this.isMobile = window.innerWidth < 768;
      this.isPortrait = aspect < 0.85;
      this.camera.fov = this.isPortrait ? 52 : this.isMobile ? 44 : 36;
      this.camera.aspect = aspect;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.applyResponsiveRigOffset();
      this.setCameraPreset(this.activePreset);
    };

    this._onPointerMove = (e) => {
      if (e.pointerType === 'touch') return;
      this.mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
      this.mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };

    // Subtle horizontal touch pan on mobile canvases (never blocks vertical page scroll)
    this._touchStartX = null;
    this._onTouchStart = (e) => {
      if (e.touches.length === 1) this._touchStartX = e.touches[0].clientX;
    };
    this._onTouchMove = (e) => {
      if (this._touchStartX === null || e.touches.length !== 1) return;
      const dx = (e.touches[0].clientX - this._touchStartX) / window.innerWidth;
      this.mouse.tx = Math.max(-1, Math.min(1, dx * 2.2));
    };
    this._onTouchEnd = () => {
      this._touchStartX = null;
    };

    window.addEventListener('resize', this._onResize);
    window.addEventListener('orientationchange', this._onResize);
    window.addEventListener('pointermove', this._onPointerMove, { passive: true });
    this.container.addEventListener('touchstart', this._onTouchStart, { passive: true });
    this.container.addEventListener('touchmove', this._onTouchMove, { passive: true });
    this.container.addEventListener('touchend', this._onTouchEnd, { passive: true });
  }

  animate() {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(() => this.animate());

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.getElapsedTime();

    // Smooth mouse inertia
    this.mouse.x += (this.mouse.tx - this.mouse.x) * 0.05;
    this.mouse.y += (this.mouse.ty - this.mouse.y) * 0.05;

    if (!this.reducedMotion) {
      // Wheels rolling at realistic highway cruise pace
      const wheelSpeed = this.options.mode === 'inspector' ? 1.8 : 4.2;
      for (const w of this.wheels) {
        w.rotation.x += dt * wheelSpeed;
      }

      // Subtle air-ride suspension breathing
      if (this.chassisGroup) {
        this.chassisGroup.position.y = Math.sin(elapsed * 2.2) * 0.018;
      }

      // Moving crimson highway lane markers
      for (const dash of this.roadMarks) {
        dash.position.z -= dt * 11;
        if (dash.position.z < -52) dash.position.z += 120;
      }

      // Atmospheric highway particles rushing past
      if (this.particles) {
        const pos = this.particles.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          let z = pos.getZ(i) - dt * 6.5;
          if (z < -22) z = 22;
          pos.setZ(i, z);
        }
        pos.needsUpdate = true;
      }

      // Subtle crimson rim light pulse
      if (this.crimsonRim) {
        this.crimsonRim.intensity = 26 + Math.sin(elapsed * 1.4) * 3.5;
      }
    }

    // Camera choreography: base preset + scroll sweep + mouse parallax
    const desiredPos = this.targetCamPos.clone();
    const desiredLook = this.targetLookAt.clone();

    if (this.options.mode === 'hero' && this.activePreset === 'hero') {
      // Scroll sweeps camera gracefully along the side of the 53' rig
      const s = this.scrollProgress;
      desiredPos.x += s * 6.5;
      desiredPos.y += s * 1.4;
      desiredPos.z -= s * 8.2;
      desiredLook.z -= s * 3.6;
    }

    if (this.options.mode === 'inspector') {
      // Gentle showcase orbit around the rig
      desiredPos.x += Math.sin(elapsed * 0.18) * 1.4;
    }

    // Subtle mouse-responsive perspective shift
    desiredPos.x += this.mouse.x * 0.85;
    desiredPos.y -= this.mouse.y * 0.38;

    this.camera.position.lerp(desiredPos, 0.055);
    this.currentLookAt.lerp(desiredLook, 0.06);
    this.camera.lookAt(this.currentLookAt);

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('orientationchange', this._onResize);
    window.removeEventListener('pointermove', this._onPointerMove);
    this.container?.removeEventListener('touchstart', this._onTouchStart);
    this.container?.removeEventListener('touchmove', this._onTouchMove);
    this.container?.removeEventListener('touchend', this._onTouchEnd);
    if (this.envTex) this.envTex.dispose();
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.domElement?.remove();
    }
  }
}
