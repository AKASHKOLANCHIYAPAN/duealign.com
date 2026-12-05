/**
 * DUEALIGN × HOLOGRAPHIC 3D PHASE (`scripts/holographic-3d.js`)
 * Renders the bottom-half Holographic 3D Experience on `#holo-canvas`:
 *  1. Our Work: DOM-synced PlaneGeometry first-page previews with GLSL scanlines,
 *     Fresnel iridescent edge (#1A2FFB -> #00F0FF -> #8B5CF6), scroll bend, RGB liquid ripple.
 *  2. What Clients Say: Out-of-focus 3D cyan/cobalt bokeh particles.
 *  3. Work With Us: Localized 3D wireframe hologram + gravitational particle pull.
 *  4. Contact & Footer: Deep-space 3D perspective horizon grid + volumetric particle ribbons,
 *     input typing ripples & radial submit confirmation wave.
 */

const THREE_CDN = 'https://unpkg.com/three@0.170.0/build/three.module.js';

export class HolographicPhase3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.THREE = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.clock = null;
    this.rafId = null;
    this.isPaused = false;
    this.active = false;

    this.isLowPower =
      window.innerWidth < 768 ||
      (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.velocity = 0;
    this.targetVelocity = 0;
    this.gravity = { x: 0, y: 0, active: 0 };
    this.inputRipple = 0;
    this.submitWave = 0;

    this.state = {
      workOpacity: 0,
      bokehOpacity: 0,
      careersOpacity: 0,
      consoleOpacity: 0,
    };

    this.workPlanes = [];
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
        120
      );
      this.camera.position.set(0, 0, 6.4);
      this.clock = new THREE.Clock();

      this.buildWorkHoloSlabs();
      this.buildHoloBokeh();
      this.buildCareerHologram();
      this.buildCommandHorizonAndRibbons();

      this.renderer.compile(this.scene, this.camera);
      this.bindEvents();
      return true;
    } catch {
      return false;
    }
  }

  /* ── 1. Our Work: Floating 3D Holographic Glass Slabs (PlaneGeometry) ── */
  buildWorkHoloSlabs() {
    const THREE = this.THREE;
    const stages = Array.from(document.querySelectorAll('.holo-preview-stage[data-webgl-img]'));
    if (!stages.length || this.isLowPower) return;

    const loader = new THREE.TextureLoader();
    stages.forEach((stage) => {
      const src = stage.getAttribute('data-webgl-img');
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
            uCobalt: { value: new THREE.Color('#1A2FFB') },
            uCyan: { value: new THREE.Color('#00F0FF') },
            uViolet: { value: new THREE.Color('#8B5CF6') },
          };

          const mat = new THREE.ShaderMaterial({
            uniforms,
            transparent: true,
            vertexShader: /* glsl */ `
              uniform float uTime;
              uniform float uVelocity;
              uniform float uHover;
              uniform vec2 uMouse;
              varying vec2 vUv;

              void main() {
                vUv = uv;
                vec3 p = position;
                float scrollCurve = sin(uv.x * 3.14159) * clamp(uVelocity * 0.012, -0.2, 0.2);
                float dist = distance(uv, uMouse);
                float ripple = sin(dist * 20.0 - uTime * 7.5) * exp(-dist * 3.4) * uHover * 0.09;
                p.z += scrollCurve + ripple;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
              }
            `,
            fragmentShader: /* glsl */ `
              uniform sampler2D uTex;
              uniform float uTime;
              uniform float uHover;
              uniform float uOpacity;
              uniform vec2 uMouse;
              uniform vec3 uCobalt;
              uniform vec3 uCyan;
              uniform vec3 uViolet;
              varying vec2 vUv;

              void main() {
                vec2 dir = normalize(vUv - uMouse + 0.0001);
                float prox = smoothstep(0.65, 0.0, distance(vUv, uMouse));
                float shift = (0.0025 + uHover * 0.014) * prox;

                float r = texture2D(uTex, vUv + dir * shift).r;
                float g = texture2D(uTex, vUv).g;
                float b = texture2D(uTex, vUv - dir * shift).b;
                vec3 texCol = vec3(r, g, b);

                // Subtle holographic scanlines
                float scan = 0.96 + 0.04 * sin(vUv.y * 260.0 + uTime * 3.5);
                texCol *= scan;

                // Fresnel iridescent edge glow (#1A2FFB -> #00F0FF -> #8B5CF6)
                float edgeX = min(vUv.x, 1.0 - vUv.x);
                float edgeY = min(vUv.y, 1.0 - vUv.y);
                float edge = 1.0 - smoothstep(0.0, 0.06, min(edgeX, edgeY));
                vec3 iri = mix(uCobalt, uCyan, 0.5 + 0.5 * sin(uTime * 1.4 + vUv.x * 4.0));
                iri = mix(iri, uViolet, 0.5 + 0.5 * cos(uTime * 1.1 + vUv.y * 3.5));

                vec3 col = mix(texCol, iri, edge * (0.45 + uHover * 0.35));
                gl_FragColor = vec4(col, uOpacity);
              }
            `,
          });

          const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 22, 16), mat);
          this.scene.add(mesh);
          stage.classList.add('is-webgl-synced');

          const entry = { stage, mesh, uniforms, targetHover: 0 };
          stage.addEventListener('mouseenter', () => {
            entry.targetHover = 1;
          });
          stage.addEventListener('mouseleave', () => {
            entry.targetHover = 0;
          });
          stage.addEventListener(
            'mousemove',
            (e) => {
              const r = stage.getBoundingClientRect();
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
          // Graceful fallback on file:// CORS: keep crisp <img> + CSS scanlines
        }
      );
    });
  }

  /* ── 2. What Clients Say: Out-of-Focus 3D Cyan/Cobalt Bokeh Particles ── */
  buildHoloBokeh() {
    const THREE = this.THREE;
    const count = this.isLowPower ? 60 : 150;
    const pos = new Float32Array(count * 3);
    const seeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      pos[i * 3 + 0] = (Math.random() - 0.5) * 11.5;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 6.2;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 2.5 - 0.8;
      seeds[i] = Math.random() * 6.283;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geom.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

    this.uniforms.bokeh = {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms.bokeh,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute float aSeed;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vMix;
        void main() {
          vec3 p = position;
          p.y += sin(uTime * 0.35 + aSeed) * 0.32;
          p.x += cos(uTime * 0.25 + aSeed) * 0.18;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = (56.0 + 24.0 * sin(aSeed)) * uPixelRatio / max(-mv.z, 1.0);
          vMix = fract(aSeed);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        varying float vMix;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float soft = pow(1.0 - d * 2.0, 2.4);
          vec3 col = mix(vec3(0.0, 0.941, 1.0), vec3(0.102, 0.184, 0.984), vMix);
          gl_FragColor = vec4(col, soft * 0.26 * uOpacity);
        }
      `,
    });

    const pts = new THREE.Points(geom, mat);
    this.scene.add(pts);
    this.groups.bokeh = pts;
  }

  /* ── 3. Work With Us (Careers): 3D Wireframe Hologram + Gravitational Field ── */
  buildCareerHologram() {
    const THREE = this.THREE;
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      wireframe: true,
      transparent: true,
      opacity: 0,
    });
    const hologram = new THREE.Mesh(new THREE.OctahedronGeometry(0.82, 1), wireMat);
    this.scene.add(hologram);
    this.groups.careerHolo = { mesh: hologram, mat: wireMat };
  }

  /* ── 4. Contact & Footer: 3D Holographic Perspective Horizon Grid + Volumetric Ribbons ── */
  buildCommandHorizonAndRibbons() {
    const THREE = this.THREE;

    // 3D Holographic Perspective Horizon Grid
    const gridGeom = new THREE.PlaneGeometry(24, 24, 1, 1);
    gridGeom.rotateX(-Math.PI / 2);

    this.uniforms.horizon = {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uRipple: { value: 0 },
      uSubmitWave: { value: 0 },
      uCobalt: { value: new THREE.Color('#1A2FFB') },
      uCyan: { value: new THREE.Color('#00F0FF') },
    };

    const gridMat = new THREE.ShaderMaterial({
      uniforms: this.uniforms.horizon,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uRipple;
        uniform float uSubmitWave;
        varying vec2 vUv;
        varying float vDist;
        void main() {
          vUv = uv;
          vec3 p = position;
          float d = length(p.xz);
          vDist = d;
          p.y += sin(d * 1.8 - uTime * 3.0) * (0.04 + uRipple * 0.14);
          p.y += sin(d * 2.5 - uTime * 5.0) * uSubmitWave * 0.28;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uOpacity;
        uniform float uRipple;
        uniform float uSubmitWave;
        uniform vec3 uCobalt;
        uniform vec3 uCyan;
        varying vec2 vUv;
        varying float vDist;

        void main() {
          vec2 coord = vUv * 26.0;
          coord.y += uTime * 0.35;
          vec2 grid = abs(fract(coord - 0.5) - 0.5) / fwidth(coord);
          float line = 1.0 - min(min(grid.x, grid.y), 1.0);
          float fade = smoothstep(11.5, 1.2, vDist);
          float pulseWave = exp(-abs(vDist - (1.0 - uSubmitWave) * 10.0) * 1.4) * uSubmitWave;
          vec3 col = mix(uCobalt, uCyan, 0.35 + uRipple * 0.5 + pulseWave);
          float alpha = (line * 0.42 + pulseWave * 0.5) * fade * uOpacity;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    const horizonMesh = new THREE.Mesh(gridGeom, gridMat);
    horizonMesh.position.set(0, -1.7, -2.5);
    this.scene.add(horizonMesh);
    this.groups.horizon = horizonMesh;

    // Volumetric Cobalt/Cyan Particle Ribbons
    const count = this.isLowPower ? 600 : 1700;
    const pos = new Float32Array(count * 3);
    const seeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const t = (i / count) * Math.PI * 4.5;
      pos[i * 3 + 0] = (i / count - 0.5) * 10.8;
      pos[i * 3 + 1] = Math.sin(t) * 1.15 + (Math.random() - 0.5) * 1.5;
      pos[i * 3 + 2] = Math.cos(t) * 0.9 + (Math.random() - 0.5) * 1.1;
      seeds[i] = Math.random() * 6.283;
    }

    const pGeom = new THREE.BufferGeometry();
    pGeom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    pGeom.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

    this.uniforms.ribbon = {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uRipple: { value: 0 },
      uSubmitWave: { value: 0 },
      uGravity: { value: new THREE.Vector3(0, 0, 0) },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    };

    const pMat = new THREE.ShaderMaterial({
      uniforms: this.uniforms.ribbon,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute float aSeed;
        uniform float uTime;
        uniform float uRipple;
        uniform float uSubmitWave;
        uniform vec3 uGravity;
        uniform float uPixelRatio;
        varying float vMix;
        varying float vAlpha;

        void main() {
          vec3 p = position;
          float spd = 0.55 + uRipple * 0.9;
          p.y += sin(uTime * spd + p.x * 0.65 + aSeed) * (0.34 + uSubmitWave * 0.35);
          p.z += cos(uTime * 0.4 + aSeed) * 0.25;

          vec2 toTarget = uGravity.xy * vec2(4.2, 2.4) - p.xy;
          float pull = uGravity.z * smoothstep(3.4, 0.0, length(toTarget)) * 0.6;
          p.xy += toTarget * pull;

          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = (20.0 + uSubmitWave * 16.0) * uPixelRatio / max(-mv.z, 1.0);
          vMix = fract(aSeed);
          vAlpha = 0.45 + 0.55 * sin(aSeed + uTime);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        varying float vMix;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float glow = pow(1.0 - d * 2.0, 2.0);
          vec3 col = mix(vec3(0.102, 0.184, 0.984), vec3(0.0, 0.941, 1.0), vMix * 0.75);
          gl_FragColor = vec4(col, glow * vAlpha * uOpacity);
        }
      `,
    });

    const pts = new THREE.Points(pGeom, pMat);
    this.scene.add(pts);
    this.groups.ribbon = pts;
  }

  bindEvents() {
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
        if (this.active) this.startLoop();
      }
    });
  }

  setActive(isActive) {
    this.active = isActive;
    if (this.canvas) this.canvas.classList.toggle('is-active', isActive);
    if (isActive) {
      this.startLoop();
    } else if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  setVelocity(v) {
    this.targetVelocity = v || 0;
  }

  setState(partial) {
    Object.assign(this.state, partial);
    const anyVisible =
      this.state.workOpacity > 0.01 ||
      this.state.bokehOpacity > 0.01 ||
      this.state.careersOpacity > 0.01 ||
      this.state.consoleOpacity > 0.01;
    this.setActive(anyVisible);
  }

  setCareerAttraction(nx, ny, active) {
    this.gravity.x = nx;
    this.gravity.y = ny;
    this.gravity.active = active ? 1 : 0;
  }

  pulseInputRipple() {
    this.inputRipple = 1.0;
  }

  triggerSubmitWave() {
    this.submitWave = 1.0;
  }

  startLoop() {
    if (this.rafId !== null || this.isPaused || !this.active) return;
    const renderFrame = () => {
      if (this.isPaused || !this.active) {
        this.rafId = null;
        return;
      }
      this.rafId = requestAnimationFrame(renderFrame);
      this.tick();
    };
    this.rafId = requestAnimationFrame(renderFrame);
  }

  syncWorkSlabs() {
    if (!this.workPlanes.length || !this.camera) return;
    const w = window.innerWidth;
    const h = Math.max(window.innerHeight, 1);
    const vFov = (this.camera.fov * Math.PI) / 180;
    const planeHeight = 2 * Math.tan(vFov / 2) * this.camera.position.z;
    const planeWidth = planeHeight * this.camera.aspect;

    this.workPlanes.forEach((entry) => {
      const rect = entry.stage.getBoundingClientRect();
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

    this.velocity += (this.targetVelocity - this.velocity) * 0.12;
    this.inputRipple *= 0.92;
    this.submitWave *= 0.95;

    const w = window.innerWidth;
    const mobileDamp = w <= 768 ? 0.35 : w <= 960 ? 0.52 : 1.0;

    this.syncWorkSlabs();

    if (this.groups.bokeh && this.uniforms.bokeh) {
      this.groups.bokeh.visible = this.state.bokehOpacity > 0.01;
      if (this.groups.bokeh.visible) {
        this.uniforms.bokeh.uTime.value = t;
        this.uniforms.bokeh.uOpacity.value = this.state.bokehOpacity * mobileDamp;
      }
    }

    if (this.groups.careerHolo) {
      const { mesh, mat } = this.groups.careerHolo;
      const showHolo = this.state.careersOpacity > 0.02 && this.gravity.active > 0;
      mesh.visible = showHolo;
      if (showHolo) {
        mesh.position.x += (this.gravity.x * 2.4 - mesh.position.x) * 0.1;
        mesh.position.y += (this.gravity.y * 1.4 - mesh.position.y) * 0.1;
        mesh.rotation.y += dt * 0.9;
        mesh.rotation.x += dt * 0.5;
        mat.opacity = this.state.careersOpacity * 0.35 * mobileDamp;
      }
    }

    if (this.groups.horizon && this.uniforms.horizon) {
      this.groups.horizon.visible = this.state.consoleOpacity > 0.01;
      if (this.groups.horizon.visible) {
        this.uniforms.horizon.uTime.value = t;
        this.uniforms.horizon.uOpacity.value = this.state.consoleOpacity * mobileDamp;
        this.uniforms.horizon.uRipple.value = this.inputRipple;
        this.uniforms.horizon.uSubmitWave.value = this.submitWave;
      }
    }

    if (this.groups.ribbon && this.uniforms.ribbon) {
      const op = Math.max(this.state.careersOpacity, this.state.consoleOpacity);
      this.groups.ribbon.visible = op > 0.01;
      if (this.groups.ribbon.visible) {
        this.uniforms.ribbon.uTime.value = t;
        this.uniforms.ribbon.uOpacity.value = op * 0.85 * mobileDamp;
        this.uniforms.ribbon.uRipple.value = this.inputRipple;
        this.uniforms.ribbon.uSubmitWave.value = this.submitWave;
        this.uniforms.ribbon.uGravity.value.lerp(
          new this.THREE.Vector3(this.gravity.x, this.gravity.y, this.gravity.active),
          0.1
        );
      }
    }

    this.renderer.render(this.scene, this.camera);
  }
}
