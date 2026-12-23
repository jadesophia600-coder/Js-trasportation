/**
 * JS TRANSPORTATION — 3D AMERICAN CLASS-8 SEMI-TRUCK (PURE HIGHWAY MOTION)
 * Locked cinematic midnight interstate tracking shot:
 *  - High-detail Class-8 long-nose tractor + 53' JS Transportation trailer
 *  - Continuous 65 MPH highway cruise: multi-lane wet asphalt, rushing lane dashes,
 *    interstate overhead streetlight poles, steel guardrails, crimson mile markers,
 *    dynamic passing overhead light pools, headlight volumetric cones & speed streaks
 *  - Speed-matched wheel rotation + organic air-ride highway suspension motion
 *  - Portrait-aware mobile framing (iPhone/Android) + automatic software-GPU scaling
 */

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

export class SemiTruckScene {
  constructor(container, options = {}) {
    this.container = container;
    this.options = {
      mode: options.mode || 'hero', // 'hero' (pure locked highway) | 'inspector' (services page)
      trailerType: options.trailerType || 'dryvan', // 'dryvan' | 'reefer'
      onReady: options.onReady || null,
      onError: options.onError || null,
    };

    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.isMobile = window.innerWidth < 768;
    this.disposed = false;
    this.rafId = null;
    this.wheels = [];
    this.roadDashes = [];
    this.streetLights = [];
    this.milePosts = [];
    this.passingPoolLights = [];
    this.mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    this.scrollProgress = 0;
    this.clock = new THREE.Clock();

    // Realistic interstate highway speed (units/sec); wheel radius = 0.56 => angular vel = speed / 0.56
    this.highwaySpeed = this.options.mode === 'inspector' ? 14 : 26;
    this.loopSpan = 160;

    // Pure locked Highway Chase Camera (frames entire Peterbilt grille, headlights, 53' trailer & interstate cleanly)
    this.highwayCam = {
      desktop: {
        pos: new THREE.Vector3(11.4, 2.55, 14.4),
        look: new THREE.Vector3(-2.8, 1.75, -1.6),
      },
      portrait: {
        pos: new THREE.Vector3(11.6, 3.65, 17.8),
        look: new THREE.Vector3(0.4, 0.75, -1.4),
      },
    };

    // Inspector-only presets (used solely on services.html 3D rig inspector)
    this.inspectorPresets = {
      hero: { pos: new THREE.Vector3(8.6, 2.35, 11.4), look: new THREE.Vector3(0.0, 1.85, -1.8) },
      cab: { pos: new THREE.Vector3(4.3, 2.1, 5.4), look: new THREE.Vector3(0.0, 2.1, 2.5) },
      profile: { pos: new THREE.Vector3(15.2, 2.8, -1.8), look: new THREE.Vector3(0.0, 1.9, -2.5) },
    };
    this.activePreset = 'hero';

    this.targetCamPos = this.highwayCam.desktop.pos.clone();
    this.targetLookAt = this.highwayCam.desktop.look.clone();
    this.currentLookAt = this.highwayCam.desktop.look.clone();

    try {
      this.init();
    } catch (err) {
      console.warn('[JS 3D Highway] WebGL unavailable, using cinematic photographic fallback.', err);
      if (this.options.onError) this.options.onError(err);
    }
  }

  init() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const aspect = w / Math.max(h, 1);
    this.isPortrait = aspect < 0.85;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050609);
    this.scene.fog = new THREE.FogExp2(0x050609, 0.0165);

    this.camera = new THREE.PerspectiveCamera(this.isPortrait ? 48 : this.isMobile ? 42 : 35, aspect, 0.1, 220);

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
    this.renderer.toneMappingExposure = 1.26;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    // Graceful WebGL context-loss recovery (prevents black screen on iOS/macOS Safari background tab switches)
    this._onContextLost = (e) => {
      e.preventDefault();
      if (this.rafId) cancelAnimationFrame(this.rafId);
      if (this.options.onError) this.options.onError(new Error('WebGL context lost'));
    };
    this.renderer.domElement.addEventListener('webglcontextlost', this._onContextLost, false);

    // Procedural midnight highway reflection environment for gleaming chrome & clearcoat paint
    const envCanvas = document.createElement('canvas');
    envCanvas.width = 256;
    envCanvas.height = 128;
    const ectx = envCanvas.getContext('2d');
    const egrad = ectx.createLinearGradient(0, 0, 0, 128);
    egrad.addColorStop(0, '#0f1624');
    egrad.addColorStop(0.24, '#38465e');
    egrad.addColorStop(0.45, '#d8e0ec');
    egrad.addColorStop(0.56, '#c8102e');
    egrad.addColorStop(0.7, '#141720');
    egrad.addColorStop(1, '#050608');
    ectx.fillStyle = egrad;
    ectx.fillRect(0, 0, 256, 128);
    ectx.fillStyle = '#fff3d4';
    ectx.fillRect(24, 22, 72, 10);
    ectx.fillRect(148, 22, 72, 10);
    const envTex = new THREE.CanvasTexture(envCanvas);
    envTex.mapping = THREE.EquirectangularReflectionMapping;
    envTex.colorSpace = THREE.SRGBColorSpace;
    this.envTex = envTex;
    this.scene.environment = envTex;

    this.buildMaterials();
    this.buildLighting();
    this.buildInterstateHighway();
    this.buildSemiTruckRig();
    this.buildHighwaySpeedStreaks();
    this.updateCameraTargets();
    this.camera.position.copy(this.targetCamPos);
    this.currentLookAt.copy(this.targetLookAt);
    this.camera.lookAt(this.currentLookAt);

    this.bindEvents();
    if (this.options.onReady) this.options.onReady(this);
    this.animate();
  }

  buildMaterials() {
    this.mat = {
      obsidianPaint: new THREE.MeshPhysicalMaterial({
        color: 0x0b0d12,
        metalness: 0.58,
        roughness: 0.2,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      }),
      crimsonPaint: new THREE.MeshPhysicalMaterial({
        color: 0xc8102e,
        metalness: 0.45,
        roughness: 0.22,
        clearcoat: 1.0,
        clearcoatRoughness: 0.1,
      }),
      chrome: new THREE.MeshStandardMaterial({
        color: 0xf0f4fa,
        metalness: 0.98,
        roughness: 0.07,
      }),
      brushedAluminum: new THREE.MeshStandardMaterial({
        color: 0xc8cfd9,
        metalness: 0.86,
        roughness: 0.24,
      }),
      darkSteel: new THREE.MeshStandardMaterial({
        color: 0x1a1e26,
        metalness: 0.72,
        roughness: 0.46,
      }),
      guardrailSteel: new THREE.MeshStandardMaterial({
        color: 0x4b5362,
        metalness: 0.75,
        roughness: 0.38,
      }),
      rubber: new THREE.MeshStandardMaterial({
        color: 0x111216,
        metalness: 0.05,
        roughness: 0.88,
      }),
      tintedGlass: new THREE.MeshPhysicalMaterial({
        color: 0x0a1220,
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
      headlightGlow: new THREE.MeshBasicMaterial({ color: 0xfff5db }),
      amberMarker: new THREE.MeshBasicMaterial({ color: 0xffa818 }),
      redTail: new THREE.MeshBasicMaterial({ color: 0xff1e38 }),
      streetLampGlow: new THREE.MeshBasicMaterial({ color: 0xffdfa8 }),
      reeferLed: new THREE.MeshBasicMaterial({ color: 0x22c55e }),
    };
  }

  buildLighting() {
    const hemi = new THREE.HemisphereLight(0x7a98c4, 0x141218, 0.65);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xeef4ff, 2.3);
    keyLight.position.set(12, 18, 14);
    if (!this.isMobile && !this.isSoftwareGpu) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 52;
      const d = 16;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0004;
    }
    this.scene.add(keyLight);

    // Signature JS Crimson low highway edge rim
    const crimsonRim = new THREE.DirectionalLight(0xe31837, 1.45);
    crimsonRim.position.set(-14, 4.5, -8);
    this.scene.add(crimsonRim);

    // Forward wet-asphalt headlight illumination pool
    const headlightBounce = new THREE.PointLight(0xffe4b8, 15, 26, 1.4);
    headlightBounce.position.set(1.0, 1.1, 9.6);
    this.scene.add(headlightBounce);

    // Dynamic moving overhead interstate streetlight pools sweeping over the rig
    const poolCount = this.isMobile ? 1 : 2;
    for (let i = 0; i < poolCount; i++) {
      const pool = new THREE.PointLight(0xffcf87, 24, 28, 1.45);
      pool.position.set(-4.2, 8.2, -35 + i * 60);
      this.scene.add(pool);
      this.passingPoolLights.push(pool);
    }
  }

  buildInterstateHighway() {
    // 1. Procedural wet midnight asphalt texture with scrolling tire tracks
    const roadCanvas = document.createElement('canvas');
    roadCanvas.width = 512;
    roadCanvas.height = 512;
    const ctx = roadCanvas.getContext('2d');
    ctx.fillStyle = '#0b0c10';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 14000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const v = 9 + Math.floor(Math.random() * 19);
      ctx.fillStyle = `rgb(${v},${v},${v + 2})`;
      ctx.fillRect(x, y, 2, 3);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.fillRect(150, 0, 48, 512);
    ctx.fillRect(310, 0, 48, 512);

    this.asphaltTex = new THREE.CanvasTexture(roadCanvas);
    this.asphaltTex.wrapS = this.asphaltTex.wrapT = THREE.RepeatWrapping;
    this.asphaltTex.repeat.set(8, 36);

    // Main 4-lane interstate highway surface
    const highwayMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 220),
      new THREE.MeshStandardMaterial({
        color: 0x13161e,
        map: this.asphaltTex,
        roughness: 0.22,
        metalness: 0.36,
      })
    );
    highwayMesh.rotation.x = -Math.PI / 2;
    highwayMesh.position.set(-1.5, 0, -25);
    highwayMesh.receiveShadow = true;
    this.scene.add(highwayMesh);

    const terrain = new THREE.Mesh(
      new THREE.PlaneGeometry(220, 220),
      new THREE.MeshStandardMaterial({ color: 0x050608, roughness: 0.95, metalness: 0.05 })
    );
    terrain.rotation.x = -Math.PI / 2;
    terrain.position.set(0, -0.03, -25);
    this.scene.add(terrain);

    // Solid white interstate outer shoulder lines + amber median line
    const solidWhiteMat = new THREE.MeshBasicMaterial({ color: 0xe6eaf0, transparent: true, opacity: 0.36 });
    const solidAmberMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.45 });
    const shoulderGeo = new THREE.PlaneGeometry(0.14, 210);

    const rightShoulder = new THREE.Mesh(shoulderGeo, solidWhiteMat);
    rightShoulder.rotation.x = -Math.PI / 2;
    rightShoulder.position.set(4.5, 0.015, -25);
    this.scene.add(rightShoulder);

    const leftMedian = new THREE.Mesh(shoulderGeo, solidAmberMat);
    leftMedian.rotation.x = -Math.PI / 2;
    leftMedian.position.set(-8.2, 0.015, -25);
    this.scene.add(leftMedian);

    // Rushing dashed interstate lane dividers
    const dashGeo = new THREE.PlaneGeometry(0.16, 3.6);
    const dashWhiteMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9, transparent: true, opacity: 0.68 });
    const dashCrimsonMat = new THREE.MeshBasicMaterial({ color: 0xe31837, transparent: true, opacity: 0.58 });

    const dashCount = 16;
    const dashSpacing = this.loopSpan / dashCount;
    for (let i = 0; i < dashCount; i++) {
      const z = -95 + i * dashSpacing;
      const d1 = new THREE.Mesh(dashGeo, dashWhiteMat);
      d1.rotation.x = -Math.PI / 2;
      d1.position.set(-2.3, 0.018, z);
      this.scene.add(d1);
      this.roadDashes.push(d1);

      const d2 = new THREE.Mesh(dashGeo, dashWhiteMat);
      d2.rotation.x = -Math.PI / 2;
      d2.position.set(-5.2, 0.018, z);
      this.scene.add(d2);
      this.roadDashes.push(d2);

      const d3 = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 1.5), dashCrimsonMat);
      d3.rotation.x = -Math.PI / 2;
      d3.position.set(4.5, 0.02, z);
      this.scene.add(d3);
      this.roadDashes.push(d3);
    }

    // Continuous Steel Highway Guardrails on both shoulders
    const railGeo = new THREE.BoxGeometry(0.12, 0.34, 210);
    [-9.2, 5.8].forEach((x) => {
      const rail = new THREE.Mesh(railGeo, this.mat.guardrailSteel);
      rail.position.set(x, 0.68, -25);
      this.scene.add(rail);
    });

    // Rushing Highway Mile-Marker / Guardrail Posts with glowing reflectors
    const postGeo = new THREE.BoxGeometry(0.1, 0.9, 0.1);
    const reflGeo = new THREE.BoxGeometry(0.06, 0.18, 0.06);
    const postCount = 18;
    const postStep = this.loopSpan / postCount;
    for (let i = 0; i < postCount; i++) {
      const z = -95 + i * postStep;
      const postGroup = new THREE.Group();
      const postL = new THREE.Mesh(postGeo, this.mat.darkSteel);
      postL.position.set(-9.15, 0.45, 0);
      const reflL = new THREE.Mesh(reflGeo, this.mat.amberMarker);
      reflL.position.set(-9.05, 0.78, 0);
      const postR = new THREE.Mesh(postGeo, this.mat.darkSteel);
      postR.position.set(5.75, 0.45, 0);
      const reflR = new THREE.Mesh(reflGeo, this.mat.redTail);
      reflR.position.set(5.65, 0.78, 0);
      postGroup.add(postL, reflL, postR, reflR);
      postGroup.position.z = z;
      this.scene.add(postGroup);
      this.milePosts.push(postGroup);
    }

    // Rushing Overhead Interstate Streetlight Poles
    const poleCount = this.isMobile ? 5 : 7;
    const poleStep = this.loopSpan / poleCount;
    for (let i = 0; i < poleCount; i++) {
      const pole = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 9.8, 8), this.mat.darkSteel);
      shaft.position.set(-8.9, 4.9, 0);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.12, 0.12), this.mat.darkSteel);
      arm.position.set(-7.1, 9.7, 0);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.14, 0.36), this.mat.streetLampGlow);
      lamp.position.set(-5.3, 9.58, 0);

      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(3.4, 9.4, 14, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xffd79a,
          transparent: true,
          opacity: 0.036,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      cone.position.set(-5.3, 4.8, 0);

      pole.add(shaft, arm, lamp, cone);
      pole.position.z = -95 + i * poleStep;
      this.scene.add(pole);
      this.streetLights.push(pole);
    }
  }

  createWheel(radius = 0.56, width = 0.32, isDual = false) {
    const group = new THREE.Group();
    const offsets = isDual ? [-0.19, 0.19] : [0];

    offsets.forEach((ox) => {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 24), this.mat.rubber);
      tire.rotation.z = Math.PI / 2;
      tire.position.x = ox;
      tire.castShadow = true;
      group.add(tire);

      const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.6, radius * 0.6, width + 0.02, 18), this.mat.chrome);
      rim.rotation.z = Math.PI / 2;
      rim.position.x = ox;
      group.add(rim);

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.24, radius * 0.28, width + 0.08, 12), this.mat.chrome);
      hub.rotation.z = Math.PI / 2;
      hub.position.x = ox;
      group.add(hub);

      for (let k = 0; k < 5; k++) {
        const ang = (k / 5) * Math.PI * 2;
        const lug = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.05, 0.05), this.mat.darkSteel);
        lug.position.set(ox, Math.cos(ang) * radius * 0.42, Math.sin(ang) * radius * 0.42);
        group.add(lug);
      }
    });

    this.wheels.push(group);
    return group;
  }

  createTrailerLiveryTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 384;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, 384);
    grad.addColorStop(0, '#eef1f6');
    grad.addColorStop(0.55, '#dce1ea');
    grad.addColorStop(1, '#c5cbd7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 384);

    ctx.strokeStyle = 'rgba(0,0,0,0.06)';
    ctx.lineWidth = 2;
    for (let x = 24; x < 1024; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 384);
      ctx.stroke();
    }

    ctx.fillStyle = '#C8102E';
    ctx.fillRect(0, 266, 1024, 36);
    ctx.fillStyle = '#0B0D12';
    ctx.fillRect(0, 302, 1024, 18);

    ctx.fillStyle = '#0B0D12';
    ctx.font = '700 88px "Barlow Condensed", Impact, sans-serif';
    ctx.fillText('JS TRANSPORTATION', 88, 168);

    ctx.fillStyle = '#C8102E';
    ctx.font = '600 22px monospace';
    ctx.fillText('KANSAS CITY, KS  //  48 STATES  //  EST. 2008', 92, 212);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 18px monospace';
    ctx.fillText('USDOT 1721987   •   MC 633631   •   (913) 422-6657', 92, 290);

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

    this.chassisGroup = new THREE.Group();
    this.rigGroup.add(this.chassisGroup);

    // Tractor Chassis & Heavy Chrome Bumper
    const frameRails = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.28, 7.6), this.mat.darkSteel);
    frameRails.position.set(0, 0.85, 1.55);
    frameRails.castShadow = true;
    this.chassisGroup.add(frameRails);

    const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.52, 0.34), this.mat.chrome);
    bumper.position.set(0, 0.68, 5.42);
    bumper.castShadow = true;
    this.chassisGroup.add(bumper);

    [-0.92, 0.92].forEach((x) => {
      const fog = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.06), this.mat.amberMarker);
      fog.position.set(x, 0.64, 5.6);
      this.chassisGroup.add(fog);
    });

    // Long-Nose Hood & Classic Chrome Vertical-Slat Grille
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.52, 1.38, 2.65), this.mat.obsidianPaint);
    hood.position.set(0, 1.68, 3.85);
    hood.castShadow = true;
    this.chassisGroup.add(hood);

    [-0.77, 0.77].forEach((x) => {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.08, 2.55), this.mat.crimsonPaint);
      stripe.position.set(x, 1.82, 3.84);
      this.chassisGroup.add(stripe);
    });

    const grilleFrame = new THREE.Mesh(new THREE.BoxGeometry(1.44, 1.46, 0.22), this.mat.chrome);
    grilleFrame.position.set(0, 1.66, 5.18);
    grilleFrame.castShadow = true;
    this.chassisGroup.add(grilleFrame);

    const grilleCore = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.24, 0.08), this.mat.darkSteel);
    grilleCore.position.set(0, 1.66, 5.27);
    this.chassisGroup.add(grilleCore);

    for (let i = -5; i <= 5; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.032, 1.22, 0.06), this.mat.chrome);
      slat.position.set(i * 0.105, 1.66, 5.3);
      this.chassisGroup.add(slat);
    }

    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.13, 0.06), this.mat.crimsonPaint);
    badge.position.set(0, 2.28, 5.32);
    this.chassisGroup.add(badge);

    // Fenders, LED Headlights, Volumetric Highway Beams & Air Cleaners
    [-1.02, 1.02].forEach((x) => {
      const fender = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.52, 1.85), this.mat.obsidianPaint);
      fender.position.set(x, 1.22, 4.18);
      fender.castShadow = true;
      this.chassisGroup.add(fender);

      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.28), this.mat.chrome);
      pod.position.set(x, 1.24, 5.08);
      this.chassisGroup.add(pod);

      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.05), this.mat.headlightGlow);
      lamp.position.set(x, 1.24, 5.22);
      this.chassisGroup.add(lamp);

      const beam = new THREE.Mesh(
        new THREE.ConeGeometry(2.4, 15.0, 20, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xffefd0,
          transparent: true,
          opacity: 0.09,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      beam.rotation.x = -Math.PI / 2 + 0.07;
      beam.position.set(x, 0.9, 12.6);
      this.chassisGroup.add(beam);

      const airCleaner = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.92, 16), this.mat.chrome);
      airCleaner.position.set(x * 0.96, 1.84, 2.72);
      airCleaner.castShadow = true;
      this.chassisGroup.add(airCleaner);
    });

    // Cab & High-Roof Sleeper
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.26, 2.05, 1.55), this.mat.obsidianPaint);
    cab.position.set(0, 2.12, 1.82);
    cab.castShadow = true;
    this.chassisGroup.add(cab);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.72, 0.08), this.mat.tintedGlass);
    windshield.position.set(0, 2.54, 2.61);
    windshield.rotation.x = -0.1;
    this.chassisGroup.add(windshield);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.24, 0.36), this.mat.chrome);
    visor.position.set(0, 2.98, 2.72);
    visor.rotation.x = 0.22;
    this.chassisGroup.add(visor);

    [-0.78, -0.36, 0, 0.36, 0.78].forEach((x) => {
      const marker = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.14), this.mat.amberMarker);
      marker.position.set(x, 3.19, 2.48);
      this.chassisGroup.add(marker);
    });

    const sleeper = new THREE.Mesh(new THREE.BoxGeometry(2.36, 2.55, 2.05), this.mat.obsidianPaint);
    sleeper.position.set(0, 2.38, 0.02);
    sleeper.castShadow = true;
    this.chassisGroup.add(sleeper);

    const fairing = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.72, 1.65), this.mat.obsidianPaint);
    fairing.position.set(0, 3.68, 0.08);
    fairing.rotation.x = -0.26;
    fairing.castShadow = true;
    this.chassisGroup.add(fairing);

    [-1.19, 1.19].forEach((x) => {
      const cabStripe = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 3.55), this.mat.crimsonPaint);
      cabStripe.position.set(x, 1.82, 0.85);
      this.chassisGroup.add(cabStripe);

      const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.62, 0.92), this.mat.tintedGlass);
      doorGlass.position.set(x * 0.96, 2.52, 1.86);
      this.chassisGroup.add(doorGlass);

      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.22), this.mat.chrome);
      mirror.position.set(x * 1.16, 2.45, 2.25);
      this.chassisGroup.add(mirror);
      const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.04), this.mat.chrome);
      mirrorArm.position.set(x * 1.04, 2.65, 2.25);
      this.chassisGroup.add(mirrorArm);

      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 2.45, 20), this.mat.brushedAluminum);
      tank.rotation.x = Math.PI / 2;
      tank.position.set(x * 0.86, 0.84, 1.15);
      tank.castShadow = true;
      this.chassisGroup.add(tank);

      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 3.45, 16), this.mat.chrome);
      stack.position.set(x * 1.04, 2.72, 1.05);
      stack.castShadow = true;
      this.chassisGroup.add(stack);

      const stackTip = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.35, 16), this.mat.chrome);
      stackTip.position.set(x * 1.06, 4.5, 0.98);
      stackTip.rotation.x = -0.32;
      this.chassisGroup.add(stackTip);
    });

    // Steer + Tandem Drive Axles
    [-1.12, 1.12].forEach((x) => {
      const w = this.createWheel(0.56, 0.32, false);
      w.position.set(x, 0.56, 4.18);
      this.rigGroup.add(w);
    });
    [-1.35, -2.65].forEach((z) => {
      [-1.06, 1.06].forEach((x) => {
        const w = this.createWheel(0.56, 0.28, true);
        w.position.set(x, 0.56, z);
        this.rigGroup.add(w);
      });
    });

    [-1.12, 1.12].forEach((x) => {
      const qf = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 2.7), this.mat.chrome);
      qf.position.set(x, 1.24, -2.0);
      this.chassisGroup.add(qf);
    });

    // 53-Foot Trailer
    const trailerSideMat = new THREE.MeshStandardMaterial({
      map: this.createTrailerLiveryTexture(),
      roughness: 0.32,
      metalness: 0.26,
    });
    const trailerBox = new THREE.Mesh(new THREE.BoxGeometry(2.58, 2.88, 12.6), [
      trailerSideMat,
      trailerSideMat,
      this.mat.brushedAluminum,
      this.mat.darkSteel,
      this.mat.trailerWhite,
      this.mat.trailerWhite,
    ]);
    trailerBox.position.set(0, 2.74, -7.65);
    trailerBox.castShadow = true;
    trailerBox.receiveShadow = true;
    this.chassisGroup.add(trailerBox);

    [-1.24, 1.24].forEach((x) => {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 6.2), this.mat.obsidianPaint);
      skirt.position.set(x, 0.94, -7.2);
      this.chassisGroup.add(skirt);

      [-3.0, -7.5, -12.0].forEach((z) => {
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 0.16), this.mat.amberMarker);
        led.position.set(x * 1.05, 1.38, z);
        this.chassisGroup.add(led);
      });
    });

    const icc = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.24, 0.2), this.mat.darkSteel);
    icc.position.set(0, 0.76, -13.95);
    this.chassisGroup.add(icc);

    [-0.95, -0.7, 0.7, 0.95].forEach((x) => {
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.06), this.mat.redTail);
      tail.position.set(x, 1.24, -14.0);
      this.chassisGroup.add(tail);
    });

    [-11.2, -12.5].forEach((z) => {
      [-1.06, 1.06].forEach((x) => {
        const w = this.createWheel(0.55, 0.28, true);
        w.position.set(x, 0.55, z);
        this.rigGroup.add(w);
      });
    });

    // Switchable Front Reefer Refrigeration Unit (used on Services 3D Inspector)
    this.reeferGroup = new THREE.Group();
    const reeferHousing = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.95, 0.65), this.mat.brushedAluminum);
    reeferHousing.position.set(0, 3.15, -1.05);
    const reeferVent = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.82, 0.08), this.mat.darkSteel);
    reeferVent.position.set(0, 3.45, -0.72);
    const reeferTempLed = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.08), this.mat.reeferLed);
    reeferTempLed.position.set(0.65, 2.55, -0.72);
    this.reeferGroup.add(reeferHousing, reeferVent, reeferTempLed);
    this.reeferGroup.visible = this.options.trailerType === 'reefer';
    this.chassisGroup.add(this.reeferGroup);

    // Truck aligned straight down its highway travel lane (+Z forward)
    this.rigGroup.position.set(1.2, 0, 0.4);
    this.rigGroup.rotation.y = 0;
  }

  buildHighwaySpeedStreaks() {
    const count = this.isMobile ? 28 : 64;
    const streakGeo = new THREE.BoxGeometry(0.025, 0.025, 2.6);
    const streakMat = new THREE.MeshBasicMaterial({
      color: 0xdbe4f0,
      transparent: true,
      opacity: 0.24,
    });
    this.speedStreaks = [];
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(streakGeo, streakMat);
      m.position.set(
        (Math.random() - 0.5) * 26,
        0.5 + Math.random() * 6.5,
        -60 + Math.random() * 110
      );
      this.scene.add(m);
      this.speedStreaks.push(m);
    }
  }

  updateCameraTargets() {
    if (this.options.mode === 'hero') {
      const cfg = this.isPortrait ? this.highwayCam.portrait : this.highwayCam.desktop;
      this.targetCamPos.copy(cfg.pos);
      this.targetLookAt.copy(cfg.look);
    } else {
      const p = this.inspectorPresets[this.activePreset] || this.inspectorPresets.hero;
      const pos = p.pos.clone();
      const look = p.look.clone();
      if (this.isPortrait) {
        pos.multiplyScalar(1.32);
        pos.y += 0.4;
      }
      this.targetCamPos.copy(pos);
      this.targetLookAt.copy(look);
    }
  }

  setCameraPreset(presetName) {
    // Only active in Services 3D Inspector mode; Hero stays strictly locked to Highway Motion
    if (this.options.mode === 'hero') return;
    if (!this.inspectorPresets[presetName]) return;
    this.activePreset = presetName;
    this.updateCameraTargets();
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
      this.camera.fov = this.isPortrait ? 48 : this.isMobile ? 42 : 35;
      this.camera.aspect = aspect;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.updateCameraTargets();
    };

    this._onPointerMove = (e) => {
      if (e.pointerType === 'touch') return;
      this.mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
      this.mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };

    window.addEventListener('resize', this._onResize);
    window.addEventListener('orientationchange', this._onResize);
    window.addEventListener('pointermove', this._onPointerMove, { passive: true });
  }

  animate() {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(() => this.animate());

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.getElapsedTime();

    this.mouse.x += (this.mouse.tx - this.mouse.x) * 0.04;
    this.mouse.y += (this.mouse.ty - this.mouse.y) * 0.04;

    if (!this.reducedMotion) {
      const spd = this.highwaySpeed;
      const dz = dt * spd;

      // 1. Speed-matched wheel rotation (angular velocity = v / r)
      const wheelAngular = dz / 0.56;
      for (const w of this.wheels) {
        w.rotation.x += wheelAngular;
      }

      // 2. Scrolling wet asphalt grain texture
      if (this.asphaltTex) {
        this.asphaltTex.offset.y -= dz * 0.165;
      }

      // 3. Rushing interstate dashed lane lines
      for (const d of this.roadDashes) {
        d.position.z -= dz;
        if (d.position.z < -95) d.position.z += this.loopSpan;
      }

      // 4. Rushing guardrail mile-marker reflector posts
      for (const post of this.milePosts) {
        post.position.z -= dz;
        if (post.position.z < -95) post.position.z += this.loopSpan;
      }

      // 5. Rushing overhead interstate streetlight poles
      for (const pole of this.streetLights) {
        pole.position.z -= dz;
        if (pole.position.z < -95) pole.position.z += this.loopSpan;
      }

      // 6. Passing overhead warm light pools sweeping across hood & trailer
      for (const light of this.passingPoolLights) {
        light.position.z -= dz;
        if (light.position.z < -55) light.position.z += 120;
      }

      // 7. Fast midnight highway air streaks
      for (const s of this.speedStreaks) {
        s.position.z -= dz * 1.45;
        if (s.position.z < -60) s.position.z += 110;
      }

      // 8. Authentic highway air-ride suspension road feel
      if (this.chassisGroup) {
        this.chassisGroup.position.y = Math.sin(t * 7.5) * 0.014 + Math.sin(t * 2.8) * 0.012;
        this.chassisGroup.rotation.z = Math.sin(t * 1.9) * 0.004;
      }
    }

    // Pure Highway Chase Camera: subtle rolling cinema-car road float
    const desiredPos = this.targetCamPos.clone();
    const desiredLook = this.targetLookAt.clone();

    if (!this.reducedMotion) {
      desiredPos.y += Math.sin(t * 1.35) * 0.08;
      desiredPos.x += Math.sin(t * 0.45) * 0.25;
    }

    if (this.options.mode === 'hero') {
      const s = this.scrollProgress;
      desiredPos.z -= s * 3.6;
      desiredPos.y += s * 0.4;
      desiredLook.z -= s * 2.2;
    }

    desiredPos.x += this.mouse.x * 0.35;
    desiredPos.y -= this.mouse.y * 0.18;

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
    if (this.envTex) this.envTex.dispose();
    if (this.asphaltTex) this.asphaltTex.dispose();
    if (this.renderer) {
      this.renderer.domElement?.removeEventListener('webglcontextlost', this._onContextLost);
      this.renderer.dispose();
      this.renderer.domElement?.remove();
    }
  }
}
