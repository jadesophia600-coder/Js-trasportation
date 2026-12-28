/**
 * JS TRANSPORTATION — AUTOMOTIVE-GRADE 3D CLASS-8 SEMI-TRUCK (PURE HIGHWAY MOTION)
 * Sculpted Peterbilt 389 / Class-8 long-nose tractor + 53' trailer cruising a midnight interstate:
 *  - Beveled ExtrudeGeometry hood, curved wheel fenders, aerodynamic curved roof fairing
 *  - LatheGeometry rounded-sidewall tires + deep-dish polished silver Alcoa chrome wheels & 10-lug hubs
 *  - True studio-silver/moonlight equirectangular environment map (crisp mirror chrome, piano-black paint)
 *  - Soft additive radial glow sprites for LED headlights, amber markers & interstate streetlights
 *  - Clean unobstructed foreground wet asphalt with speed-matched lanes, reflections & far-side guardrail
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

    this.reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.isMobile = window.innerWidth < 768;
    this.disposed = false;
    this.rafId = null;
    this.wheels = [];
    this.roadDashes = [];
    this.streetLights = [];
    this.milePosts = [];
    this.passingPoolLights = [];
    this.speedStreaks = [];
    this.mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    this.scrollProgress = 0;
    this.clock = new THREE.Clock();

    this.highwaySpeed = this.options.mode === 'inspector' ? 14 : 28;
    this.loopSpan = 170;

    // Carefully framed Cinematic Camera Choreography (Hero sweeps from 3/4 front headlight -> side-profile X-ray cargo):
    this.highwayCam = {
      desktopFront: {
        pos: new THREE.Vector3(11.6, 2.35, 13.6),
        look: new THREE.Vector3(-2.6, 1.9, -1.8),
      },
      desktopSide: {
        pos: new THREE.Vector3(16.8, 2.5, -3.4),
        look: new THREE.Vector3(-1.4, 2.1, -5.2),
      },
      desktop: {
        pos: new THREE.Vector3(12.9, 2.4, 15.6),
        look: new THREE.Vector3(-4.1, 1.85, -2.0),
      },
      portrait: {
        pos: new THREE.Vector3(16.4, 3.6, 23.2),
        look: new THREE.Vector3(-0.3, -2.55, -2.5),
      },
    };

    this.inspectorPresets = {
      hero: { pos: new THREE.Vector3(9.4, 2.35, 11.8), look: new THREE.Vector3(0.0, 1.85, -1.8) },
      cab: { pos: new THREE.Vector3(4.6, 2.1, 5.8), look: new THREE.Vector3(0.0, 2.05, 2.4) },
      profile: { pos: new THREE.Vector3(15.6, 2.75, -1.8), look: new THREE.Vector3(0.0, 1.9, -2.5) },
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
    this.scene.background = new THREE.Color(0x05070b);
    this.scene.fog = new THREE.FogExp2(0x05070b, 0.0155);

    this.camera = new THREE.PerspectiveCamera(this.isPortrait ? 46 : this.isMobile ? 40 : 33, aspect, 0.1, 230);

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
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isMobile || this.isSoftwareGpu ? 1.35 : 2));
    this.renderer.shadowMap.enabled = !this.isMobile && !this.isSoftwareGpu;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.22;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    this._onContextLost = (e) => {
      e.preventDefault();
      if (this.rafId) cancelAnimationFrame(this.rafId);
      if (this.options.onError) this.options.onError(new Error('WebGL context lost'));
    };
    this.renderer.domElement.addEventListener('webglcontextlost', this._onContextLost, false);

    // Pure Neutral Silver-Moonlight Studio Environment Map (NO red tint -> mirror-bright chrome & true piano-black paint!)
    const envCanvas = document.createElement('canvas');
    envCanvas.width = 512;
    envCanvas.height = 256;
    const ectx = envCanvas.getContext('2d');
    const egrad = ectx.createLinearGradient(0, 0, 0, 256);
    egrad.addColorStop(0.0, '#0a0f1c');
    egrad.addColorStop(0.28, '#233148');
    egrad.addColorStop(0.46, '#9cb0cc');
    egrad.addColorStop(0.50, '#eef4ff');
    egrad.addColorStop(0.54, '#242a36');
    egrad.addColorStop(0.76, '#12151d');
    egrad.addColorStop(1.0, '#050608');
    ectx.fillStyle = egrad;
    ectx.fillRect(0, 0, 512, 256);
    // Crisp overhead highway softbox reflection strips for realistic automotive highlights
    ectx.fillStyle = '#ffffff';
    ectx.fillRect(40, 32, 160, 16);
    ectx.fillRect(280, 32, 160, 16);
    ectx.fillStyle = '#fff3d8';
    ectx.fillRect(90, 96, 330, 8);

    const envTex = new THREE.CanvasTexture(envCanvas);
    envTex.mapping = THREE.EquirectangularReflectionMapping;
    envTex.colorSpace = THREE.SRGBColorSpace;
    this.envTex = envTex;
    this.scene.environment = envTex;

    this.glowTexWarm = this.createGlowTexture('#fff0cc', '#ffaa33');
    this.glowTexWhite = this.createGlowTexture('#ffffff', '#9ec5ff');
    this.glowTexAmber = this.createGlowTexture('#ffd97d', '#ff8800');
    this.glowTexRed = this.createGlowTexture('#ff667a', '#EA580C');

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

  createGlowTexture(innerColor, outerColor) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 1, 64, 64, 64);
    g.addColorStop(0, innerColor);
    g.addColorStop(0.18, outerColor);
    g.addColorStop(0.44, 'rgba(0,0,0,0.08)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  addGlowSprite(parent, tex, x, y, z, scale = 1.0, opacity = 0.85) {
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sp = new THREE.Sprite(mat);
    sp.position.set(x, y, z);
    sp.scale.set(scale, scale, 1);
    parent.add(sp);
    return sp;
  }

  buildMaterials() {
    this.mat = {
      // Deep glossy obsidian piano-black metallic truck paint
      obsidianPaint: new THREE.MeshPhysicalMaterial({
        color: 0x0d1017,
        metalness: 0.42,
        roughness: 0.2,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
      }),
      // Metallic charcoal trim
      gunmetal: new THREE.MeshStandardMaterial({
        color: 0x1e2430,
        metalness: 0.65,
        roughness: 0.34,
      }),
      // Crisp JS signature crimson accent stripes ONLY
      crimsonPaint: new THREE.MeshPhysicalMaterial({
        color: 0xea580c,
        metalness: 0.35,
        roughness: 0.24,
        clearcoat: 1.0,
        clearcoatRoughness: 0.1,
      }),
      // True mirror-polished American silver chrome
      chrome: new THREE.MeshStandardMaterial({
        color: 0xf4f7fb,
        metalness: 0.96,
        roughness: 0.08,
        envMapIntensity: 1.45,
      }),
      // Brushed stainless steel (fuel tanks, steps, trailer rails)
      brushedAluminum: new THREE.MeshStandardMaterial({
        color: 0xd4dbe5,
        metalness: 0.85,
        roughness: 0.22,
        envMapIntensity: 1.2,
      }),
      darkSteel: new THREE.MeshStandardMaterial({
        color: 0x161a22,
        metalness: 0.68,
        roughness: 0.48,
      }),
      guardrailSteel: new THREE.MeshStandardMaterial({
        color: 0x525b6b,
        metalness: 0.72,
        roughness: 0.36,
      }),
      rubber: new THREE.MeshStandardMaterial({
        color: 0x121418,
        metalness: 0.04,
        roughness: 0.86,
      }),
      tintedGlass: new THREE.MeshPhysicalMaterial({
        color: 0x0b1526,
        metalness: 0.35,
        roughness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
      }),
      trailerWhite: new THREE.MeshStandardMaterial({
        color: 0xeaf0f6,
        metalness: 0.24,
        roughness: 0.3,
      }),
      headlightGlow: new THREE.MeshBasicMaterial({ color: 0xfff8e6 }),
      amberMarker: new THREE.MeshBasicMaterial({ color: 0xffb020 }),
      redTail: new THREE.MeshBasicMaterial({ color: 0xff223c }),
      streetLampGlow: new THREE.MeshBasicMaterial({ color: 0xffe6ba }),
      reeferLed: new THREE.MeshBasicMaterial({ color: 0x22c55e }),
    };
  }

  buildLighting() {
    // Cool crisp night sky hemisphere light
    const hemi = new THREE.HemisphereLight(0x9bb8e0, 0x12151e, 0.78);
    this.scene.add(hemi);

    // High cool-white studio/moonlight key light for sharp automotive modeling
    const keyLight = new THREE.DirectionalLight(0xf6faff, 2.6);
    keyLight.position.set(14, 20, 16);
    if (!this.isMobile && !this.isSoftwareGpu) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 56;
      const d = 17;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0004;
    }
    this.scene.add(keyLight);

    // Cool steel-blue rim light separating the black sleeper cab silhouette from night sky
    const coolRim = new THREE.DirectionalLight(0x88b4f0, 1.55);
    coolRim.position.set(-14, 9, -12);
    this.scene.add(coolRim);

    // Subtle controlled warm-white headlight road projection bounce ahead of front bumper
    const headlightPool = new THREE.PointLight(0xffebc4, 18, 28, 1.35);
    headlightPool.position.set(1.2, 1.0, 10.4);
    this.scene.add(headlightPool);

    // Dynamic moving overhead warm-white interstate streetlight pools sweeping over the rig
    const poolCount = this.isMobile ? 1 : 2;
    for (let i = 0; i < poolCount; i++) {
      const pool = new THREE.PointLight(0xffe0ad, 20, 28, 1.5);
      pool.position.set(-4.5, 8.8, -35 + i * 65);
      this.scene.add(pool);
      this.passingPoolLights.push(pool);
    }
  }

  buildInterstateHighway() {
    // Procedural wet midnight asphalt with subtle specular streak feel
    const roadCanvas = document.createElement('canvas');
    roadCanvas.width = 512;
    roadCanvas.height = 512;
    const ctx = roadCanvas.getContext('2d');
    ctx.fillStyle = '#0c0e13';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 14000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const v = 10 + Math.floor(Math.random() * 20);
      ctx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
      ctx.fillRect(x, y, 2, 4);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.fillRect(140, 0, 54, 512);
    ctx.fillRect(310, 0, 54, 512);

    this.asphaltTex = new THREE.CanvasTexture(roadCanvas);
    this.asphaltTex.wrapS = this.asphaltTex.wrapT = THREE.RepeatWrapping;
    this.asphaltTex.repeat.set(9, 40);

    // Wide unobstructed 4-lane wet interstate asphalt
    const highwayMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 230),
      new THREE.MeshStandardMaterial({
        color: 0x161a23,
        map: this.asphaltTex,
        roughness: 0.2,
        metalness: 0.42,
      })
    );
    highwayMesh.rotation.x = -Math.PI / 2;
    highwayMesh.position.set(0.5, 0, -25);
    highwayMesh.receiveShadow = true;
    this.scene.add(highwayMesh);

    const terrain = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      new THREE.MeshStandardMaterial({ color: 0x050609, roughness: 0.96, metalness: 0.04 })
    );
    terrain.rotation.x = -Math.PI / 2;
    terrain.position.set(0, -0.04, -25);
    this.scene.add(terrain);

    // Crisp outer white shoulder line (foreground, flat on road — NEVER blocks truck wheels!) + far amber median
    const solidWhiteMat = new THREE.MeshBasicMaterial({ color: 0xe6ecf5, transparent: true, opacity: 0.4 });
    const solidAmberMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.45 });
    const shoulderGeo = new THREE.PlaneGeometry(0.15, 220);

    const nearShoulder = new THREE.Mesh(shoulderGeo, solidWhiteMat);
    nearShoulder.rotation.x = -Math.PI / 2;
    nearShoulder.position.set(6.4, 0.015, -25);
    this.scene.add(nearShoulder);

    const farMedian = new THREE.Mesh(shoulderGeo, solidAmberMat);
    farMedian.rotation.x = -Math.PI / 2;
    farMedian.position.set(-8.6, 0.015, -25);
    this.scene.add(farMedian);

    // Rushing dashed white interstate lane lines (both near & far lanes for clear high-speed motion!)
    const dashGeo = new THREE.PlaneGeometry(0.16, 3.8);
    const dashWhiteMat = new THREE.MeshBasicMaterial({ color: 0xf4f7fb, transparent: true, opacity: 0.72 });
    const catEyeMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.78 });

    const dashCount = 17;
    const dashSpacing = this.loopSpan / dashCount;
    for (let i = 0; i < dashCount; i++) {
      const z = -100 + i * dashSpacing;
      // Foreground passing lane dash (right beside the truck's spinning wheels!)
      const dNear = new THREE.Mesh(dashGeo, dashWhiteMat);
      dNear.rotation.x = -Math.PI / 2;
      dNear.position.set(3.4, 0.018, z);
      this.scene.add(dNear);
      this.roadDashes.push(dNear);

      // Far lane dash
      const dFar = new THREE.Mesh(dashGeo, dashWhiteMat);
      dFar.rotation.x = -Math.PI / 2;
      dFar.position.set(-2.6, 0.018, z);
      this.scene.add(dFar);
      this.roadDashes.push(dFar);

      // Subtle reflective crimson road cat-eye stud along foreground shoulder
      const stud = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.55), catEyeMat);
      stud.rotation.x = -Math.PI / 2;
      stud.position.set(6.4, 0.02, z);
      this.scene.add(stud);
      this.roadDashes.push(stud);
    }

    // Steel Interstate Guardrail placed cleanly on the FAR median side ONLY (zero foreground wheel obstruction!)
    const farRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 220), this.mat.guardrailSteel);
    farRail.position.set(-9.4, 0.68, -25);
    this.scene.add(farRail);

    const postGeo = new THREE.BoxGeometry(0.1, 0.9, 0.1);
    const reflGeo = new THREE.BoxGeometry(0.06, 0.16, 0.06);
    const postCount = 18;
    const postStep = this.loopSpan / postCount;
    for (let i = 0; i < postCount; i++) {
      const z = -100 + i * postStep;
      const postGroup = new THREE.Group();
      const postL = new THREE.Mesh(postGeo, this.mat.darkSteel);
      postL.position.set(-9.35, 0.45, 0);
      const reflL = new THREE.Mesh(reflGeo, this.mat.amberMarker);
      reflL.position.set(-9.25, 0.78, 0);
      postGroup.add(postL, reflL);
      postGroup.position.z = z;
      this.scene.add(postGroup);
      this.milePosts.push(postGroup);
    }

    // Sleek Modern Overhead Interstate Streetlight Poles with Soft Radial Glow Halos (NO ugly hard cones!)
    const poleCount = this.isMobile ? 5 : 7;
    const poleStep = this.loopSpan / poleCount;
    for (let i = 0; i < poleCount; i++) {
      const pole = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.13, 10.2, 8), this.mat.darkSteel);
      shaft.position.set(-9.1, 5.1, 0);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.1, 0.1), this.mat.darkSteel);
      arm.position.set(-7.1, 10.1, 0);
      const housing = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.14, 0.38), this.mat.gunmetal);
      housing.position.set(-5.1, 10.04, 0);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.06, 0.28), this.mat.streetLampGlow);
      lamp.position.set(-5.1, 9.96, 0);

      pole.add(shaft, arm, housing, lamp);
      this.addGlowSprite(pole, this.glowTexWarm, -5.1, 9.85, 0, 3.8, 0.65);

      pole.position.z = -100 + i * poleStep;
      this.scene.add(pole);
      this.streetLights.push(pole);
    }
  }

  /**
   * Sculpted Automotive Tire + Deep-Dish Polished Silver Alcoa Wheel Rim (LatheGeometry)
   */
  createWheel(radius = 0.56, width = 0.32, isDual = false, faceSign = 1) {
    const group = new THREE.Group();
    const offsets = isDual ? [-0.19, 0.19] : [0];

    // Rounded-shoulder rubber tire cross-section via LatheGeometry
    const hw = width * 0.5;
    const rIn = radius * 0.56;
    const pts = [
      new THREE.Vector2(rIn, -hw * 0.85),
      new THREE.Vector2(radius * 0.88, -hw),
      new THREE.Vector2(radius, -hw * 0.78),
      new THREE.Vector2(radius, hw * 0.78),
      new THREE.Vector2(radius * 0.88, hw),
      new THREE.Vector2(rIn, hw * 0.85),
    ];
    const tireGeo = new THREE.LatheGeometry(pts, 28);
    tireGeo.rotateZ(Math.PI / 2);

    offsets.forEach((ox) => {
      const tire = new THREE.Mesh(tireGeo, this.mat.rubber);
      tire.position.x = ox;
      tire.castShadow = true;
      group.add(tire);

      // Deep-dish mirror-polished silver Alcoa outer wheel rim
      const rimBarrel = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.58, radius * 0.58, width * 0.84, 24),
        this.mat.chrome
      );
      rimBarrel.rotation.z = Math.PI / 2;
      rimBarrel.position.x = ox;
      group.add(rimBarrel);

      // Dark inner brake cavity ring for authentic depth
      const dishShadow = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.47, radius * 0.47, width * 0.88, 20),
        this.mat.darkSteel
      );
      dishShadow.rotation.z = Math.PI / 2;
      dishShadow.position.x = ox;
      group.add(dishShadow);

      // Polished chrome wheel face disc + center hubcap
      const faceDisc = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.44, radius * 0.44, width * 0.9, 20),
        this.mat.brushedAluminum
      );
      faceDisc.rotation.z = Math.PI / 2;
      faceDisc.position.x = ox;
      group.add(faceDisc);

      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.19, radius * 0.23, width + 0.08, 16),
        this.mat.chrome
      );
      hub.rotation.z = Math.PI / 2;
      hub.position.x = ox + faceSign * 0.02;
      group.add(hub);

      // 8 Vent Holes / Lug Nuts around hub so highway spin reads ultra-crisp!
      for (let k = 0; k < 8; k++) {
        const ang = (k / 8) * Math.PI * 2;
        const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, width + 0.05, 8), this.mat.darkSteel);
        lug.rotation.z = Math.PI / 2;
        lug.position.set(ox, Math.cos(ang) * radius * 0.34, Math.sin(ang) * radius * 0.34);
        group.add(lug);
      }
    });

    this.wheels.push(group);
    return group;
  }

  /**
   * High-DPI 2048x768 Crisp Branded JS Transportation 53' Trailer Livery
   */
  createTrailerLiveryTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = 768;
    const ctx = canvas.getContext('2d');

    // Sleek satin-white aluminum trailer sheet with subtle vertical seam shading
    const grad = ctx.createLinearGradient(0, 0, 0, 768);
    grad.addColorStop(0, '#f3f6fa');
    grad.addColorStop(0.5, '#e4e9f1');
    grad.addColorStop(1, '#cfd6e2');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 2048, 768);

    // Realistic trailer panel rivets & subtle ribs
    ctx.strokeStyle = 'rgba(15,23,42,0.065)';
    ctx.lineWidth = 3;
    for (let x = 48; x < 2048; x += 56) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 768);
      ctx.stroke();
    }

    // Brushed aluminum top & bottom rub rails
    ctx.fillStyle = '#aeb7c4';
    ctx.fillRect(0, 0, 2048, 24);
    ctx.fillRect(0, 728, 2048, 40);

    // Signature JS Crimson architectural livery band
    ctx.fillStyle = '#EA580C';
    ctx.fillRect(0, 520, 2048, 68);
    ctx.fillStyle = '#0B0E14';
    ctx.fillRect(0, 588, 2048, 34);

    // Hexagonal JS Emblem on trailer front quarter
    ctx.save();
    ctx.translate(220, 290);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const px = Math.cos(a) * 105;
      const py = Math.sin(a) * 105;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = '#0B0E14';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#EA580C';
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 102px "Barlow Condensed", Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('JS', 0, 6);
    ctx.restore();

    // Crisp Brand Wordmark
    ctx.fillStyle = '#0B0E14';
    ctx.font = '800 154px "Barlow Condensed", Impact, sans-serif';
    ctx.fillText('JS TRANSPORTATION', 370, 310);

    ctx.fillStyle = '#EA580C';
    ctx.font = '700 38px monospace';
    ctx.fillText('KANSAS CITY, KS   //   48 STATES   //   EST. 2008', 376, 392);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 32px monospace';
    ctx.fillText('USDOT 1721987   •   MC 633631   •   24/7 DISPATCH (913) 422-6657', 376, 565);

    // Authentic DOT Red/White reflective conspicuity tape along bottom rail
    for (let x = 32; x < 2016; x += 96) {
      ctx.fillStyle = (x / 96) % 2 === 0 ? '#F97316' : '#FFFFFF';
      ctx.fillRect(x, 704, 72, 18);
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

    // --- 1. HEAVY STEEL CHASSIS RAILS & FIFTH WHEEL DECK ---
    const frameRails = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.28, 8.2), this.mat.darkSteel);
    frameRails.position.set(0, 0.84, 1.35);
    frameRails.castShadow = true;
    this.chassisGroup.add(frameRails);

    // Diamond-plate catwalk deck behind sleeper
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.08, 1.6), this.mat.brushedAluminum);
    deck.position.set(0, 1.04, -1.6);
    this.chassisGroup.add(deck);

    // --- 2. SCULPTED CURVED CHROME AMERICAN FRONT BUMPER ---
    const bumperShape = new THREE.Shape();
    bumperShape.moveTo(-1.28, 0.16);
    bumperShape.lineTo(1.28, 0.16);
    bumperShape.quadraticCurveTo(1.34, 0.16, 1.34, 0.08);
    bumperShape.lineTo(1.34, -0.22);
    bumperShape.quadraticCurveTo(1.34, -0.28, 1.26, -0.28);
    bumperShape.lineTo(-1.26, -0.28);
    bumperShape.quadraticCurveTo(-1.34, -0.28, -1.34, -0.22);
    bumperShape.lineTo(-1.34, 0.08);
    bumperShape.quadraticCurveTo(-1.34, 0.16, -1.28, 0.16);

    const bumperGeo = new THREE.ExtrudeGeometry(bumperShape, {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 4,
    });
    const bumper = new THREE.Mesh(bumperGeo, this.mat.chrome);
    bumper.position.set(0, 0.72, 5.26);
    bumper.castShadow = true;
    this.chassisGroup.add(bumper);

    // Bumper recessed fog lamps + amber corner markers + chrome license plate
    [-0.92, 0.92].forEach((x) => {
      const fog = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.06), this.mat.headlightGlow);
      fog.position.set(x, 0.64, 5.64);
      this.chassisGroup.add(fog);
      this.addGlowSprite(this.chassisGroup, this.glowTexWarm, x, 0.64, 5.72, 0.72, 0.55);
    });

    // --- 3. SCULPTED BEVELED LONG-NOSE HOOD (ExtrudeGeometry with curved crown) ---
    const hoodProfile = new THREE.Shape();
    hoodProfile.moveTo(-0.78, 0);
    hoodProfile.lineTo(0.78, 0);
    hoodProfile.lineTo(0.75, 1.12);
    hoodProfile.quadraticCurveTo(0.72, 1.38, 0.42, 1.42);
    hoodProfile.lineTo(-0.42, 1.42);
    hoodProfile.quadraticCurveTo(-0.72, 1.38, -0.75, 1.12);
    hoodProfile.closePath();

    const hoodGeo = new THREE.ExtrudeGeometry(hoodProfile, {
      depth: 2.58,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 5,
    });
    const hood = new THREE.Mesh(hoodGeo, this.mat.obsidianPaint);
    hood.position.set(0, 0.98, 2.55);
    hood.castShadow = true;
    this.chassisGroup.add(hood);

    // Crisp horizontal chrome + crimson hood trim spears
    [-0.81, 0.81].forEach((x) => {
      const chromeTrim = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.04, 2.52), this.mat.chrome);
      chromeTrim.position.set(x, 1.88, 3.84);
      this.chassisGroup.add(chromeTrim);

      const crimsonStripe = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.065, 2.52), this.mat.crimsonPaint);
      crimsonStripe.position.set(x, 1.80, 3.84);
      this.chassisGroup.add(crimsonStripe);
    });

    // --- 4. ICONIC ARCHED-CROWN PETERBILT CHROME RADIATOR GRILLE ---
    const grilleShape = new THREE.Shape();
    grilleShape.moveTo(-0.68, 0);
    grilleShape.lineTo(0.68, 0);
    grilleShape.lineTo(0.66, 1.32);
    grilleShape.quadraticCurveTo(0.64, 1.54, 0.36, 1.56);
    grilleShape.lineTo(-0.36, 1.56);
    grilleShape.quadraticCurveTo(-0.64, 1.54, -0.66, 1.32);
    grilleShape.closePath();

    const grilleGeo = new THREE.ExtrudeGeometry(grilleShape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 4,
    });
    const grilleShell = new THREE.Mesh(grilleGeo, this.mat.chrome);
    grilleShell.position.set(0, 0.94, 5.1);
    grilleShell.castShadow = true;
    this.chassisGroup.add(grilleShell);

    const grilleCore = new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.28, 0.08), this.mat.darkSteel);
    grilleCore.position.set(0, 1.66, 5.32);
    this.chassisGroup.add(grilleCore);

    // 13 fine vertical chrome slats
    for (let i = -6; i <= 6; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.024, 1.26, 0.05), this.mat.chrome);
      slat.position.set(i * 0.09, 1.66, 5.35);
      this.chassisGroup.add(slat);
    }

    // Crimson oval JS grille crest + chrome hood ornament
    const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 18), this.mat.crimsonPaint);
    badge.rotation.x = Math.PI / 2;
    badge.scale.set(1.4, 1, 0.65);
    badge.position.set(0, 2.38, 5.36);
    this.chassisGroup.add(badge);

    const ornament = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.22), this.mat.chrome);
    ornament.position.set(0, 2.52, 5.08);
    this.chassisGroup.add(ornament);

    // --- 5. CURVED WRAP-AROUND FRONT WHEEL FENDERS + CHROME HEADLIGHT PODS ---
    const fenderShape = new THREE.Shape();
    fenderShape.moveTo(-0.95, -0.05);
    fenderShape.quadraticCurveTo(-0.92, 0.56, -0.32, 0.64);
    fenderShape.lineTo(0.45, 0.62);
    fenderShape.quadraticCurveTo(0.95, 0.52, 0.98, 0.02);
    fenderShape.lineTo(0.84, 0.02);
    fenderShape.quadraticCurveTo(0.80, 0.40, 0.42, 0.48);
    fenderShape.lineTo(-0.30, 0.50);
    fenderShape.quadraticCurveTo(-0.78, 0.42, -0.82, -0.05);
    fenderShape.closePath();

    const fenderGeo = new THREE.ExtrudeGeometry(fenderShape, {
      depth: 0.56,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 3,
    });
    fenderGeo.rotateY(Math.PI / 2);

    [-1.08, 1.08].forEach((x) => {
      const sign = Math.sign(x);
      const fender = new THREE.Mesh(fenderGeo, this.mat.obsidianPaint);
      fender.position.set(sign > 0 ? 0.78 : -1.34, 0.78, 4.16);
      fender.castShadow = true;
      this.chassisGroup.add(fender);

      // Chrome headlight housing mounted cleanly beside grille
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.24, 0.34), this.mat.chrome);
      pod.position.set(x, 1.26, 5.02);
      this.chassisGroup.add(pod);

      // Dual modern projector LED lenses + crisp soft glow sprites
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.05), this.mat.headlightGlow);
      lamp.position.set(x, 1.26, 5.20);
      this.chassisGroup.add(lamp);
      this.addGlowSprite(this.chassisGroup, this.glowTexWhite, x, 1.26, 5.26, 1.48, 0.78);

      // Amber turn-signal strip on fender edge
      const turn = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.08), this.mat.amberMarker);
      turn.position.set(x + sign * 0.18, 1.26, 5.14);
      this.chassisGroup.add(turn);

      // Subtle volumetric headlight beam on highway mist
      const beam = new THREE.Mesh(
        new THREE.ConeGeometry(2.5, 16.5, 22, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xf6f0dc,
          transparent: true,
          opacity: 0.068,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      beam.rotation.x = -Math.PI / 2 + 0.07;
      beam.position.set(x, 0.88, 13.4);
      this.chassisGroup.add(beam);

      // Polished cylindrical chrome Breather / Air Cleaners beside cowl
      const airCleaner = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.96, 20), this.mat.chrome);
      airCleaner.position.set(x * 0.93, 1.88, 2.74);
      airCleaner.castShadow = true;
      this.chassisGroup.add(airCleaner);
      const airCap = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.08, 20), this.mat.chrome);
      airCap.position.set(x * 0.93, 2.38, 2.74);
      this.chassisGroup.add(airCap);
    });

    // --- 6. SCULPTED DAY CAB + HIGH-ROOF SLEEPER + CURVED AERODYNAMIC FAIRING ---
    const cabGeo = new THREE.BoxGeometry(2.26, 2.08, 1.56);
    const cab = new THREE.Mesh(cabGeo, this.mat.obsidianPaint);
    cab.position.set(0, 2.12, 1.82);
    cab.castShadow = true;
    this.chassisGroup.add(cab);

    // Split wrap-around tinted windshield with chrome center divider & frame
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.72, 0.08), this.mat.tintedGlass);
    windshield.position.set(0, 2.54, 2.61);
    windshield.rotation.x = -0.09;
    this.chassisGroup.add(windshield);

    const wDivider = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.74, 0.1), this.mat.chrome);
    wDivider.position.set(0, 2.54, 2.63);
    wDivider.rotation.x = -0.09;
    this.chassisGroup.add(wDivider);

    // Sleek angled polished stainless drop sun visor
    const visor = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.24, 0.38), this.mat.chrome);
    visor.position.set(0, 2.98, 2.74);
    visor.rotation.x = 0.24;
    this.chassisGroup.add(visor);

    // 5 Classic American Amber Roof Clearance Lights with soft halos
    [-0.78, -0.36, 0, 0.36, 0.78].forEach((x) => {
      const marker = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.14), this.mat.amberMarker);
      marker.position.set(x, 3.20, 2.50);
      this.chassisGroup.add(marker);
      this.addGlowSprite(this.chassisGroup, this.glowTexAmber, x, 3.22, 2.56, 0.55, 0.72);
    });

    // High-Roof Sleeper Compartment
    const sleeper = new THREE.Mesh(new THREE.BoxGeometry(2.38, 2.58, 2.12), this.mat.obsidianPaint);
    sleeper.position.set(0, 2.40, 0.0);
    sleeper.castShadow = true;
    this.chassisGroup.add(sleeper);

    // Sculpted Curved Aerodynamic Roof Fairing (ExtrudeGeometry flowing smoothly into 53' trailer roof!)
    const fairingProfile = new THREE.Shape();
    fairingProfile.moveTo(0, 0);
    fairingProfile.lineTo(2.35, 0);
    fairingProfile.lineTo(2.35, 0.12);
    fairingProfile.bezierCurveTo(1.7, 0.35, 0.9, 1.05, 0, 1.12);
    fairingProfile.closePath();

    const fairingGeo = new THREE.ExtrudeGeometry(fairingProfile, {
      depth: 2.34,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 4,
    });
    fairingGeo.rotateY(-Math.PI / 2);
    const fairing = new THREE.Mesh(fairingGeo, this.mat.obsidianPaint);
    fairing.position.set(1.17, 3.16, -1.06);
    fairing.castShadow = true;
    this.chassisGroup.add(fairing);

    // Cab Details on Both Sides: Mirrors, Chrome Stacks, Steps, Fuel Tanks, Sleeper Windows, Pinstripes
    [-1.2, 1.2].forEach((x) => {
      const sign = Math.sign(x);

      // Subtle crisp JS crimson + chrome cab accent stripes
      const cabStripe = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.09, 3.62), this.mat.crimsonPaint);
      cabStripe.position.set(x, 1.80, 0.84);
      this.chassisGroup.add(cabStripe);
      const cabChrome = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, 3.62), this.mat.chrome);
      cabChrome.position.set(x, 1.88, 0.84);
      this.chassisGroup.add(cabChrome);

      // Door window + sleeper upper/lower tinted windows
      const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.64, 0.96), this.mat.tintedGlass);
      doorGlass.position.set(x * 0.96, 2.52, 1.84);
      this.chassisGroup.add(doorGlass);

      const sleeperWin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.56, 0.44), this.mat.tintedGlass);
      sleeperWin.position.set(x * 1.0, 2.60, -0.35);
      this.chassisGroup.add(sleeperWin);

      // Chrome door handle & grab bar
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 0.22), this.mat.chrome);
      handle.position.set(x * 0.98, 2.02, 1.48);
      this.chassisGroup.add(handle);

      // West Coast Chrome Side Mirrors with twin support brackets
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.62, 0.22), this.mat.chrome);
      mirror.position.set(x * 1.18, 2.48, 2.24);
      this.chassisGroup.add(mirror);
      [2.72, 2.22].forEach((my) => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.035, 0.035), this.mat.chrome);
        arm.position.set(x * 1.04, my, 2.24);
        this.chassisGroup.add(arm);
      });

      // Polished Cylindrical Aluminum Fuel Tanks with Stainless Straps & 2-Tier Entry Steps
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 2.55, 24), this.mat.brushedAluminum);
      tank.rotation.x = Math.PI / 2;
      tank.position.set(x * 0.88, 0.84, 0.95);
      tank.castShadow = true;
      this.chassisGroup.add(tank);

      [-0.1, 0.85, 1.85].forEach((sz) => {
        const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.365, 0.365, 0.07, 24), this.mat.chrome);
        strap.rotation.x = Math.PI / 2;
        strap.position.set(x * 0.88, 0.84, sz);
        this.chassisGroup.add(strap);
      });

      // Diamond-plate aluminum entry steps
      const step1 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 1.05), this.mat.chrome);
      step1.position.set(x * 1.04, 0.56, 1.72);
      this.chassisGroup.add(step1);
      const step2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 1.05), this.mat.chrome);
      step2.position.set(x * 1.04, 0.92, 1.72);
      this.chassisGroup.add(step2);

      // Dual Iconic Tall Chrome Vertical Exhaust Stacks with curved miter tips & heat shields
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 3.65, 20), this.mat.chrome);
      stack.position.set(x * 1.03, 2.82, 1.04);
      stack.castShadow = true;
      this.chassisGroup.add(stack);

      const heatShield = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 1.65, 20), this.mat.brushedAluminum);
      heatShield.position.set(x * 1.03, 2.15, 1.04);
      this.chassisGroup.add(heatShield);

      const stackTip = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.42, 20), this.mat.chrome);
      stackTip.position.set(x * 1.05, 4.72, 0.96);
      stackTip.rotation.x = -0.34;
      this.chassisGroup.add(stackTip);
    });

    // --- 7. TRACTOR WHEELS (STEER + TANDEM DRIVE AXLES) ---
    [-1.14, 1.14].forEach((x) => {
      const w = this.createWheel(0.56, 0.34, false, Math.sign(x));
      w.position.set(x, 0.56, 4.18);
      this.rigGroup.add(w);
    });
    [-1.45, -2.75].forEach((z) => {
      [-1.06, 1.06].forEach((x) => {
        const w = this.createWheel(0.56, 0.28, true, Math.sign(x));
        w.position.set(x, 0.56, z);
        this.rigGroup.add(w);
      });
    });

    // Polished stainless half-fenders over rear drive tandems
    [-1.12, 1.12].forEach((x) => {
      const qf = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.07, 2.85), this.mat.chrome);
      qf.position.set(x, 1.24, -2.1);
      this.chassisGroup.add(qf);
    });

    // --- 8. 53-FOOT JS TRANSPORTATION TRAILER WITH HOLOGRAPHIC X-RAY FREIGHT CARGO ---
    this.trailerSideMat = new THREE.MeshStandardMaterial({
      map: this.createTrailerLiveryTexture(),
      roughness: 0.28,
      metalness: 0.24,
      transparent: this.options.mode === 'hero',
      opacity: this.options.mode === 'hero' ? 0.42 : 1.0,
    });
    this.trailerRoofMat = this.mat.brushedAluminum.clone();
    if (this.options.mode === 'hero') {
      this.trailerRoofMat.transparent = true;
      this.trailerRoofMat.opacity = 0.55;
    }
    const trailerBox = new THREE.Mesh(new THREE.BoxGeometry(2.58, 2.94, 12.8), [
      this.trailerSideMat,
      this.trailerSideMat,
      this.trailerRoofMat,
      this.mat.darkSteel,
      this.mat.trailerWhite,
      this.mat.trailerWhite,
    ]);
    trailerBox.position.set(0, 2.78, -7.8);
    trailerBox.castShadow = true;
    trailerBox.receiveShadow = true;
    this.chassisGroup.add(trailerBox);

    // Holographic Glowing Amber/Orange X-Ray Cargo Pallets & Structural Wireframe Inside 53' Trailer (Hero Mode)
    if (this.options.mode === 'hero') {
      this.xrayGroup = new THREE.Group();
      this.xrayGroup.position.set(0, 2.78, -7.8);
      this.chassisGroup.add(this.xrayGroup);

      // Glowing orange holographic structural outline cage around the 53' trailer interior
      const cageEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(2.54, 2.9, 12.74));
      this.xrayCageMat = new THREE.LineBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.72,
      });
      const cageWire = new THREE.LineSegments(cageEdges, this.xrayCageMat);
      this.xrayGroup.add(cageWire);

      // Internal glowing stacked freight pallets (5 bays x 2 sides x 2 tiers = 20 glowing cargo units)
      const palletCoreMat = new THREE.MeshStandardMaterial({
        color: 0xea580c,
        emissive: 0xf97316,
        emissiveIntensity: 0.85,
        roughness: 0.35,
        metalness: 0.15,
        transparent: true,
        opacity: 0.52,
      });
      const palletEdgeMat = new THREE.LineBasicMaterial({
        color: 0xffd08a,
        transparent: true,
        opacity: 0.78,
      });
      this.xrayPalletMat = palletCoreMat;
      this.xrayPalletEdgeMat = palletEdgeMat;

      const palletGeo = new THREE.BoxGeometry(0.96, 1.04, 1.96);
      const palletEdgeGeo = new THREE.EdgesGeometry(palletGeo);
      for (let bay = 0; bay < 5; bay++) {
        const bz = -4.8 + bay * 2.38;
        [-0.56, 0.56].forEach((bx) => {
          [-0.64, 0.54].forEach((by) => {
            const pMesh = new THREE.Mesh(palletGeo, palletCoreMat);
            pMesh.position.set(bx, by, bz);
            this.xrayGroup.add(pMesh);
            const pWire = new THREE.LineSegments(palletEdgeGeo, palletEdgeMat);
            pWire.position.set(bx, by, bz);
            this.xrayGroup.add(pWire);
          });
        });
      }

      // Warm amber internal holographic core point lights illuminating the cargo bay & asphalt underneath
      const cargoLight1 = new THREE.PointLight(0xf97316, 4.5, 16, 1.8);
      cargoLight1.position.set(0, 0.2, 2.2);
      const cargoLight2 = new THREE.PointLight(0xffb020, 4.0, 16, 1.8);
      cargoLight2.position.set(0, 0.2, -3.2);
      this.xrayGroup.add(cargoLight1, cargoLight2);
      this.xrayLights = [cargoLight1, cargoLight2];

      // Sweeping vertical glowing X-Ray laser scanner bar gliding along the 53' trailer length
      this.xrayScannerMat = new THREE.MeshBasicMaterial({
        color: 0xffb347,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      this.xrayScanner = new THREE.Mesh(new THREE.PlaneGeometry(2.72, 3.04), this.xrayScannerMat);
      this.xrayScanner.position.set(0, 0, 0);
      this.xrayGroup.add(this.xrayScanner);
    }

    // Aerodynamic trailer side skirts & glowing LED clearance markers
    [-1.24, 1.24].forEach((x) => {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 6.4), this.mat.obsidianPaint);
      skirt.position.set(x, 0.96, -7.3);
      this.chassisGroup.add(skirt);

      [-2.8, -7.5, -12.4].forEach((z) => {
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 0.16), this.mat.amberMarker);
        led.position.set(x * 1.05, 1.38, z);
        this.chassisGroup.add(led);
        this.addGlowSprite(this.chassisGroup, this.glowTexAmber, x * 1.09, 1.38, z, 0.5, 0.6);
      });
    });

    // Rear ICC bumper + glowing red LED tail lights + mudflaps
    const icc = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.24, 0.2), this.mat.darkSteel);
    icc.position.set(0, 0.76, -14.2);
    this.chassisGroup.add(icc);

    [-0.95, -0.7, 0.7, 0.95].forEach((x) => {
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.06), this.mat.redTail);
      tail.position.set(x, 1.26, -14.24);
      this.chassisGroup.add(tail);
      this.addGlowSprite(this.chassisGroup, this.glowTexRed, x, 1.26, -14.3, 0.7, 0.65);
    });

    [-11.3, -12.6].forEach((z) => {
      [-1.06, 1.06].forEach((x) => {
        const w = this.createWheel(0.55, 0.28, true, Math.sign(x));
        w.position.set(x, 0.55, z);
        this.rigGroup.add(w);
      });
    });

    // Switchable Front Reefer Unit (used on Services 3D Rig Inspector)
    this.reeferGroup = new THREE.Group();
    const reeferHousing = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.98, 0.68), this.mat.brushedAluminum);
    reeferHousing.position.set(0, 3.18, -1.1);
    const reeferVent = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.82, 0.08), this.mat.darkSteel);
    reeferVent.position.set(0, 3.48, -0.74);
    const reeferTempLed = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.08), this.mat.reeferLed);
    reeferTempLed.position.set(0.65, 2.58, -0.74);
    this.reeferGroup.add(reeferHousing, reeferVent, reeferTempLed);
    this.reeferGroup.visible = this.options.trailerType === 'reefer';
    this.chassisGroup.add(this.reeferGroup);

    // Aligned cleanly in its interstate travel lane (+Z forward)
    this.rigGroup.position.set(0.6, 0, 0.4);
    this.rigGroup.rotation.y = 0;
  }

  buildHighwaySpeedStreaks() {
    const count = this.isMobile ? 24 : 56;
    const streakGeo = new THREE.BoxGeometry(0.022, 0.022, 2.8);
    const streakMat = new THREE.MeshBasicMaterial({
      color: 0xdbe6f6,
      transparent: true,
      opacity: 0.2,
    });
    this.speedStreaks = [];
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(streakGeo, streakMat);
      m.position.set(
        (Math.random() - 0.5) * 26,
        0.5 + Math.random() * 6.5,
        -60 + Math.random() * 115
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
      this.camera.fov = this.isPortrait ? 46 : this.isMobile ? 40 : 33;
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
      const dz = dt * this.highwaySpeed;

      // Speed-matched 18-wheel rotation
      const wheelAngular = dz / 0.56;
      for (const w of this.wheels) {
        w.rotation.x += wheelAngular;
      }

      if (this.asphaltTex) {
        this.asphaltTex.offset.y -= dz * 0.175;
      }

      for (const d of this.roadDashes) {
        d.position.z -= dz;
        if (d.position.z < -100) d.position.z += this.loopSpan;
      }

      for (const post of this.milePosts) {
        post.position.z -= dz;
        if (post.position.z < -100) post.position.z += this.loopSpan;
      }

      for (const pole of this.streetLights) {
        pole.position.z -= dz;
        if (pole.position.z < -100) pole.position.z += this.loopSpan;
      }

      for (const light of this.passingPoolLights) {
        light.position.z -= dz;
        if (light.position.z < -55) light.position.z += 130;
      }

      for (const s of this.speedStreaks) {
        s.position.z -= dz * 1.45;
        if (s.position.z < -60) s.position.z += 115;
      }

      // Authentic highway air-ride suspension feel
      if (this.chassisGroup) {
        this.chassisGroup.position.y = Math.sin(t * 7.2) * 0.013 + Math.sin(t * 2.7) * 0.01;
        this.chassisGroup.rotation.z = Math.sin(t * 1.8) * 0.0035;
      }
    }

    // Locked Pure Highway Chase Camera + Smooth Hero 3/4 Front <-> X-Ray Cargo Profile Sweep!
    const desiredPos = this.targetCamPos.clone();
    const desiredLook = this.targetLookAt.clone();

    if (this.options.mode === 'hero' && !this.isPortrait) {
      // Smooth 11-second cinema cycle: 3/4 front headlight view <-> side-profile X-ray holographic cargo view
      const cycle = this.reducedMotion ? 0.65 : (Math.sin(t * 0.45 - 0.8) + 1) * 0.5;
      desiredPos.lerpVectors(this.highwayCam.desktopFront.pos, this.highwayCam.desktopSide.pos, cycle);
      desiredLook.lerpVectors(this.highwayCam.desktopFront.look, this.highwayCam.desktopSide.look, cycle);

      // Sync Holographic X-Ray trailer reveal smoothly with camera sweep!
      const xrayAmount = 0.28 + cycle * 0.72;
      if (this.trailerSideMat) {
        this.trailerSideMat.opacity = 0.92 - xrayAmount * 0.64;
      }
      if (this.trailerRoofMat) {
        this.trailerRoofMat.opacity = 0.92 - xrayAmount * 0.45;
      }
      if (this.xrayPalletMat) {
        this.xrayPalletMat.opacity = 0.16 + xrayAmount * 0.48;
        this.xrayPalletMat.emissiveIntensity = 0.45 + xrayAmount * 0.95;
      }
      if (this.xrayPalletEdgeMat) {
        this.xrayPalletEdgeMat.opacity = 0.2 + xrayAmount * 0.68;
      }
      if (this.xrayCageMat) {
        this.xrayCageMat.opacity = 0.25 + xrayAmount * 0.65;
      }
      if (this.xrayLights) {
        this.xrayLights[0].intensity = 1.6 + xrayAmount * 4.2;
        this.xrayLights[1].intensity = 1.4 + xrayAmount * 3.8;
      }
      if (this.xrayScanner && !this.reducedMotion) {
        this.xrayScanner.position.z = Math.sin(t * 1.15) * 5.9;
        this.xrayScannerMat.opacity = 0.14 + xrayAmount * 0.34;
      }
    } else if (this.options.mode === 'hero' && this.isPortrait && this.xrayScanner && !this.reducedMotion) {
      this.xrayScanner.position.z = Math.sin(t * 1.15) * 5.9;
    }

    if (!this.reducedMotion) {
      desiredPos.y += Math.sin(t * 1.3) * 0.06;
      desiredPos.x += Math.sin(t * 0.42) * 0.18;
    }

    if (this.options.mode === 'hero') {
      const s = this.scrollProgress;
      desiredPos.z -= s * 3.4;
      desiredPos.y += s * 0.35;
      desiredLook.z -= s * 2.0;
    }

    desiredPos.x += this.mouse.x * 0.32;
    desiredPos.y -= this.mouse.y * 0.16;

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
    [this.glowTexWarm, this.glowTexWhite, this.glowTexAmber, this.glowTexRed].forEach((t) => t?.dispose());
    if (this.renderer) {
      this.renderer.domElement?.removeEventListener('webglcontextlost', this._onContextLost);
      this.renderer.dispose();
      this.renderer.domElement?.remove();
    }
  }
}
