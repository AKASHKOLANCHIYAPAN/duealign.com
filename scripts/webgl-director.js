/**
 * DUEALIGN × LUSION V3 — 13-Chapter Procedural Three.js + GLSL WebGL Director
 * Zero external 3D models. DPR capped at 2. Pauses on document.hidden.
 */

const THREE_CDN = 'https://unpkg.com/three@0.170.0/build/three.module.js';

const SIMPLEX_GLSL = /* glsl */ `
  vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x, 289.0);}
  vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}

  float snoise(vec3 v){
    const vec2 C = vec2(1.0/6.0, 1.0/3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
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

export class WebGLDirector {
  constructor(canvas) {
    this.canvas = canvas;
    this.THREE = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.clock = null;
    this.rafId = null;
    this.isPaused = false;
    this.isLowPower =
      window.innerWidth < 768 ||
      (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.mouse = { x: 0, y: 0, tx: 0, ty: 0, speed: 0 };
    this.velocity = 0;
    this.targetVelocity = 0;

    // Interactive impulses
    this.estimatorImpulse = 0;
    this.estimatorTintShift = 0;
    this.activeServiceIdx = 0;
    this.pricingDollyZ = 0;
    this.targetPricingDollyZ = 0;
    this.careerGravity = { x: 0, y: 0, active: 0 };
    this.contactPulse = 0;
    this.contactTypingBoost = 0;

    this.state = {
      heroOpacity: 0.92,
      heroX: 0.72,
      heroY: 0.08,
      heroScale: 1.0,
      statsWaveOpacity: 0,
      statsWaveProgress: 0,
      spheresOpacity: 0,
      servicesOpacity: 0,
      processTubeOpacity: 0,
      processTubeProgress: 0,
      pricingOpacity: 0,
      workOpacity: 0,
      bokehOpacity: 0,
      teamAmbientOpacity: 0,
      careersOpacity: 0,
      contactOpacity: 0,
      footerGridOpacity: 0,
    };

    this.groups = {};
    this.uniforms = {};
    this.serviceMeshes = [];
    this.workPlanes = [];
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
        120
      );
      this.camera.position.set(0, 0, 6.4);
      this.clock = new THREE.Clock();

      this.buildHeroSculpture();
      this.buildStatsWave();
      this.buildDualSpheres();
      this.buildServiceMorphStage();
      this.buildProcessTube();
      this.buildWorkPlanes();
      this.buildBokehAndRibbon();
      this.buildFooterHorizonGrid();

      this.renderer.compile(this.scene, this.camera);
      this.bindEvents();
      this.startLoop();
      return true;
    } catch {
      return false;
    }
  }

  /* ── Ch 2 & 3: Hero Liquid-Chrome / Iridescent Icosahedron ── */
  buildHeroSculpture() {
    const THREE = this.THREE;
    const detail = this.isLowPower ? 18 : 48;
    const geom = new THREE.IcosahedronGeometry(1.45, detail);

    this.uniforms.hero = {
      uTime: { value: 0 },
      uVelocity: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uMouseSpeed: { value: 0 },
      uImpulse: { value: 0 },
      uTint: { value: 0 },
      uOpacity: { value: 0.92 },
      uCobalt: { value: new THREE.Color('#1A2FFB') },
      uCyan: { value: new THREE.Color('#5C7BFF') },
      uSilver: { value: new THREE.Color('#EEF0FA') },
      uCore: { value: new THREE.Color('#14161D') },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms.hero,
      transparent: true,
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uVelocity;
        uniform vec2 uMouse;
        uniform float uMouseSpeed;
        uniform float uImpulse;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        varying float vNoise;
        ${SIMPLEX_GLSL}

        void main() {
          vec3 pos = position;
          float n = snoise(pos * 1.45 + vec3(uTime * 0.28));
          float velWarp = clamp(abs(uVelocity) * 0.015, 0.0, 0.34);
          float ripple = sin(length(pos) * 8.0 - uTime * 7.0) * uImpulse * 0.18;
          float mousePull = smoothstep(1.8, 0.0, length(pos.xy - uMouse * 1.8)) * (0.14 + uMouseSpeed * 0.22);
          pos += normal * (n * (0.18 + velWarp) + mousePull + ripple);
          vNoise = n;

          vec4 mv = modelViewMatrix * vec4(pos, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewPos = -mv.xyz;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uCobalt;
        uniform vec3 uCyan;
        uniform vec3 uSilver;
        uniform vec3 uCore;
        uniform float uTint;
        uniform float uOpacity;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        varying float vNoise;

        void main() {
          vec3 N = normalize(vNormal);
          vec3 V = normalize(vViewPos);
          float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.3);
          float sheen = clamp(dot(N, normalize(vec3(0.5, 0.85, 0.7))) * 0.5 + 0.5, 0.0, 1.0);
          vec3 rim = mix(uCobalt, uCyan, uTint);
          vec3 baseCol = mix(uCore, uSilver, sheen * 0.78 + vNoise * 0.14);
          vec3 col = mix(baseCol, rim, fresnel * 0.92);
          col += rim * pow(fresnel, 4.0) * 0.5;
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

  /* ── Ch 4: Stats Bar Horizontal Cobalt Particle Wave Sweep ── */
  buildStatsWave() {
    const THREE = this.THREE;
    const cols = this.isLowPower ? 36 : 72;
    const rows = this.isLowPower ? 10 : 18;
    const count = cols * rows;
    const pos = new Float32Array(count * 3);

    for (let x = 0; x < cols; x++) {
      for (let y = 0; y < rows; y++) {
        const i = x * rows + y;
        pos[i * 3 + 0] = (x / cols - 0.5) * 11.5;
        pos[i * 3 + 1] = (y / rows - 0.5) * 2.2;
        pos[i * 3 + 2] = 0;
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));

    this.uniforms.statsWave = {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uSweep: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms.statsWave,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uSweep;
        uniform float uPixelRatio;
        varying float vGlow;
        void main() {
          vec3 p = position;
          float wave = sin(p.x * 1.15 - uTime * 2.4 + uSweep * 6.0);
          p.z += wave * 0.65;
          p.y += cos(p.x * 0.8 + uTime) * 0.14;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = 18.0 * uPixelRatio / max(-mv.z, 1.0);
          vGlow = 0.4 + 0.6 * (wave * 0.5 + 0.5);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        varying float vGlow;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float a = pow(1.0 - d * 2.0, 2.0) * vGlow * uOpacity;
          gl_FragColor = vec4(0.102, 0.184, 0.984, a);
        }
      `,
    });

    const pts = new THREE.Points(geom, mat);
    this.scene.add(pts);
    this.groups.statsWave = pts;
  }

  /* ── Ch 5: Who We Are — Two Orbiting Metallic Spheres + Glowing Cobalt Spline ── */
  buildDualSpheres() {
    const THREE = this.THREE;
    const segs = this.isLowPower ? 24 : 44;
    const sGeom = new THREE.SphereGeometry(0.54, segs, segs);

    this.uniforms.spheres = {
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
          float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.1);
          float spec = pow(max(dot(N, normalize(vec3(0.4, 0.7, 0.9))), 0.0), 18.0);
          vec3 col = mix(vec3(0.08, 0.09, 0.14), uLight, spec * 0.8);
          col = mix(col, uCobalt, fresnel * 0.95);
          gl_FragColor = vec4(col, uOpacity);
        }
      `,
    });

    const sphereA = new THREE.Mesh(sGeom, sMat);
    const sphereB = new THREE.Mesh(sGeom, sMat);

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.3, 0, 0),
      new THREE.Vector3(-0.4, 0.5, 0.35),
      new THREE.Vector3(0.4, -0.5, -0.35),
      new THREE.Vector3(1.3, 0, 0),
    ]);
    const tubeMat = new THREE.MeshBasicMaterial({ color: 0x1a2ffb, transparent: true, opacity: 0 });
    const connector = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.022, 8, false), tubeMat);

    const group = new THREE.Group();
    group.add(sphereA, sphereB, connector);
    this.scene.add(group);
    this.groups.spheres = { group, sphereA, sphereB, connector, tubeMat };
  }

  /* ── Ch 6: What We Do (01–07) — 7 Procedural Service Geometries ── */
  buildServiceMorphStage() {
    const THREE = this.THREE;
    const stage = new THREE.Group();
    stage.position.set(1.65, 0, -0.4);
    this.scene.add(stage);
    this.groups.serviceStage = stage;

    const makeWireMat = () =>
      new THREE.MeshBasicMaterial({ color: 0x3b4eff, wireframe: true, transparent: true, opacity: 0 });

    // 01 Web Dev: Architectural wireframe cube
    const g1 = new THREE.Group();
    g1.add(new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.75, 1.75, 4, 4, 4), makeWireMat()));

    // 02 AI & Automation: Glowing neural node cluster
    const g2 = new THREE.Group();
    const nodeGeom = new THREE.SphereGeometry(0.075, 12, 12);
    const nodeMat = new THREE.MeshBasicMaterial({ color: 0x7d8bff, transparent: true, opacity: 0 });
    const pts = [];
    for (let i = 0; i < 16; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 16);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const v = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * 1.15,
        Math.sin(phi) * Math.sin(theta) * 1.15,
        Math.cos(phi) * 1.15
      );
      pts.push(v);
      const m = new THREE.Mesh(nodeGeom, nodeMat);
      m.position.copy(v);
      g2.add(m);
    }
    const lineVerts = [];
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        if (pts[i].distanceTo(pts[j]) < 1.35) {
          lineVerts.push(pts[i].x, pts[i].y, pts[i].z, pts[j].x, pts[j].y, pts[j].z);
        }
      }
    }
    const lineGeom = new THREE.BufferGeometry();
    lineGeom.setAttribute('position', new THREE.Float32BufferAttribute(lineVerts, 3));
    const lineMat = new THREE.LineBasicMaterial({ color: 0x1a2ffb, transparent: true, opacity: 0 });
    g2.add(new THREE.LineSegments(lineGeom, lineMat));

    // 03 UI/UX Design: Refractive glass lens
    const g3 = new THREE.Group();
    g3.add(new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.28, 20, 48), makeWireMat()));
    g3.add(new THREE.Mesh(new THREE.SphereGeometry(0.65, 24, 24), makeWireMat()));

    // 04 Content Creation: Kinetic wave ribbons
    const g4 = new THREE.Group();
    for (let k = -1; k <= 1; k++) {
      const rCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.3, k * 0.35, -0.3),
        new THREE.Vector3(-0.4, k * 0.35 + 0.45, 0.3),
        new THREE.Vector3(0.4, k * 0.35 - 0.45, -0.3),
        new THREE.Vector3(1.3, k * 0.35, 0.3),
      ]);
      g4.add(new THREE.Mesh(new THREE.TubeGeometry(rCurve, 40, 0.045, 8, false), makeWireMat()));
    }

    // 05 Graphic Design: Faceted crystal prism
    const g5 = new THREE.Group();
    g5.add(new THREE.Mesh(new THREE.OctahedronGeometry(1.3, 0), makeWireMat()));
    g5.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 1), makeWireMat()));

    // 06 Remote Team: Orbiting satellite rings
    const g6 = new THREE.Group();
    for (let r = 0; r < 3; r++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9 + r * 0.24, 0.025, 12, 56), makeWireMat());
      ring.rotation.set(r * 0.7, r * 0.9, 0);
      g6.add(ring);
    }

    // 07 Mobile App Dev: Sleek extruded 3D monolith
    const g7 = new THREE.Group();
    g7.add(new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.05, 0.18, 3, 6, 1), makeWireMat()));

    this.serviceMeshes = [g1, g2, g3, g4, g5, g6, g7];
    this.serviceMeshes.forEach((g) => {
      g.userData.scale = 0.001;
      stage.add(g);
    });
  }

  /* ── Ch 7: How We Work — 3D Z-Space TubeGeometry + Cobalt Energy Pulse ── */
  buildProcessTube() {
    const THREE = this.THREE;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-3.8, 0.9, -1.2),
      new THREE.Vector3(-1.3, -0.5, 0.4),
      new THREE.Vector3(1.3, 0.65, -0.3),
      new THREE.Vector3(3.8, -0.4, 0.5),
    ]);
    const geom = new THREE.TubeGeometry(curve, 96, 0.05, 12, false);

    this.uniforms.processTube = {
      uProgress: { value: 0 },
      uOpacity: { value: 0 },
      uCobalt: { value: new THREE.Color('#1A2FFB') },
      uPulse: { value: new THREE.Color('#8FA0FF') },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms.processTube,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uProgress;
        uniform float uOpacity;
        uniform vec3 uCobalt;
        uniform vec3 uPulse;
        varying vec2 vUv;
        void main() {
          float head = smoothstep(uProgress + 0.02, uProgress - 0.12, vUv.x);
          float pulse = exp(-abs(vUv.x - uProgress) * 18.0);
          vec3 col = mix(uCobalt, uPulse, pulse);
          float alpha = (0.14 + head * 0.65 + pulse * 0.85) * uOpacity;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    const mesh = new THREE.Mesh(geom, mat);
    this.scene.add(mesh);
    this.groups.processTube = mesh;
  }

  /* ── Ch 9: Real Work — DOM-Synced Three.js PlaneGeometry Meshes ── */
  buildWorkPlanes() {
    const THREE = this.THREE;
    const wraps = Array.from(document.querySelectorAll('.work-img-wrap[data-webgl-img]'));
    if (!wraps.length || this.isLowPower) return;

    const loader = new THREE.TextureLoader();
    wraps.forEach((wrap) => {
      const src = wrap.getAttribute('data-webgl-img');
      if (!src) return;

      loader.load(
        src,
        (tex) => {
          tex.minFilter = THREE.LinearFilter;
          tex.magFilter = THREE.LinearFilter;

          const uniforms = {
            uTex: { value: tex },
            uTime: { value: 0 },
            uVelocity: { value: 0 },
            uHover: { value: 0 },
            uMouse: { value: new THREE.Vector2(0.5, 0.5) },
            uOpacity: { value: 0 },
          };

          const mat = new THREE.ShaderMaterial({
            uniforms,
            transparent: true,
            vertexShader: /* glsl */ `
              uniform float uVelocity;
              uniform float uHover;
              uniform float uTime;
              uniform vec2 uMouse;
              varying vec2 vUv;

              void main() {
                vUv = uv;
                vec3 p = position;
                float bend = sin(uv.x * 3.14159) * clamp(uVelocity * 0.012, -0.18, 0.18);
                float dist = distance(uv, uMouse);
                float ripple = sin(dist * 18.0 - uTime * 7.0) * exp(-dist * 3.5) * uHover * 0.08;
                p.z += bend + ripple;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
              }
            `,
            fragmentShader: /* glsl */ `
              uniform sampler2D uTex;
              uniform float uHover;
              uniform float uOpacity;
              uniform vec2 uMouse;
              varying vec2 vUv;

              void main() {
                vec2 dir = normalize(vUv - uMouse + 0.0001);
                float shift = uHover * 0.012 * smoothstep(0.65, 0.0, distance(vUv, uMouse));
                float r = texture2D(uTex, vUv + dir * shift).r;
                float g = texture2D(uTex, vUv).g;
                float b = texture2D(uTex, vUv - dir * shift).b;
                gl_FragColor = vec4(r, g, b, uOpacity);
              }
            `,
          });

          const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 20, 14), mat);
          this.scene.add(mesh);
          wrap.classList.add('is-webgl-synced');

          const entry = { wrap, mesh, uniforms, targetHover: 0 };
          wrap.addEventListener('mouseenter', () => {
            entry.targetHover = 1;
          });
          wrap.addEventListener('mouseleave', () => {
            entry.targetHover = 0;
          });
          wrap.addEventListener(
            'mousemove',
            (e) => {
              const r = wrap.getBoundingClientRect();
              uniforms.uMouse.value.set(
                (e.clientX - r.left) / Math.max(r.width, 1),
                1.0 - (e.clientY - r.top) / Math.max(r.height, 1)
              );
            },
            { passive: true }
          );

          this.workPlanes.push(entry);
        },
        undefined,
        () => {
          // On file:// CORS restriction, keep standard <img> crisp without errors
        }
      );
    });
  }

  /* ── Ch 10, 11, 12, 13: Ambient Bokeh, Careers Gravity & Contact Cobalt Ribbon ── */
  buildBokehAndRibbon() {
    const THREE = this.THREE;

    // Soft Ambient Bokeh Particles (Testimonials + Team Calm State)
    const bCount = this.isLowPower ? 55 : 140;
    const bPos = new Float32Array(bCount * 3);
    const bSeeds = new Float32Array(bCount);
    for (let i = 0; i < bCount; i++) {
      bPos[i * 3 + 0] = (Math.random() - 0.5) * 11;
      bPos[i * 3 + 1] = (Math.random() - 0.5) * 6;
      bPos[i * 3 + 2] = (Math.random() - 0.5) * 2.5 - 1.0;
      bSeeds[i] = Math.random() * 6.28;
    }
    const bGeom = new THREE.BufferGeometry();
    bGeom.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
    bGeom.setAttribute('aSeed', new THREE.BufferAttribute(bSeeds, 1));

    this.uniforms.bokeh = {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    };

    const bMat = new THREE.ShaderMaterial({
      uniforms: this.uniforms.bokeh,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        attribute float aSeed;
        uniform float uTime;
        uniform float uPixelRatio;
        void main() {
          vec3 p = position;
          p.y += sin(uTime * 0.25 + aSeed) * 0.25;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = 44.0 * uPixelRatio / max(-mv.z, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float soft = pow(1.0 - d * 2.0, 2.2);
          gl_FragColor = vec4(0.102, 0.184, 0.984, soft * 0.22 * uOpacity);
        }
      `,
    });
    const bokehPts = new THREE.Points(bGeom, bMat);
    this.scene.add(bokehPts);
    this.groups.bokeh = bokehPts;

    // Careers Gravity + Contact Volumetric Cobalt Particle Ribbons
    const count = this.isLowPower ? 600 : 1700;
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const t = (i / count) * Math.PI * 4.5;
      positions[i * 3 + 0] = (i / count - 0.5) * 10.5;
      positions[i * 3 + 1] = Math.sin(t) * 1.1 + (Math.random() - 0.5) * 1.5;
      positions[i * 3 + 2] = Math.cos(t) * 0.9 + (Math.random() - 0.5) * 1.1;
      seeds[i] = Math.random() * 6.283;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

    this.uniforms.ribbon = {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uPulse: { value: 0 },
      uTyping: { value: 0 },
      uGravity: { value: new THREE.Vector3(0, 0, 0) },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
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
        uniform float uTyping;
        uniform vec3 uGravity;
        uniform float uPixelRatio;
        varying float vAlpha;

        void main() {
          vec3 p = position;
          float speed = 0.55 + uTyping * 1.1;
          p.y += sin(uTime * speed + p.x * 0.65 + aSeed) * (0.34 + uPulse * 0.35);
          p.z += cos(uTime * 0.4 + aSeed) * 0.25;

          // Localized magnetic gravitational pull toward hovered career role
          vec2 toTarget = uGravity.xy * vec2(4.2, 2.4) - p.xy;
          float dist = length(toTarget);
          float pull = uGravity.z * smoothstep(3.2, 0.0, dist) * 0.55;
          p.xy += toTarget * pull;

          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = (20.0 + uPulse * 18.0) * uPixelRatio / max(-mv.z, 1.0);
          vAlpha = 0.45 + 0.55 * sin(aSeed + uTime);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float glow = pow(1.0 - d * 2.0, 2.0);
          vec3 col = mix(vec3(0.102, 0.184, 0.984), vec3(0.6, 0.67, 1.0), glow * 0.65);
          gl_FragColor = vec4(col, glow * vAlpha * uOpacity);
        }
      `,
    });

    const pts = new THREE.Points(geom, mat);
    this.scene.add(pts);
    this.groups.ribbon = pts;
  }

  /* ── Ch 13 Footer: Minimal 3D Perspective Horizon Grid ── */
  buildFooterHorizonGrid() {
    const THREE = this.THREE;
    const grid = new THREE.GridHelper(18, 28, 0x1a2ffb, 0x262b40);
    grid.position.set(0, -1.9, -1.5);
    grid.material.transparent = true;
    grid.material.opacity = 0;
    this.scene.add(grid);
    this.groups.footerGrid = grid;
  }

  bindEvents() {
    window.addEventListener(
      'mousemove',
      (e) => {
        const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
        const ny = -((e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1);
        this.mouse.speed = Math.min(Math.hypot(nx - this.mouse.tx, ny - this.mouse.ty) * 10, 1.5);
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

  triggerEstimatorImpulse(stepIdx = 0) {
    this.estimatorImpulse = 1.0;
    this.estimatorTintShift = Math.min((stepIdx + 1) * 0.33, 1.0);
    if (this.groups.hero) {
      this.groups.hero.rotation.y += 0.45;
    }
  }

  setServiceIndex(idx) {
    this.activeServiceIdx = Math.max(0, Math.min(idx, 6));
  }

  dollyPricing(isMonthly) {
    this.targetPricingDollyZ = isMonthly ? -0.55 : 0.0;
  }

  setCareerAttraction(nx, ny, active) {
    this.careerGravity.x = nx;
    this.careerGravity.y = ny;
    this.careerGravity.active = active ? 1 : 0;
  }

  pulseContact(isSubmit = false) {
    this.contactPulse = isSubmit ? 1.4 : 0.75;
    this.contactTypingBoost = 1.0;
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

  syncWorkPlaneTransforms() {
    if (!this.workPlanes.length || !this.camera) return;
    const w = window.innerWidth;
    const h = Math.max(window.innerHeight, 1);
    const vFov = (this.camera.fov * Math.PI) / 180;
    const planeHeight = 2 * Math.tan(vFov / 2) * this.camera.position.z;
    const planeWidth = planeHeight * this.camera.aspect;

    this.workPlanes.forEach((entry) => {
      const rect = entry.wrap.getBoundingClientRect();
      const visible = rect.bottom > 0 && rect.top < h && this.state.workOpacity > 0.02;
      entry.mesh.visible = visible;
      if (!visible) return;

      const worldW = (rect.width / w) * planeWidth;
      const worldH = (rect.height / h) * planeHeight;
      const worldX = ((rect.left + rect.width / 2) / w - 0.5) * planeWidth;
      const worldY = -((rect.top + rect.height / 2) / h - 0.5) * planeHeight;

      entry.mesh.scale.set(worldW, worldH, 1);
      entry.mesh.position.set(worldX, worldY, 0);
      entry.uniforms.uTime.value = this.clock.elapsedTime;
      entry.uniforms.uVelocity.value = this.velocity;
      entry.uniforms.uHover.value += (entry.targetHover - entry.uniforms.uHover.value) * 0.12;
      entry.uniforms.uOpacity.value = this.state.workOpacity;
    });
  }

  tick() {
    if (!this.renderer || !this.scene || !this.camera || !this.clock) return;
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;

    this.mouse.x += (this.mouse.tx - this.mouse.x) * 0.08;
    this.mouse.y += (this.mouse.ty - this.mouse.y) * 0.08;
    this.mouse.speed *= 0.92;
    this.velocity += (this.targetVelocity - this.velocity) * 0.12;
    this.estimatorImpulse *= 0.91;
    this.contactPulse *= 0.93;
    this.contactTypingBoost *= 0.94;

    const w = window.innerWidth;
    const mobileDamp = w <= 768 ? 0.35 : w <= 960 ? 0.52 : 1.0;
    const baseZ = w <= 768 ? 7.8 : 6.4;

    this.pricingDollyZ += (this.targetPricingDollyZ - this.pricingDollyZ) * 0.07;
    this.camera.position.z = baseZ + this.pricingDollyZ;
    this.camera.position.x = this.pricingDollyZ * -0.45;

    // Hero Sculpture
    if (this.groups.hero && this.uniforms.hero) {
      const h = this.groups.hero;
      h.visible = this.state.heroOpacity > 0.01;
      if (h.visible) {
        const targetX = w <= 768 ? 0.28 : this.state.heroX;
        const targetY = w <= 768 ? this.state.heroY + 0.42 : this.state.heroY;
        const targetScale = w <= 768 ? this.state.heroScale * 0.72 : this.state.heroScale;
        h.position.x += (targetX + this.mouse.x * 0.18 - h.position.x) * 0.08;
        h.position.y += (targetY + this.mouse.y * 0.14 - h.position.y) * 0.08;
        h.scale.setScalar(targetScale);
        h.rotation.y += dt * 0.22 + this.mouse.x * 0.004;
        h.rotation.x += dt * 0.12 + this.mouse.y * 0.004;
        this.uniforms.hero.uTime.value = t;
        this.uniforms.hero.uVelocity.value = this.velocity;
        this.uniforms.hero.uMouse.value.set(this.mouse.x, this.mouse.y);
        this.uniforms.hero.uMouseSpeed.value = this.mouse.speed;
        this.uniforms.hero.uImpulse.value = this.estimatorImpulse;
        this.uniforms.hero.uTint.value += (this.estimatorTintShift - this.uniforms.hero.uTint.value) * 0.08;
        this.uniforms.hero.uOpacity.value = this.state.heroOpacity * mobileDamp;
      }
    }

    // Stats Horizontal Particle Wave
    if (this.groups.statsWave && this.uniforms.statsWave) {
      this.groups.statsWave.visible = this.state.statsWaveOpacity > 0.01;
      if (this.groups.statsWave.visible) {
        this.uniforms.statsWave.uTime.value = t;
        this.uniforms.statsWave.uOpacity.value = this.state.statsWaveOpacity * mobileDamp;
        this.uniforms.statsWave.uSweep.value = this.state.statsWaveProgress;
      }
    }

    // Dual Orbiting Spheres
    if (this.groups.spheres && this.uniforms.spheres) {
      const { group, sphereA, sphereB, tubeMat } = this.groups.spheres;
      group.visible = this.state.spheresOpacity > 0.01;
      if (group.visible) {
        const angle = t * 0.55;
        sphereA.position.set(Math.cos(angle) * 1.28, Math.sin(angle * 0.8) * 0.4, Math.sin(angle) * 0.72);
        sphereB.position.set(-Math.cos(angle) * 1.28, -Math.sin(angle * 0.8) * 0.4, -Math.sin(angle) * 0.72);
        group.rotation.y = this.mouse.x * 0.24;
        group.rotation.x = this.mouse.y * 0.14;
        this.uniforms.spheres.uOpacity.value = this.state.spheresOpacity * mobileDamp;
        tubeMat.opacity = this.state.spheresOpacity * 0.65 * mobileDamp;
      }
    }

    // Services 7 Procedural Morph Forms
    if (this.groups.serviceStage) {
      const stage = this.groups.serviceStage;
      stage.visible = this.state.servicesOpacity > 0.01;
      if (stage.visible) {
        stage.rotation.y += dt * 0.32;
        stage.rotation.x = Math.sin(t * 0.4) * 0.18 + this.mouse.y * 0.15;
        this.serviceMeshes.forEach((g, idx) => {
          const targetS = idx === this.activeServiceIdx ? 1.0 : 0.001;
          g.userData.scale += (targetS - g.userData.scale) * 0.12;
          g.visible = g.userData.scale > 0.02;
          g.scale.setScalar(g.userData.scale);
          const op = this.state.servicesOpacity * g.userData.scale * 0.55 * mobileDamp;
          g.traverse((child) => {
            if (child.material) child.material.opacity = op;
          });
        });
      }
    }

    // Process 3D TubeGeometry Pulse
    if (this.groups.processTube && this.uniforms.processTube) {
      this.groups.processTube.visible = this.state.processTubeOpacity > 0.01;
      if (this.groups.processTube.visible) {
        this.uniforms.processTube.uOpacity.value = this.state.processTubeOpacity * mobileDamp;
        this.uniforms.processTube.uProgress.value = this.state.processTubeProgress;
      }
    }

    // Work PlaneGeometry Sync
    this.syncWorkPlaneTransforms();

    // Bokeh (Reviews + Calm Team State)
    if (this.groups.bokeh && this.uniforms.bokeh) {
      const op = Math.max(this.state.bokehOpacity, this.state.teamAmbientOpacity * 0.45);
      this.groups.bokeh.visible = op > 0.01;
      if (this.groups.bokeh.visible) {
        this.uniforms.bokeh.uTime.value = this.state.teamAmbientOpacity > 0.2 ? t * 0.25 : t;
        this.uniforms.bokeh.uOpacity.value = op;
      }
    }

    // Careers Magnetic Gravity + Contact Particle Ribbon
    if (this.groups.ribbon && this.uniforms.ribbon) {
      const op = Math.max(this.state.careersOpacity, this.state.contactOpacity);
      this.groups.ribbon.visible = op > 0.01;
      if (this.groups.ribbon.visible) {
        this.uniforms.ribbon.uTime.value = t;
        this.uniforms.ribbon.uOpacity.value = op * 0.88;
        this.uniforms.ribbon.uPulse.value = this.contactPulse;
        this.uniforms.ribbon.uTyping.value = this.contactTypingBoost;
        this.uniforms.ribbon.uGravity.value.lerp(
          new this.THREE.Vector3(this.careerGravity.x, this.careerGravity.y, this.careerGravity.active),
          0.1
        );
      }
    }

    // Footer Perspective Horizon Grid
    if (this.groups.footerGrid) {
      this.groups.footerGrid.visible = this.state.footerGridOpacity > 0.01;
      if (this.groups.footerGrid.visible) {
        this.groups.footerGrid.material.opacity = this.state.footerGridOpacity * 0.28;
      }
    }

    this.renderer.render(this.scene, this.camera);
  }
}
