import * as THREE from 'three';

/**
 * 100% free procedural atmosphere FX:
 * - Sky dome shader with drifting FBM cirrus clouds & glowing solar halo
 * - Lightweight additive golden-hour volumetric sunbeam shafts
 * - Floating golden dust motes / evening dusk fireflies
 * - Circling temple bird silhouettes high around the 66 m Vimana kalasam
 */
export function createCloudSkyDome(initialMood) {
  const geo = new THREE.SphereGeometry(920, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(initialMood.skyTop) },
      horizonColor: { value: new THREE.Color(initialMood.skyHorizon) },
      cloudTint: { value: new THREE.Color(initialMood.cloudTint) },
      sunDir: { value: new THREE.Vector3(0.5, 0.4, 0.5).normalize() },
      sunColor: { value: new THREE.Color('#fff0c8') },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      uniform vec3 cloudTint;
      uniform vec3 sunDir;
      uniform vec3 sunColor;
      uniform float uTime;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.05;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vWorldPos);
        float h = clamp(d.y * 1.12, 0.0, 1.0);
        vec3 col = mix(horizonColor, topColor, pow(h, 0.58));

        // Drifting cirrus clouds above horizon
        if (d.y > 0.04) {
          vec2 uv = d.xz / (d.y + 0.22);
          float c = fbm(uv * 1.35 + vec2(uTime * 0.012, uTime * 0.004));
          float mask = smoothstep(0.47, 0.8, c) * smoothstep(0.04, 0.22, d.y) * smoothstep(0.95, 0.3, d.y);
          col = mix(col, cloudTint, mask * 0.36);
        }

        // Solar halo + crisp sun disc glow
        float sunAmt = max(dot(d, normalize(sunDir)), 0.0);
        col += sunColor * pow(sunAmt, 120.0) * 0.9;
        col += sunColor * pow(sunAmt, 24.0) * 0.38;
        col += sunColor * pow(sunAmt, 5.0) * 0.14;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return { mesh: new THREE.Mesh(geo, mat), mat };
}

export function createAtmosphereFX({ scene, anchors, initialMood }) {
  const group = new THREE.Group();
  group.name = 'atmosphere-fx';
  scene.add(group);

  const axisYaw = -anchors.axisAngleRad;
  const vimanaPos = new THREE.Vector3(anchors.vimana[0], 0, anchors.vimana[2]);

  // 1. Volumetric-style additive sunbeam shafts slanting over the courtyard
  const beamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color('#ffdca3') },
      uOpacity: { value: initialMood.sunbeamOpacity },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float radial = 1.0 - abs(vUv.x - 0.5) * 2.0;
        radial = pow(max(radial, 0.0), 1.8);
        float vertical = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.2, vUv.y);
        gl_FragColor = vec4(uColor, radial * vertical * uOpacity);
      }
    `,
  });

  const beams = [];
  const beamOffsets = [
    { x: -12, z: -20, rotZ: 0.42, w: 36, h: 120 },
    { x: 42, z: -42, rotZ: 0.36, w: 32, h: 115 },
    { x: 96, z: -64, rotZ: 0.4, w: 28, h: 110 },
  ];
  for (const b of beamOffsets) {
    const geo = new THREE.PlaneGeometry(b.w, b.h);
    const mesh = new THREE.Mesh(geo, beamMat);
    mesh.position.set(b.x, 42, b.z);
    mesh.rotation.y = axisYaw + 0.5;
    mesh.rotation.z = b.rotZ;
    group.add(mesh);
    beams.push(mesh);
  }

  // 2. Drifting golden dust motes / evening fireflies
  const moteCount = 380;
  const motePositions = new Float32Array(moteCount * 3);
  const moteSeeds = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    const t = Math.random();
    const along = THREE.MathUtils.lerp(-25, 220, t);
    const lat = (Math.random() - 0.5) * 145;
    motePositions[i * 3] = vimanaPos.x + Math.cos(axisYaw) * along + Math.sin(axisYaw) * lat;
    motePositions[i * 3 + 1] = 1.2 + Math.random() * 42;
    motePositions[i * 3 + 2] = vimanaPos.z - Math.sin(axisYaw) * along + Math.cos(axisYaw) * lat;
    moteSeeds[i] = Math.random() * Math.PI * 2;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0xffdf99,
    size: 0.72,
    transparent: true,
    opacity: 0.6,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  group.add(motes);

  // 3. Circling temple bird silhouettes high around the 66 m gilded kalasam
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x261a14, side: THREE.DoubleSide });
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([0, 0, 0.2, 0.95, 0.1, -0.15, 0, 0, -0.25], 3)
  );
  const birds = [];
  for (let i = 0; i < 14; i++) {
    const bird = new THREE.Group();
    const leftWing = new THREE.Mesh(wingGeo, birdMat);
    const rightWing = new THREE.Mesh(wingGeo, birdMat);
    rightWing.scale.x = -1;
    bird.add(leftWing, rightWing);
    const radius = 26 + (i % 5) * 11;
    const height = 56 + (i % 4) * 7.5;
    const speed = 0.22 + (i % 3) * 0.08;
    const phase = (i / 14) * Math.PI * 2;
    const flapSpeed = 5.5 + (i % 4) * 1.1;
    group.add(bird);
    birds.push({ bird, leftWing, rightWing, radius, height, speed, phase, flapSpeed });
  }

  let targetBeamOpacity = initialMood.sunbeamOpacity;
  let fireflyMode = initialMood.fireflyMode;

  function setMood(mood) {
    targetBeamOpacity = mood.sunbeamOpacity;
    fireflyMode = mood.fireflyMode;
    moteMat.color.set(fireflyMode ? 0xffb84d : 0xffe4ad);
    moteMat.size = fireflyMode ? 0.95 : 0.68;
  }

  function update(elapsed, dt) {
    beamMat.uniforms.uOpacity.value = THREE.MathUtils.lerp(
      beamMat.uniforms.uOpacity.value,
      targetBeamOpacity,
      dt * 2.5
    );
    const showBeams = beamMat.uniforms.uOpacity.value > 0.005;
    for (const b of beams) b.visible = showBeams;

    // Gentle floating drift for dust motes / fireflies
    const posAttr = moteGeo.getAttribute('position');
    for (let i = 0; i < moteCount; i++) {
      const seed = moteSeeds[i];
      let y = posAttr.getY(i) + Math.sin(elapsed * 0.7 + seed) * dt * (fireflyMode ? 0.9 : 0.45);
      if (y > 46) y = 1.4;
      if (y < 1.1) y = 40;
      posAttr.setY(i, y);
    }
    posAttr.needsUpdate = true;
    moteMat.opacity = fireflyMode
      ? 0.58 + Math.sin(elapsed * 2.2) * 0.16
      : 0.36 + Math.sin(elapsed * 1.1) * 0.06;

    // Circling birds high around the Sri Vimana spire (massive scale cue!)
    for (const b of birds) {
      const a = b.phase + elapsed * b.speed;
      const x = vimanaPos.x + Math.cos(a) * b.radius;
      const z = vimanaPos.z + Math.sin(a) * b.radius;
      const y = b.height + Math.sin(elapsed * 0.8 + b.phase) * 2.2;
      b.bird.position.set(x, y, z);
      b.bird.rotation.y = -a;
      const flap = Math.sin(elapsed * b.flapSpeed + b.phase) * 0.48;
      b.leftWing.rotation.z = flap;
      b.rightWing.rotation.z = -flap;
    }
  }

  return { group, setMood, update };
}
