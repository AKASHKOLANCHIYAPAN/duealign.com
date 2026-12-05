/**
 * DUEALIGN × LUSION V3 — Procedural Three.js + GLSL WebGL Engine
 * Zero external 3D models. DPR capped at 2. Pauses on tab hidden.
 */

const THREE_CDN = 'https://unpkg.com/three@0.170.0/build/three.module.js';

const SIMPLEX_GLSL = /* glsl */ `
  vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x, 289.0);}
  vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}

  float snoise(vec3 v){
    const vec2  C = vec2(1.0/6.0, 1.0/3.0);
    const vec4  D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i  = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + 1.0 * C.xxx;
    vec3 x2 = x0 - i2 + 2.0 * C.xxx;
    vec3 x3 = x0 - 1.0 + 3.0 * C.xxx;
    i = mod(i, 289.0);
    vec4 p = permute(permute(permute(
              i.z + vec4(0.0, i1.z, i2.z, 1.0))
            + i.y + vec4(0.0, i1.y, i2.y, 1.0))
            + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 1.0/7.0;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0)*2.0 + 1.0;
    vec4 s1 = floor(b1)*2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
  }
`;

export class WebGLEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.THREE = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.rafId = null;
    this.clock = null;
    this.isPaused = false;
    this.isLowPower =
      window.innerWidth < 768 ||
      (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.mouse = { x: 0, y: 0, tx: 0, ty: 0, speed: 0 };
    this.velocity = 0;
    this.targetVelocity = 0;
    this.serviceFactor = 0.2;
    this.contactPulse = 0;

    this.state = {
      heroOpacity: 0.92,
      heroX: 0.75,
      heroY: 0.1,
      heroScale: 1.0,
      spheresOpacity: 0,
      latticeOpacity: 0,
      ribbonOpacity: 0,
    };

    this.groups = {};
    this.uniforms = {};
  }

  async init() {
    if (!this.canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return false;
    }

    try {
      const THREE = await import(THREE_CDN);
      this.THREE = THREE;

      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        alpha: true,
        antialias: !this.isLowPower,
        powerPreference: 'high-performance',
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(window.innerWidth, window.innerHeight);

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(
        45,
        window.innerWidth / Math.max(window.innerHeight, 1),
        0.1,
        100
      );
      this.camera.position.set(0, 0, 6.2);
      this.clock = new THREE.Clock();

      this.buildHeroSculpture();
      this.buildDualSpheres();
      this.buildServiceLattice();
      this.buildParticleRibbon();

      // Compile shaders upfront during preloader
      this.renderer.compile(this.scene, this.camera);

      this.bindEvents();
      this.startLoop();
      return true;
    } catch {
      // Graceful fallback on offline or WebGL-disabled environments
      return false;
    }
  }

  buildHeroSculpture() {
    const THREE = this.THREE;
    const detail = this.isLowPower ? 18 : 48;
    const geom = new THREE.IcosahedronGeometry(1.42, detail);

    this.uniforms.hero = {
      uTime: { value: 0 },
      uVelocity: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uMouseSpeed: { value: 0 },
      uOpacity: { value: this.state.heroOpacity },
      uCobalt: { value: new THREE.Color('#1A2FFB') },
      uSilver: { value: new THREE.Color('#E8EBFA') },
      uCore: { value: new THREE.Color('#14161D') },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms.hero,
      transparent: true,
      depthWrite: true,
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uVelocity;
        uniform vec2 uMouse;
        uniform float uMouseSpeed;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        varying float vNoise;
        ${SIMPLEX_GLSL}

        void main() {
          vec3 pos = position;
          float n = snoise(pos * 1.45 + vec3(uTime * 0.28));
          float velWarp = clamp(abs(uVelocity) * 0.014, 0.0, 0.32);
          float mousePull = smoothstep(1.8, 0.0, length(pos.xy - uMouse * 1.8)) * (0.14 + uMouseSpeed * 0.22);
          float disp = n * (0.18 + velWarp) + mousePull;

          pos += normal * disp;
          vNoise = n;

          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewPos = -mvPosition.xyz;
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uCobalt;
        uniform vec3 uSilver;
        uniform vec3 uCore;
        uniform float uOpacity;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        varying float vNoise;

        void main() {
          vec3 N = normalize(vNormal);
          vec3 V = normalize(vViewPos);
          float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.35);

          float sheen = clamp(dot(N, normalize(vec3(0.5, 0.85, 0.7))) * 0.5 + 0.5, 0.0, 1.0);
          vec3 baseCol = mix(uCore, uSilver, sheen * 0.75 + vNoise * 0.15);
          vec3 col = mix(baseCol, uCobalt, fresnel * 0.92);
          col += uCobalt * pow(fresnel, 4.0) * 0.55;

          gl_FragColor = vec4(col, uOpacity);
        }
      `,
    });

    const mesh = new THREE.Mesh(geom, mat);
    const group = new THREE.Group();
    group.add(mesh);
    group.position.set(this.state.heroX, this.state.heroY, 0);
    this.scene.add(group);
    this.groups.hero = group;
  }

  buildDualSpheres() {
    const THREE = this.THREE;
    const segs = this.isLowPower ? 24 : 44;
    const sGeom = new THREE.SphereGeometry(0.52, segs, segs);

    this.uniforms.spheres = {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uCobalt: { value: new THREE.Color('#1A2FFB') },
      uLight: { value: new THREE.Color('#F0F1FA') },
    };

    const sMat = new THREE.ShaderMaterial({
      uniforms: this.uniforms.spheres,
      transparent: true,
      vertexShader: /* glsl */ `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewPos = -mv.xyz;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uCobalt;
        uniform vec3 uLight;
        uniform float uOpacity;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vec3 N = normalize(vNormal);
          vec3 V = normalize(vViewPos);
          float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.2);
          float spec = pow(max(dot(N, normalize(vec3(0.4, 0.7, 0.9))), 0.0), 16.0);
          vec3 col = mix(vec3(0.08, 0.09, 0.14), uLight, spec * 0.75);
          col = mix(col, uCobalt, fresnel * 0.95);
          gl_FragColor = vec4(col, uOpacity);
        }
      `,
    });

    const sphereA = new THREE.Mesh(sGeom, sMat);
    const sphereB = new THREE.Mesh(sGeom, sMat);

    // Luminous connecting cobalt curve
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.3, 0, 0),
      new THREE.Vector3(-0.4, 0.45, 0.35),
      new THREE.Vector3(0.4, -0.45, -0.35),
      new THREE.Vector3(1.3, 0, 0),
    ]);
    const tubeGeom = new THREE.TubeGeometry(curve, 48, 0.018, 8, false);
    const tubeMat = new THREE.MeshBasicMaterial({
      color: 0x1a2ffb,
      transparent: true,
      opacity: 0,
    });
    const connector = new THREE.Mesh(tubeGeom, tubeMat);

    const group = new THREE.Group();
    group.add(sphereA, sphereB, connector);
    this.scene.add(group);
    this.groups.spheres = { group, sphereA, sphereB, connector, tubeMat };
  }

  buildServiceLattice() {
    const THREE = this.THREE;
    const geom = new THREE.IcosahedronGeometry(1.75, this.isLowPower ? 2 : 4);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x1a2ffb,
      wireframe: true,
      transparent: true,
      opacity: 0,
    });
    const lattice = new THREE.Mesh(geom, wireMat);

    const group = new THREE.Group();
    group.add(lattice);
    group.position.set(1.35, 0, -0.4);
    this.scene.add(group);
    this.groups.lattice = { group, lattice, wireMat };
  }

  buildParticleRibbon() {
    const THREE = this.THREE;
    const count = this.isLowPower ? 650 : 1800;
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const t = (i / count) * Math.PI * 4.0;
      const spread = (Math.random() - 0.5) * 1.4;
      positions[i * 3 + 0] = (i / count - 0.5) * 9.5;
      positions[i * 3 + 1] = Math.sin(t) * 0.9 + spread;
      positions[i * 3 + 2] = Math.cos(t) * 0.8 + (Math.random() - 0.5) * 0.9;
      seeds[i] = Math.random() * 6.283;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

    this.uniforms.ribbon = {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uPulse: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uCobalt: { value: new THREE.Color('#1A2FFB') },
      uLight: { value: new THREE.Color('#9AA7FF') },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms.ribbon,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute float aSeed;
        uniform float uTime;
        uniform float uPulse;
        uniform float uPixelRatio;
        varying float vAlpha;

        void main() {
          vec3 p = position;
          p.y += sin(uTime * 0.65 + p.x * 0.7 + aSeed) * (0.32 + uPulse * 0.25);
          p.z += cos(uTime * 0.45 + aSeed) * 0.25;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = (22.0 + uPulse * 14.0) * uPixelRatio / max(-mv.z, 1.0);
          vAlpha = 0.5 + 0.5 * sin(aSeed + uTime);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        uniform vec3 uCobalt;
        uniform vec3 uLight;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float glow = pow(1.0 - d * 2.0, 2.0);
          vec3 col = mix(uCobalt, uLight, glow * 0.65);
          gl_FragColor = vec4(col, glow * vAlpha * uOpacity);
        }
      `,
    });

    const points = new THREE.Points(geom, mat);
    this.scene.add(points);
    this.groups.ribbon = points;
  }

  bindEvents() {
    window.addEventListener(
      'mousemove',
      (e) => {
        const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
        const ny = -((e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1);
        const dx = nx - this.mouse.tx;
        const dy = ny - this.mouse.ty;
        this.mouse.speed = Math.min(Math.hypot(dx, dy) * 10, 1.5);
        this.mouse.tx = nx;
        this.mouse.ty = ny;
      },
      { passive: true }
    );

    window.addEventListener(
      'resize',
      () => {
        if (!this.renderer || !this.camera) return;
        const w = window.innerWidth;
        const h = Math.max(window.innerHeight, 1);
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        this.renderer.setSize(w, h);
      },
      { passive: true }
    );

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.isPaused = true;
        if (this.rafId !== null) {
          cancelAnimationFrame(this.rafId);
          this.rafId = null;
        }
      } else {
        this.isPaused = false;
        if (this.clock) this.clock.getDelta();
        this.startLoop();
      }
    });
  }

  setVelocity(v) {
    this.targetVelocity = v || 0;
  }

  setSceneState(partial) {
    Object.assign(this.state, partial);
  }

  setServiceIndex(idx) {
    this.serviceFactor = 0.2 + (idx % 7) * 0.14;
  }

  pulseContact() {
    this.contactPulse = 1.0;
  }

  startLoop() {
    if (this.rafId !== null || this.isPaused) return;
    const renderFrame = () => {
      if (this.isPaused) return;
      this.rafId = requestAnimationFrame(renderFrame);
      this.tick();
    };
    this.rafId = requestAnimationFrame(renderFrame);
  }

  tick() {
    if (!this.renderer || !this.scene || !this.camera || !this.clock) return;
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;

    this.mouse.x += (this.mouse.tx - this.mouse.x) * 0.08;
    this.mouse.y += (this.mouse.ty - this.mouse.y) * 0.08;
    this.mouse.speed *= 0.92;
    this.velocity += (this.targetVelocity - this.velocity) * 0.12;
    this.contactPulse *= 0.94;

    // 1. Hero Sculpture
    if (this.groups.hero && this.uniforms.hero) {
      const h = this.groups.hero;
      h.visible = this.state.heroOpacity > 0.01;
      if (h.visible) {
        h.position.x += (this.state.heroX + this.mouse.x * 0.18 - h.position.x) * 0.08;
        h.position.y += (this.state.heroY + this.mouse.y * 0.14 - h.position.y) * 0.08;
        h.scale.setScalar(this.state.heroScale);
        h.rotation.y += dt * 0.22 + this.mouse.x * 0.004;
        h.rotation.x += dt * 0.12 + this.mouse.y * 0.004;
        this.uniforms.hero.uTime.value = t;
        this.uniforms.hero.uVelocity.value = this.velocity;
        this.uniforms.hero.uMouse.value.set(this.mouse.x, this.mouse.y);
        this.uniforms.hero.uMouseSpeed.value = this.mouse.speed;
        this.uniforms.hero.uOpacity.value = this.state.heroOpacity;
      }
    }

    // 2. Dual Orbiting Spheres (Akash & Praveen)
    if (this.groups.spheres && this.uniforms.spheres) {
      const { group, sphereA, sphereB, tubeMat } = this.groups.spheres;
      group.visible = this.state.spheresOpacity > 0.01;
      if (group.visible) {
        const angle = t * 0.55;
        sphereA.position.set(Math.cos(angle) * 1.25, Math.sin(angle * 0.8) * 0.38, Math.sin(angle) * 0.7);
        sphereB.position.set(-Math.cos(angle) * 1.25, -Math.sin(angle * 0.8) * 0.38, -Math.sin(angle) * 0.7);
        group.rotation.y = this.mouse.x * 0.25;
        group.rotation.x = this.mouse.y * 0.15;
        this.uniforms.spheres.uTime.value = t;
        this.uniforms.spheres.uOpacity.value = this.state.spheresOpacity;
        tubeMat.opacity = this.state.spheresOpacity * 0.65;
      }
    }

    // 3. Morphing Service Lattice
    if (this.groups.lattice) {
      const { group, lattice, wireMat } = this.groups.lattice;
      group.visible = this.state.latticeOpacity > 0.01;
      if (group.visible) {
        lattice.rotation.y += dt * (0.25 + this.serviceFactor * 0.45);
        lattice.rotation.x += dt * (0.14 + this.serviceFactor * 0.2);
        const s = 0.85 + Math.sin(t * 1.4) * 0.05 + this.serviceFactor * 0.12;
        lattice.scale.setScalar(s);
        wireMat.opacity = this.state.latticeOpacity * (0.22 + this.serviceFactor * 0.14);
      }
    }

    // 4. Deep-Space Particle Ribbon
    if (this.groups.ribbon && this.uniforms.ribbon) {
      this.groups.ribbon.visible = this.state.ribbonOpacity > 0.01;
      if (this.groups.ribbon.visible) {
        this.uniforms.ribbon.uTime.value = t;
        this.uniforms.ribbon.uOpacity.value = this.state.ribbonOpacity * 0.85;
        this.uniforms.ribbon.uPulse.value = this.contactPulse;
      }
    }

    this.renderer.render(this.scene, this.camera);
  }
}
