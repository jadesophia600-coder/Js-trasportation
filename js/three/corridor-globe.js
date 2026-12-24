/**
 * JS TRANSPORTATION — 3D FREIGHT CORRIDOR NETWORK (THREE.JS)
 * Interactive 3D glowing logistics network radiating from Kansas City HQ
 * across Midwest, Northeast, Southeast, and 48-state OTR lanes.
 */

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const HUBS = [
  { name: 'Kansas City HQ', x: -0.4, z: 0.2, primary: true },
  { name: 'Chicago, IL', x: 1.5, z: -1.1 },
  { name: 'Columbus, OH', x: 2.8, z: -0.4 },
  { name: 'Hershey, PA', x: 4.3, z: -0.7 },
  { name: 'New York / NJ', x: 5.1, z: -0.9 },
  { name: 'Atlanta, GA', x: 2.9, z: 2.1 },
  { name: 'Dallas, TX', x: -0.6, z: 2.8 },
  { name: 'Denver, CO', x: -2.8, z: -0.1 },
  { name: 'Los Angeles, CA', x: -5.4, z: 1.5 },
  { name: 'Seattle, WA', x: -5.1, z: -2.6 },
];

export class FreightCorridorScene {
  constructor(container) {
    this.container = container;
    this.disposed = false;
    this.packets = [];
    this.mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    this.clock = new THREE.Clock();

    try {
      this.init();
    } catch (err) {
      console.warn('[JS 3D Corridor] WebGL skipped:', err);
    }
  }

  init() {
    const w = this.container.clientWidth || 960;
    const h = this.container.clientHeight || 480;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050609);
    this.scene.fog = new THREE.FogExp2(0x050609, 0.045);

    const aspect = w / Math.max(h, 1);
    const isNarrow = aspect < 1.15;
    this.camera = new THREE.PerspectiveCamera(isNarrow ? 50 : 40, aspect, 0.1, 100);
    this.camera.position.set(0.2, isNarrow ? 9.2 : 7.2, isNarrow ? 12.8 : 9.8);
    this.camera.lookAt(0.0, 0.2, 0.2);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    this.networkGroup = new THREE.Group();
    this.scene.add(this.networkGroup);

    // Architectural topographic grid plane
    const grid = new THREE.GridHelper(22, 34, 0x3b121b, 0x161a24);
    grid.material.transparent = true;
    grid.material.opacity = 0.45;
    this.networkGroup.add(grid);

    // Subtle continental dotted node matrix
    const dotPositions = [];
    for (let x = -6.2; x <= 5.8; x += 0.42) {
      for (let z = -3.1; z <= 3.2; z += 0.42) {
        const dist = Math.hypot(x * 0.72, z * 1.15);
        if (dist < 4.5 + Math.sin(x * 0.9) * 0.55) {
          dotPositions.push(x, 0.04, z);
        }
      }
    }
    const dotGeo = new THREE.BufferGeometry();
    dotGeo.setAttribute('position', new THREE.Float32BufferAttribute(dotPositions, 3));
    const dotMat = new THREE.PointsMaterial({ color: 0x3b4456, size: 0.09, transparent: true, opacity: 0.75 });
    this.networkGroup.add(new THREE.Points(dotGeo, dotMat));

    // Hub Beacons & Glowing Freight Arcs from Kansas City HQ
    const kc = HUBS[0];
    const kcVec = new THREE.Vector3(kc.x, 0.12, kc.z);

    // Pulsing KC HQ Beacon Ring
    this.hqRing = new THREE.Mesh(
      new THREE.RingGeometry(0.22, 0.34, 32),
      new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    this.hqRing.rotation.x = -Math.PI / 2;
    this.hqRing.position.set(kc.x, 0.08, kc.z);
    this.networkGroup.add(this.hqRing);

    HUBS.forEach((hub, idx) => {
      const node = new THREE.Mesh(
        new THREE.SphereGeometry(hub.primary ? 0.16 : 0.09, 16, 16),
        new THREE.MeshBasicMaterial({ color: hub.primary ? 0xf97316 : 0xd8dce3 })
      );
      node.position.set(hub.x, 0.12, hub.z);
      this.networkGroup.add(node);

      if (!hub.primary) {
        const dest = new THREE.Vector3(hub.x, 0.12, hub.z);
        const mid = kcVec.clone().lerp(dest, 0.5);
        mid.y = 0.85 + kcVec.distanceTo(dest) * 0.24;

        const curve = new THREE.QuadraticBezierCurve3(kcVec, mid, dest);
        const points = curve.getPoints(48);
        const lineGeo = new THREE.BufferGeometry().setFromPoints(points);
        const isCoreLane = idx <= 5;
        const lineMat = new THREE.LineBasicMaterial({
          color: isCoreLane ? 0xea580c : 0x5c687c,
          transparent: true,
          opacity: isCoreLane ? 0.82 : 0.42,
        });
        this.networkGroup.add(new THREE.Line(lineGeo, lineMat));

        // Animated GPS freight packet traveling along the corridor
        const packet = new THREE.Mesh(
          new THREE.SphereGeometry(isCoreLane ? 0.085 : 0.06, 10, 10),
          new THREE.MeshBasicMaterial({ color: isCoreLane ? 0xffffff : 0x22c55e })
        );
        this.networkGroup.add(packet);
        this.packets.push({
          mesh: packet,
          curve,
          t: Math.random(),
          speed: 0.12 + Math.random() * 0.14,
        });
      }
    });

    this._onResize = () => {
      if (this.disposed || !this.container) return;
      const nw = this.container.clientWidth || window.innerWidth;
      const nh = this.container.clientHeight || 340;
      const naspect = nw / Math.max(nh, 1);
      const narrow = naspect < 1.15;
      this.camera.fov = narrow ? 50 : 40;
      this.camera.position.set(0.2, narrow ? 9.2 : 7.2, narrow ? 12.8 : 9.8);
      this.camera.aspect = naspect;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(nw, nh);
    };

    this._onPointer = (e) => {
      this.mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
      this.mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };

    window.addEventListener('resize', this._onResize);
    window.addEventListener('pointermove', this._onPointer, { passive: true });
    this.animate();
  }

  animate() {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(() => this.animate());

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.getElapsedTime();

    this.mouse.x += (this.mouse.tx - this.mouse.x) * 0.05;
    this.mouse.y += (this.mouse.ty - this.mouse.y) * 0.05;

    this.networkGroup.rotation.y = this.mouse.x * 0.22 + Math.sin(t * 0.25) * 0.08;
    this.networkGroup.rotation.x = this.mouse.y * 0.08;

    // Pulse Kansas City HQ ring
    const pulse = 1 + (t % 1.8) * 1.4;
    this.hqRing.scale.set(pulse, pulse, 1);
    this.hqRing.material.opacity = Math.max(0, 0.85 - (t % 1.8) * 0.47);

    // Move GPS freight packets along curves
    for (const p of this.packets) {
      p.t = (p.t + dt * p.speed) % 1;
      p.mesh.position.copy(p.curve.getPointAt(p.t));
    }

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('pointermove', this._onPointer);
    this.renderer?.dispose();
  }
}
