/**
 * hologram3d.js
 * Real True-3D Holographic Human Anatomical Body Scanner
 * Powered by Three.js WebGL with Full 360-Degree Multi-Axis OrbitControls
 */

export class Hologram3DViewer {
  constructor(options = {}) {
    this.container = options.container || document.getElementById('mannequin-container');
    this.canvas = options.canvas || document.getElementById('hologram3dCanvas');
    this.svg = options.svg || document.getElementById('human-mannequin-svg');
    this.angleDisplay = options.angleDisplay || document.getElementById('holo-angle-display');

    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.controls = null;
    this.humanGroup = null;
    this.humanModelWrapper = null;

    this.organs = {};
    this.clock = null;
    this.isInitialized = false;
    this.isAutoOrbit = true;
    this.lastWidth = 0;
    this.lastHeight = 0;
    this.bodyScale = 1; // tinggi badan / 1.75

    this.init();
  }

  init() {
    if (!window.THREE) {
      console.warn('Three.js not loaded. Retrying in 100ms...');
      setTimeout(() => this.init(), 100);
      return;
    }

    if (this.isInitialized || !this.container) return;
    this.isInitialized = true;

    const width = this.container.clientWidth || 340;
    const height = this.container.clientHeight || 460;

    // 1. Scene
    this.scene = new THREE.Scene();

    // 2. Camera
    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    this.camera.position.set(0, 1.15, 1.7);

    // 3. WebGL Renderer with 100% Transparent Alpha
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(width, height, false);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x000000, 0); // 100% TRANSPARENT BACKGROUND (No Black Box)

    // 4. Clock
    this.clock = new THREE.Clock();

    // 5. Lights
    const ambientLight = new THREE.AmbientLight(0x00f2fe, 0.9);
    this.scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0x00ffff, 1.5);
    keyLight.position.set(2, 3, 3);
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x0088ff, 1.8);
    rimLight.position.set(-2, 2, -3);
    this.scene.add(rimLight);

    const bottomGlow = new THREE.PointLight(0x00f2fe, 1.4, 4);
    bottomGlow.position.set(0, 0.1, 0);
    this.scene.add(bottomGlow);

    // 6. Root Human Group
    this.humanGroup = new THREE.Group();
    this.scene.add(this.humanGroup);

    // 7. Holographic Pedestal & Laser Scan Ring
    this.createHoloPedestal();

    // 8. Internal 3D Anatomical Organs
    this.createInternalOrgans();

    // 9. Load Authentic 3D Human Body Model
    this.loadHumanModel();

    // 10. Orbit Controls (Full Multi-Axis Pitch, Yaw, Zoom)
    if (THREE.OrbitControls) {
      this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.08;
      this.controls.target.set(0, 1.15, 0);
      this.controls.minDistance = 0.9;
      this.controls.maxDistance = 3.0;
      this.controls.minPolarAngle = Math.PI * 0.10; // Pitch up (inspect from top)
      this.controls.maxPolarAngle = Math.PI * 0.90; // Pitch down (inspect from bottom)
      this.controls.autoRotate = this.isAutoOrbit;
      this.controls.autoRotateSpeed = 1.75;
      this.controls.enablePan = false;

      // User manual interaction pauses auto-rotate
      this.controls.addEventListener('start', () => {
        if (this.isAutoOrbit) {
          this.setAutoOrbit(false);
        }
      });
    }

    // 11. Resize Listener
    window.addEventListener('resize', () => this.handleResize());

    // 12. Animation Loop
    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
  }

  handleResize() {
    if (!this.container || !this.renderer || !this.camera) return;
    const width = this.container.clientWidth || 340;
    const height = this.container.clientHeight || 460;
    if (width === 0 || height === 0) return;

    this.camera.aspect = width / height;

    this.camera.fov = 40;
    this.frameCamera();

    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);

    if (!this.svg) {
      this.svg = document.getElementById('human-mannequin-svg');
    }
    if (this.svg) {
      this.svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
      this.svg.removeAttribute('preserveAspectRatio');
    }
  }

  /**
   * Kamera difokuskan ke badan (kepala sampai pinggul) karena kaki tidak ditampilkan.
   * Jarak kamera diperbesar bila wadahnya sempit supaya lengan tidak terpotong.
   */
  frameCamera() {
    const k = this.bodyScale || 1;
    const w = (this.container && this.container.clientWidth) || 340;
    const h = (this.container && this.container.clientHeight) || 460;
    const aspect = w / h;
    const halfFov = (this.camera.fov * Math.PI) / 360;
    const needH = 1.24 * k;           // tinggi area yang harus kelihatan
    const needW = 0.78 * k;           // lebar area (lengan kiri-kanan)
    const distH = needH / (2 * Math.tan(halfFov));
    const distW = needW / (2 * Math.tan(halfFov) * aspect);
    const dist = Math.max(distH, distW);
    const ty = 1.23 * k;
    this.camera.position.set(0, ty, dist);
    if (this.controls) {
      this.controls.target.set(0, ty, 0);
      this.controls.update();
    }
  }

  createHoloPedestal() {
    // Pedestal diletakkan tepat di bawah pinggul (badan tanpa kaki)
    const pedestal = new THREE.Group();
    pedestal.position.y = 0.80;
    pedestal.scale.setScalar(0.55);
    this.humanGroup.add(pedestal);

    // Holographic Circular Platform Rings
    const ringGeom1 = new THREE.RingGeometry(0.55, 0.58, 48);
    const ringMat1 = new THREE.MeshBasicMaterial({
      color: 0x00f2fe,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75
    });
    const ring1 = new THREE.Mesh(ringGeom1, ringMat1);
    ring1.rotation.x = -Math.PI / 2;
    ring1.position.y = 0.02;
    pedestal.add(ring1);
    this.pedestalRing1 = ring1;

    const ringGeom2 = new THREE.RingGeometry(0.72, 0.74, 48);
    const ringMat2 = new THREE.MeshBasicMaterial({
      color: 0x00a8ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.45
    });
    const ring2 = new THREE.Mesh(ringGeom2, ringMat2);
    ring2.rotation.x = -Math.PI / 2;
    ring2.position.y = 0.01;
    pedestal.add(ring2);
    this.pedestalRing2 = ring2;

    // Polar Grid Disc under feet
    const gridHelper = new THREE.PolarGridHelper(0.75, 8, 4, 32, 0x00f2fe, 0x005577);
    gridHelper.position.y = 0.015;
    pedestal.add(gridHelper);

    // Sleek Holographic Laser Scanning Ring (Sweeps up and down the body)
    const scanRingGeom = new THREE.RingGeometry(0.38, 0.41, 48);
    const scanRingMat = new THREE.MeshBasicMaterial({
      color: 0x00f2fe,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending
    });
    this.scanRing = new THREE.Mesh(scanRingGeom, scanRingMat);
    this.scanRing.rotation.x = -Math.PI / 2;
    this.scanRing.position.set(0, 0.95, 0);
    this.humanGroup.add(this.scanRing);
  }

  createInternalOrgans() {
    // 1. PULMO / LUNGS (Two anatomical lobes in thorax)
    const lungGroup = new THREE.Group();
    // Titik hotspot paru di paru kiri layar, jantung di kanan, supaya tidak numpuk
    lungGroup.position.set(-0.07, 1.22, 0.02);

    const lungMat = new THREE.MeshStandardMaterial({
      color: 0x00e5ff,
      emissive: 0x00b4d8,
      emissiveIntensity: 0.75,
      transparent: true,
      opacity: 0.75,
      roughness: 0.3
    });

    const leftLungGeom = new THREE.SphereGeometry(0.08, 16, 16);
    leftLungGeom.scale(0.8, 1.45, 0.75);
    const leftLung = new THREE.Mesh(leftLungGeom, lungMat);
    leftLung.position.set(-0.005, 0, 0);
    leftLung.rotation.z = -0.15;
    lungGroup.add(leftLung);

    const rightLungGeom = new THREE.SphereGeometry(0.08, 16, 16);
    rightLungGeom.scale(0.8, 1.45, 0.75);
    const rightLung = new THREE.Mesh(rightLungGeom, lungMat);
    rightLung.position.set(0.145, 0, 0);
    rightLung.rotation.z = 0.15;
    lungGroup.add(rightLung);

    this.humanGroup.add(lungGroup);
    this.organs.lungs = lungGroup;

    // 2. VASKULAR / HEART (Pulsing cardiac organ in upper left chest)
    const heartGroup = new THREE.Group();
    heartGroup.position.set(0.075, 1.27, 0.05);

    const heartMat = new THREE.MeshStandardMaterial({
      color: 0xff1744,
      emissive: 0xff0055,
      emissiveIntensity: 0.95,
      transparent: true,
      opacity: 0.85
    });
    const heartGeom = new THREE.SphereGeometry(0.05, 16, 16);
    heartGeom.scale(0.85, 1.1, 0.85);
    this.heartMesh = new THREE.Mesh(heartGeom, heartMat);
    heartGroup.add(this.heartMesh);

    // Heartbeat point light
    this.heartLight = new THREE.PointLight(0xff0055, 1.2, 0.8);
    heartGroup.add(this.heartLight);

    this.humanGroup.add(heartGroup);
    this.organs.bloodstream = heartGroup;

    // 3. USUS / DIGESTIVE GUT (Coiled luminous intestinal organ in abdomen)
    const gutGroup = new THREE.Group();
    gutGroup.position.set(0, 0.96, 0.04);

    const gutMat = new THREE.MeshStandardMaterial({
      color: 0x00f5d4,
      emissive: 0x00bbf9,
      emissiveIntensity: 0.65,
      transparent: true,
      opacity: 0.8
    });

    for (let i = 0; i < 4; i++) {
      const torusGeom = new THREE.TorusGeometry(0.058 - i * 0.007, 0.02, 10, 24);
      const torus = new THREE.Mesh(torusGeom, gutMat);
      torus.position.set((i % 2 === 0 ? 0.015 : -0.015), (i - 1.5) * 0.026, (i % 2) * 0.01);
      torus.rotation.x = Math.PI / 2.3;
      gutGroup.add(torus);
    }

    this.humanGroup.add(gutGroup);
    this.organs.gut = gutGroup;

    // 4. DERMIS / SKIN (Right forearm biological telemetry beacon)
    const dermisGroup = new THREE.Group();
    dermisGroup.position.set(-0.28, 1.02, 0.04);

    const dermisRingGeom = new THREE.RingGeometry(0.022, 0.038, 24);
    const dermisRingMat = new THREE.MeshBasicMaterial({
      color: 0xff6b35,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9
    });
    this.dermisBeacon = new THREE.Mesh(dermisRingGeom, dermisRingMat);
    dermisGroup.add(this.dermisBeacon);

    this.humanGroup.add(dermisGroup);
    this.organs.skin = dermisGroup;

    // 5. CEREBRAL BRAIN (Cranium)
    const brainGeom = new THREE.SphereGeometry(0.07, 16, 16);
    brainGeom.scale(0.85, 0.95, 1.05);
    const brainMat = new THREE.MeshStandardMaterial({
      color: 0x80d8ff,
      emissive: 0x0091ea,
      emissiveIntensity: 0.8,
      transparent: true,
      opacity: 0.65,
      wireframe: true
    });
    const brainMesh = new THREE.Mesh(brainGeom, brainMat);
    brainMesh.position.set(0, 1.58, 0.01);
    this.humanGroup.add(brainMesh);
    this.organs.brain = brainMesh;

    // 5.5 GASTRIC STOMACH (Acidic digestion organ)
    const stomachGroup = new THREE.Group();
    stomachGroup.position.set(-0.06, 1.08, 0.06);

    const stomachMat = new THREE.MeshStandardMaterial({
      color: 0xffeb3b,
      emissive: 0xffcc00,
      emissiveIntensity: 0.85,
      transparent: true,
      opacity: 0.8
    });
    const stomachGeom = new THREE.SphereGeometry(0.045, 16, 16);
    stomachGeom.scale(1.2, 0.9, 0.8);
    const stomachMesh = new THREE.Mesh(stomachGeom, stomachMat);
    stomachGroup.add(stomachMesh);
    
    this.humanGroup.add(stomachGroup);
    this.organs.stomach = stomachGroup;

    // 6. 3D VERTEBRAL SPINE (Back Column)
    const spineGroup = new THREE.Group();
    const spineMat = new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      transparent: true,
      opacity: 0.6
    });
    for (let v = 0; v < 14; v++) {
      const vertGeom = new THREE.CylinderGeometry(0.018, 0.022, 0.02, 10);
      const vertebra = new THREE.Mesh(vertGeom, spineMat);
      vertebra.position.set(0, 0.92 + v * 0.036, -0.045);
      spineGroup.add(vertebra);
    }
    this.humanGroup.add(spineGroup);

    // 7. 3D HOLOGRAPHIC RIBCAGE (Thoracic Cage)
    const ribGroup = new THREE.Group();
    const ribMat = new THREE.MeshBasicMaterial({
      color: 0x00f2fe,
      transparent: true,
      opacity: 0.4
    });
    for (let r = 0; r < 5; r++) {
      const ribRadius = 0.11 + (r < 3 ? r * 0.01 : (5 - r) * 0.01);
      const ribGeom = new THREE.TorusGeometry(ribRadius, 0.006, 6, 24, Math.PI * 1.6);
      const rib = new THREE.Mesh(ribGeom, ribMat);
      rib.position.set(0, 1.14 + r * 0.042, -0.01);
      rib.rotation.x = Math.PI / 2 + 0.12;
      rib.rotation.z = Math.PI * 0.2;
      ribGroup.add(rib);
    }
    this.humanGroup.add(ribGroup);
  }

  changeModel(modelUrl, targetHeight, internalScale = null) {
    if (this.humanModelWrapper) {
      this.humanGroup.remove(this.humanModelWrapper);
      this.humanModelWrapper = null;
    }

    // Group and scale internal organs proportionally
    if (!this.internalOrgansGroup) {
      this.internalOrgansGroup = new THREE.Group();
      const childrenToMove = [];
      this.humanGroup.children.forEach(c => {
        if (c !== this.humanModelWrapper) childrenToMove.push(c);
      });
      childrenToMove.forEach(c => this.internalOrgansGroup.add(c));
      this.humanGroup.add(this.internalOrgansGroup);
    }
    
    const ratio = targetHeight / 1.75;
    this.internalOrgansGroup.scale.set(ratio, ratio, ratio);
    this.bodyScale = ratio;
    if (this.camera) this.frameCamera();

    this.loadHumanModel(modelUrl, targetHeight);
  }

  showOrgans(organIds) {
    Object.entries(this.organs).forEach(([key, obj3d]) => {
      obj3d.visible = organIds.includes(key);
    });
  }

  loadHumanModel(modelUrl = null, targetHeight = 1.75) {
    // Tubuh dibuat langsung dari bentuk 3D sederhana (tanpa baju/topi),
    // supaya fokus ke organ di dalamnya. modelUrl tidak dipakai lagi.
    const wrapper = this.buildAnatomyBody();
    const scale = targetHeight / 1.75;
    wrapper.scale.set(scale, scale, scale);
    this.humanGroup.add(wrapper);
    this.humanModelWrapper = wrapper;
  }

  buildAnatomyBody() {
    const body = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0x8fd3ff,
      emissive: 0x2a7fc4,
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.26,
      roughness: 0.45,
      metalness: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const edgeMat = new THREE.MeshBasicMaterial({
      color: 0x5ab8ff,
      transparent: true,
      opacity: 0.18,
      side: THREE.BackSide,
      depthWrite: false
    });

    const addMesh = (geom, x, y, z) => {
      const m = new THREE.Mesh(geom, skinMat);
      m.position.set(x, y, z);
      body.add(m);
      const outline = new THREE.Mesh(geom, edgeMat);
      outline.position.copy(m.position);
      outline.rotation.copy(m.rotation);
      outline.scale.setScalar(1.04);
      body.add(outline);
      return m;
    };

    // Bagian tubuh berbentuk kapsul antara titik a dan b
    const limb = (ax, ay, az, bx, by, bz, rTop, rBottom) => {
      const a = new THREE.Vector3(ax, ay, az);
      const b = new THREE.Vector3(bx, by, bz);
      const len = a.distanceTo(b);
      const geom = new THREE.CylinderGeometry(rTop, rBottom, len, 20, 1, true);
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const m = addMesh(geom, mid.x, mid.y, mid.z);
      const dir = b.clone().sub(a).normalize();
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
      body.children[body.children.length - 1].quaternion.copy(m.quaternion);
      addMesh(new THREE.SphereGeometry(rBottom, 16, 12), bx, by, bz);
    };

    // Kepala & leher
    const headGeom = new THREE.SphereGeometry(0.1, 28, 20);
    headGeom.scale(0.88, 1.12, 0.98);
    addMesh(headGeom, 0, 1.62, 0);
    addMesh(new THREE.CylinderGeometry(0.042, 0.05, 0.09, 18, 1, true), 0, 1.49, 0);

    // Badan (dibuat dari profil yang diputar)
    const profile = [
      [0.0, 0.83], [0.08, 0.84], [0.135, 0.87], [0.16, 0.92], [0.155, 0.99], [0.13, 1.06],
      [0.14, 1.16], [0.165, 1.27], [0.18, 1.36], [0.17, 1.42], [0.11, 1.46], [0.05, 1.47], [0.0, 1.47]
    ].map(([r, y]) => new THREE.Vector2(r, y));
    const torsoGeom = new THREE.LatheGeometry(profile, 32);
    torsoGeom.scale(1, 1, 0.62);
    addMesh(torsoGeom, 0, 0, 0);

    // Lengan
    [-1, 1].forEach((side) => {
      addMesh(new THREE.SphereGeometry(0.05, 16, 12), side * 0.19, 1.40, 0);
      limb(side * 0.19, 1.40, 0, side * 0.25, 1.13, 0.0, 0.045, 0.036);
      limb(side * 0.25, 1.13, 0.0, side * 0.285, 0.88, 0.03, 0.036, 0.028);
      const hand = new THREE.SphereGeometry(0.038, 16, 12);
      hand.scale(0.75, 1.25, 0.5);
      addMesh(hand, side * 0.295, 0.83, 0.035);
    });

    // Kaki sengaja tidak dibuat: tampilan fokus ke badan & organ di dalamnya.

    body.traverse((c) => { if (c.isMesh) { c.frustumCulled = false; c.renderOrder = 2; } });
    return body;
  }

  rotateBy(deltaYawDeg, deltaPitchDeg = 0) {
    if (!this.controls) return;
    this.setAutoOrbit(false);

    const radY = (deltaYawDeg * Math.PI) / 180;
    const radX = (deltaPitchDeg * Math.PI) / 180;

    // Rotate camera spherical coords
    const offset = this.camera.position.clone().sub(this.controls.target);
    const spherical = new THREE.Spherical().setFromVector3(offset);

    spherical.theta += radY;
    spherical.phi = Math.max(this.controls.minPolarAngle, Math.min(this.controls.maxPolarAngle, spherical.phi - radX));

    offset.setFromSpherical(spherical);
    this.camera.position.copy(this.controls.target).add(offset);
    this.camera.lookAt(this.controls.target);
    this.controls.update();
  }

  resetView() {
    if (!this.controls) return;
    this.setAutoOrbit(false);
    this.frameCamera();
  }

  setAutoOrbit(enabled) {
    this.isAutoOrbit = enabled;
    if (this.controls) {
      this.controls.autoRotate = enabled;
    }
    const btn = document.getElementById('btn-holo-auto-orbit');
    if (btn) {
      if (enabled) btn.classList.add('active');
      else btn.classList.remove('active');
    }
  }

  /**
   * Label titik organ yang berdekatan bisa saling tumpuk (mis. "DARAH" & "PARU").
   * Label yang bertabrakan dipindah ke sisi seberang; bila masih tabrakan, digeser naik/turun.
   */
  resolveLabelCollisions(width) {
    const items = [];
    Object.keys(this.organs).forEach((organKey) => {
      const node = document.getElementById(`hotspot-${organKey}`);
      const label = node && node.querySelector('.hotspot-label');
      if (!label) return;
      const m = /translate\(([-\d.]+),\s*([-\d.]+)\)/.exec(node.getAttribute('transform') || '');
      if (!m) return;
      let w = 60;
      try { w = label.getComputedTextLength() || w; } catch (e) { /* belum dirender */ }
      label.setAttribute('y', '0');
      items.push({ label, x: +m[1], y: +m[2], w, side: label.getAttribute('text-anchor') === 'end' ? -1 : 1, dy: 0 });
    });

    const box = (it) => {
      const x0 = it.side > 0 ? it.x + 24 : it.x - 24 - it.w;
      return { x0, x1: x0 + it.w, y0: it.y + it.dy - 11, y1: it.y + it.dy + 11 };
    };
    const hits = (a, b) => {
      const p = box(a);
      const q = box(b);
      return p.x0 < q.x1 + 4 && q.x0 < p.x1 + 4 && p.y0 < q.y1 && q.y0 < p.y1;
    };
    const fits = (it) => { const b = box(it); return b.x0 >= 0 && b.x1 <= width; };
    // label juga tidak boleh menutupi titik organ lain (lingkaran ±16px)
    const onPin = (it) => {
      const b = box(it);
      return items.some((o) => o !== it && b.x0 < o.x + 16 && o.x - 16 < b.x1 && b.y0 < o.y + 16 && o.y - 16 < b.y1);
    };
    const bad = (it, placed) => onPin(it) || placed.some((p) => hits(it, p));

    // label yang keluar dari kotak dipindah ke sisi seberang
    items.forEach((it) => {
      if (fits(it)) return;
      it.side = -it.side;
      if (!fits(it)) it.side = -it.side;
    });

    items.sort((a, b) => a.y - b.y);
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const placed = items.slice(0, i);
      if (!bad(it, placed)) continue;
      // 1) coba sisi seberang
      it.side = -it.side;
      if (fits(it) && !bad(it, placed)) continue;
      it.side = -it.side;
      // 2) geser naik/turun sampai bebas
      const tries = [-22, 22, -36, 36];
      const free = tries.find((d) => { it.dy = d; return !bad(it, placed); });
      if (free === undefined) it.dy = 0;
    }

    items.forEach((it) => {
      it.label.setAttribute('x', it.side > 0 ? '24' : '-24');
      it.label.setAttribute('text-anchor', it.side > 0 ? 'start' : 'end');
      it.label.setAttribute('y', String(it.dy));
    });
  }

  /**
   * Titik organ yang terlalu dekat di layar (mis. saat diputar ke samping)
   * didorong menjauh supaya lingkarannya tidak saling tumpuk.
   */
  separatePins(pins) {
    const MIN = 40; // diameter lingkaran pin + jarak
    for (let iter = 0; iter < 6; iter++) {
      let moved = false;
      for (let i = 0; i < pins.length; i++) {
        for (let j = i + 1; j < pins.length; j++) {
          const a = pins[i];
          const b = pins[j];
          let dx = b.x - a.x;
          let dy = b.y - a.y;
          let d = Math.hypot(dx, dy);
          if (d >= MIN) continue;
          if (d < 0.01) { dx = 0; dy = 1; d = 1; }
          const push = (MIN - d) / 2;
          const ux = dx / d;
          const uy = dy / d;
          a.x -= ux * push; a.y -= uy * push;
          b.x += ux * push; b.y += uy * push;
          moved = true;
        }
      }
      if (!moved) break;
    }
    pins.forEach((p) => p.node.setAttribute('transform', `translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)})`));
  }

  updateHotspotsProjection() {
    if (!this.camera || !this.container) return;
    const width = this.container.clientWidth || 340;
    const height = this.container.clientHeight || 460;
    if (width === 0 || height === 0) return;

    const tempV = new THREE.Vector3();
    const camDir = new THREE.Vector3();
    this.camera.getWorldDirection(camDir);

    const pins = [];
    Object.entries(this.organs).forEach(([organKey, obj3d]) => {
      const node = document.getElementById(`hotspot-${organKey}`);
      if (!node) return;

      obj3d.getWorldPosition(tempV);

      // Vector from camera to organ
      const toOrgan = tempV.clone().sub(this.camera.position).normalize();
      const dot = toOrgan.dot(camDir);

      // Project 3D vector to Normalized Device Coordinates (-1 to +1)
      tempV.project(this.camera);

      // Convert NDC to 1:1 SVG pixel coords (0 to width, 0 to height)
      const screenX = (tempV.x * 0.5 + 0.5) * width;
      const screenY = (-tempV.y * 0.5 + 0.5) * height;

      if (obj3d.visible !== false) pins.push({ node, x: screenX, y: screenY });
      node.setAttribute('transform', `translate(${screenX.toFixed(1)}, ${screenY.toFixed(1)})`);

      // Dynamic label alignment to avoid overlapping the central pin
      const label = node.querySelector('.hotspot-label');
      if (label) {
        if (screenX < width * 0.5) {
          label.setAttribute('x', '-24');
          label.setAttribute('text-anchor', 'end');
        } else {
          label.setAttribute('x', '24');
          label.setAttribute('text-anchor', 'start');
        }
      }

      // Depth Occlusion: when organ is on backside of the 3D model
      if (tempV.z > 0.98 || dot < 0.2) {
        node.style.opacity = '0.25';
        node.style.filter = 'brightness(0.5) grayscale(0.7)';
      } else {
        node.style.opacity = '1';
        node.style.filter = 'none';
      }
    });

    this.separatePins(pins);
    this.resolveLabelCollisions(width);

    // Update telemetry angle readout
    if (this.angleDisplay && this.controls) {
      const offset = this.camera.position.clone().sub(this.controls.target);
      const spherical = new THREE.Spherical().setFromVector3(offset);

      let yawDeg = Math.round((spherical.theta * 180) / Math.PI) % 360;
      if (yawDeg < 0) yawDeg += 360;

      const pitchDeg = Math.round(90 - (spherical.phi * 180) / Math.PI);

      let viewDesc = 'DEPAN';
      if (yawDeg >= 315 || yawDeg < 45) viewDesc = 'ANTERIOR (DEPAN)';
      else if (yawDeg >= 45 && yawDeg < 135) viewDesc = 'LATERAL KANAN';
      else if (yawDeg >= 135 && yawDeg < 225) viewDesc = 'POSTERIOR (PUNGGUNG)';
      else viewDesc = 'LATERAL KIRI';

      this.angleDisplay.innerText = `3D: ${yawDeg}° (${viewDesc}) | PITCH: ${pitchDeg}°`;
    }
  }

  animate() {
    requestAnimationFrame(this.animate);

    const organSelectModal = document.getElementById('organ-select');
    const isVisible = organSelectModal && !organSelectModal.classList.contains('hidden');
    if (!isVisible) return;

    // Detect dimension changes (e.g. when modal just unhid or viewport changed)
    const cWidth = this.container ? this.container.clientWidth : 0;
    const cHeight = this.container ? this.container.clientHeight : 0;
    if (cWidth > 0 && cHeight > 0 && (cWidth !== this.lastWidth || cHeight !== this.lastHeight)) {
      this.lastWidth = cWidth;
      this.lastHeight = cHeight;
      this.handleResize();
    }

    const time = this.clock ? this.clock.getElapsedTime() : performance.now() * 0.001;

    // 1. Update OrbitControls
    if (this.controls) {
      this.controls.update();
    }

    // 2. Beating Heart animation
    if (this.heartMesh) {
      const beat = 1 + Math.pow(Math.sin(time * 3.8), 6) * 0.22;
      this.heartMesh.scale.set(0.85 * beat, 1.1 * beat, 0.85 * beat);
      if (this.heartLight) {
        this.heartLight.intensity = 0.8 + beat * 0.8;
      }
    }

    // 3. Rotating Pedestal Rings
    if (this.pedestalRing1) this.pedestalRing1.rotation.z += 0.008;
    if (this.pedestalRing2) this.pedestalRing2.rotation.z -= 0.005;

    // 4. Subtle Laser Scan Ring Sweep (No thick horizontal plank)
    if (this.scanRing) {
      this.scanRing.position.y = 0.86 + (Math.sin(time * 1.8) * 0.5 + 0.5) * 0.86;
    }

    // 5. Pulsing Dermis Beacon
    if (this.dermisBeacon) {
      const s = 1 + Math.sin(time * 4) * 0.15;
      this.dermisBeacon.scale.set(s, s, s);
    }

    // 6. Project 3D Organs to SVG 2D Hotspots
    this.updateHotspotsProjection();

    // 7. Render 3D WebGL Scene
    if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }
  }
}
