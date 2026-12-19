import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ERA_ORDER, getEra } from '../data/eras.js';
import { createHotspotMarkers } from './HotspotMarkers.js';
import {
  createCourtyardTexture,
  createGraniteTextures,
  createTerrainTexture,
  createWaterBumpTexture,
} from './ProceduralTextures.js';

function makeGeometry({ positions, indices }) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  // Generate planar box-ish UVs from X/Z/Y so procedural granite/soil textures wrap cleanly
  const count = positions.length / 3;
  const uvs = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const x = positions[i * 3];
    const y = positions[i * 3 + 1];
    const z = positions[i * 3 + 2];
    uvs[i * 2] = (x + z) * 0.04;
    uvs[i * 2 + 1] = y * 0.08 + z * 0.02;
  }
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return geo;
}

/**
 * Builds a rich procedural Chola Sri Vimana (66m) layered directly over the DXF footprint.
 */
function buildSriVimana(anchors, graniteMat, trimMat, goldMat) {
  const g = new THREE.Group();
  g.name = 'sri-vimana-hero';
  g.position.set(anchors.vimana[0], anchors.vimana[1], anchors.vimana[2]);
  const axisYaw = -anchors.axisAngleRad; // +0.352 rad aligns local +X with real DXF Vimana->Gopuram axis
  g.rotation.y = axisYaw;

  // Wide moulded stone adhishthana (plinth base)
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(36, 4.2, 36), trimMat);
  plinth.position.y = 2.1;
  plinth.castShadow = plinth.receiveShadow = true;
  g.add(plinth);

  const plinthLip = new THREE.Mesh(new THREE.BoxGeometry(38.2, 1.1, 38.2), graniteMat);
  plinthLip.position.y = 4.5;
  plinthLip.castShadow = plinthLip.receiveShadow = true;
  g.add(plinthLip);

  // Two-storey sanctum body (garbhagriha + upper Karana gallery)
  const lowerWall = new THREE.Mesh(new THREE.BoxGeometry(31, 10.5, 31), graniteMat);
  lowerWall.position.y = 10.2;
  lowerWall.castShadow = lowerWall.receiveShadow = true;
  g.add(lowerWall);

  const midCornice = new THREE.Mesh(new THREE.BoxGeometry(33.5, 1.5, 33.5), trimMat);
  midCornice.position.y = 15.8;
  midCornice.castShadow = midCornice.receiveShadow = true;
  g.add(midCornice);

  const upperWall = new THREE.Mesh(new THREE.BoxGeometry(28.5, 8.2, 28.5), graniteMat);
  upperWall.position.y = 20.6;
  upperWall.castShadow = upperWall.receiveShadow = true;
  g.add(upperWall);

  // Subtle recessed sandstone bays suggesting the 81 carved / 27 blank Karana upper gallery
  const bayMat = new THREE.MeshStandardMaterial({
    color: 0x8f6b48,
    roughness: 0.85,
  });
  for (let side = 0; side < 4; side++) {
    for (let k = -2; k <= 2; k++) {
      const bay = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.8, 0.5), bayMat);
      const angle = (side * Math.PI) / 2;
      const r = 14.3;
      const localX = k * 4.5;
      bay.position.set(
        Math.sin(angle) * r + Math.cos(angle) * localX,
        20.6,
        Math.cos(angle) * r - Math.sin(angle) * localX
      );
      bay.rotation.y = angle;
      g.add(bay);
    }
  }

  // 13 receding pyramidal Chola talas (tiers) up to ~55m
  let y = 24.8;
  const tiers = 13;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const w = THREE.MathUtils.lerp(26.5, 7.6, t);
    const h = THREE.MathUtils.lerp(2.7, 1.65, t);
    const core = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), graniteMat);
    core.position.y = y + h / 2;
    core.castShadow = core.receiveShadow = true;
    g.add(core);

    const eave = new THREE.Mesh(new THREE.BoxGeometry(w + 1.5, 0.45, w + 1.5), trimMat);
    eave.position.y = y + h;
    eave.castShadow = eave.receiveShadow = true;
    g.add(eave);

    // Corner kuta miniature shrines along the receding pyramid
    if (i < 10) {
      const kw = THREE.MathUtils.lerp(2.8, 1.1, t);
      const offset = w * 0.5 + 0.15;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const kuta = new THREE.Mesh(new THREE.BoxGeometry(kw, kw * 0.9, kw), trimMat);
          kuta.position.set(sx * offset, y + h * 0.72, sz * offset);
          kuta.castShadow = true;
          g.add(kuta);
        }
      }
    }

    y += h + 0.12;
  }

  // Griva neck + monolithic octagonal shikhara dome (80-ton capstone)
  const griva = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.6, 2.8, 12), trimMat);
  griva.position.y = y + 1.4;
  griva.castShadow = griva.receiveShadow = true;
  g.add(griva);
  y += 2.8;

  const shikharaRim = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.1, 0.85, 16), trimMat);
  shikharaRim.position.y = y + 0.42;
  shikharaRim.castShadow = shikharaRim.receiveShadow = true;
  g.add(shikharaRim);

  const shikhara = new THREE.Mesh(
    new THREE.SphereGeometry(4.55, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    graniteMat
  );
  shikhara.position.y = y + 0.65;
  shikhara.scale.set(1, 0.92, 1);
  shikhara.castShadow = shikhara.receiveShadow = true;
  g.add(shikhara);
  y += 4.6;

  // Gilded bronze kalasam finial reaching ~66m
  const kalasamBase = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.4, 1.2, 12), goldMat);
  kalasamBase.position.y = y + 0.4;
  const kalasamTip = new THREE.Mesh(new THREE.ConeGeometry(0.75, 3.6, 12), goldMat);
  kalasamTip.position.y = y + 2.6;
  kalasamTip.castShadow = true;
  g.add(kalasamBase, kalasamTip);

  // Subtle eastward Ardha-Mandapa vestibule connecting toward Maha Mandapa
  const vest = new THREE.Mesh(new THREE.BoxGeometry(16, 13.5, 19), graniteMat);
  vest.position.set(22, 6.75, 0);
  vest.castShadow = vest.receiveShadow = true;
  g.add(vest);

  return g;
}

/**
 * Builds procedural stepped Dravidian Eastern Gopuram (~26m) over DXF coordinates.
 */
function buildGopuram(anchors, graniteMat, trimMat, goldMat) {
  const g = new THREE.Group();
  g.name = 'eastern-gopuram-hero';
  g.position.set(anchors.gopuram[0], anchors.gopuram[1], anchors.gopuram[2]);
  const axisYaw = -anchors.axisAngleRad; // +0.352 rad aligns local +X with real DXF Vimana->Gopuram axis
  g.rotation.y = axisYaw;

  const base = new THREE.Mesh(new THREE.BoxGeometry(15, 7.5, 24), graniteMat);
  base.position.y = 3.75;
  base.castShadow = base.receiveShadow = true;
  g.add(base);

  // Dark carved gateway passage
  const archMat = new THREE.MeshStandardMaterial({ color: 0x20150e, roughness: 1 });
  const portal = new THREE.Mesh(new THREE.BoxGeometry(15.6, 5.2, 5.2), archMat);
  portal.position.y = 2.6;
  g.add(portal);

  let y = 7.5;
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const d = THREE.MathUtils.lerp(13.2, 5.6, t);
    const w = THREE.MathUtils.lerp(22.2, 13.0, t);
    const h = THREE.MathUtils.lerp(2.7, 2.0, t);
    const tier = new THREE.Mesh(new THREE.BoxGeometry(d, h, w), graniteMat);
    tier.position.y = y + h / 2;
    tier.castShadow = tier.receiveShadow = true;
    g.add(tier);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(d + 1.0, 0.4, w + 1.0), trimMat);
    trim.position.y = y + h;
    trim.castShadow = true;
    g.add(trim);
    y += h + 0.1;
  }

  // Barrel-vaulted sala crest + 5 gilded finials
  const crest = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 12.6, 12), trimMat);
  crest.rotation.x = Math.PI / 2;
  crest.scale.set(1.0, 1.0, 1.15);
  crest.position.y = y + 1.8;
  crest.castShadow = true;
  g.add(crest);

  for (let k = -2; k <= 2; k++) {
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.8, 8), goldMat);
    finial.position.set(0, y + 5.1, k * 2.4);
    g.add(finial);
  }

  return g;
}

/**
 * Builds atmospheric gradient sky dome shader (zero external assets).
 */
function createSkyDome(initialSky) {
  const geo = new THREE.SphereGeometry(900, 24, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(initialSky.top) },
      horizonColor: { value: new THREE.Color(initialSky.horizon) },
      sunDir: { value: new THREE.Vector3(0.5, 0.6, 0.5).normalize() },
      sunColor: { value: new THREE.Color('#fff0c8') },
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
      uniform vec3 sunDir;
      uniform vec3 sunColor;
      varying vec3 vWorldPos;
      void main() {
        vec3 d = normalize(vWorldPos);
        float h = clamp(d.y * 1.15, 0.0, 1.0);
        vec3 col = mix(horizonColor, topColor, pow(h, 0.62));
        float sunAmt = max(dot(d, normalize(sunDir)), 0.0);
        col += sunColor * pow(sunAmt, 42.0) * 0.55;
        col += sunColor * pow(sunAmt, 6.0) * 0.14;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return { mesh: new THREE.Mesh(geo, mat), mat };
}

export function createTempleScene({ container, sceneData, clues, onSelectClue, onHoverClue }) {
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const startEra = getEra('modern-asi');
  scene.fog = new THREE.FogExp2(startEra.sky.fogColor, startEra.sky.fogDensity);

  const camera = new THREE.PerspectiveCamera(48, width / height, 0.5, 2000);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.maxPolarAngle = Math.PI * 0.488;
  controls.minDistance = 12;
  controls.maxDistance = 540;

  // Sky dome
  const sky = createSkyDome(startEra.sky);
  scene.add(sky.mesh);

  // Lighting rig
  const hemiLight = new THREE.HemisphereLight(
    startEra.sun.hemiSky,
    startEra.sun.hemiGround,
    startEra.sun.ambientIntensity
  );
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(startEra.sun.color, startEra.sun.intensity);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 20;
  sunLight.shadow.camera.far = 650;
  const sBound = 240;
  sunLight.shadow.camera.left = -sBound;
  sunLight.shadow.camera.right = sBound;
  sunLight.shadow.camera.top = sBound;
  sunLight.shadow.camera.bottom = -sBound;
  sunLight.shadow.bias = -0.00045;
  sunLight.shadow.normalBias = 0.04;
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight(0x9ab8d8, 0.35);
  fillLight.position.set(-160, 90, -140);
  scene.add(fillLight);

  // Procedural PBR materials
  const graniteTex = createGraniteTextures();
  const graniteMat = new THREE.MeshStandardMaterial({
    map: graniteTex.map,
    bumpMap: graniteTex.bumpMap,
    bumpScale: 0.35,
    color: 0xe6cda6,
    roughness: 0.82,
    metalness: 0.04,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    map: graniteTex.map,
    bumpMap: graniteTex.bumpMap,
    bumpScale: 0.45,
    color: 0xc2986c,
    roughness: 0.78,
    metalness: 0.05,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4c864,
    roughness: 0.25,
    metalness: 0.88,
    emissive: 0x5c3c08,
    emissiveIntensity: 0.22,
  });

  // Terrain mesh
  const terrainTex = createTerrainTexture();
  const terrainMat = new THREE.MeshStandardMaterial({
    map: terrainTex,
    color: 0xcbb695,
    roughness: 0.96,
    metalness: 0.0,
  });
  const terrainMesh = new THREE.Mesh(makeGeometry(sceneData.terrain), terrainMat);
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  // Paved inner temple courtyard apron (aligned to real DXF prakara angle)
  const axisYaw = -sceneData.anchors.axisAngleRad;
  const courtyardTex = createCourtyardTexture();
  const courtyardGeo = new THREE.PlaneGeometry(265, 190);
  courtyardGeo.rotateX(-Math.PI / 2);
  const courtyardApron = new THREE.Mesh(
    courtyardGeo,
    new THREE.MeshStandardMaterial({
      map: courtyardTex,
      roughness: 0.92,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  courtyardApron.rotation.y = axisYaw;
  courtyardApron.position.set(0, 0.35, 0);
  courtyardApron.receiveShadow = true;
  scene.add(courtyardApron);

  // Green spaces (ASI conservation lawns / gardens)
  const greenMat = new THREE.MeshStandardMaterial({
    color: 0x567844,
    roughness: 0.95,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const greenMesh = new THREE.Mesh(makeGeometry(sceneData.greenSpaces), greenMat);
  greenMesh.position.y = 0.22;
  greenMesh.receiveShadow = true;
  scene.add(greenMesh);

  // Roads (visible Maratha + Modern)
  const roadMat = new THREE.MeshStandardMaterial({
    color: 0x5a5148,
    roughness: 0.94,
    polygonOffset: true,
    polygonOffsetFactor: -3,
  });
  const roadMesh = new THREE.Mesh(makeGeometry(sceneData.roads), roadMat);
  roadMesh.position.y = 0.32;
  roadMesh.receiveShadow = true;
  scene.add(roadMesh);

  // Animated reflective moat waterways
  const waterBump = createWaterBumpTexture();
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x265b6c,
    bumpMap: waterBump,
    bumpScale: 0.3,
    roughness: 0.16,
    metalness: 0.58,
    transparent: true,
    opacity: 0.9,
  });
  const waterMesh = new THREE.Mesh(makeGeometry(sceneData.waterways), waterMat);
  waterMesh.position.y = 0.55;
  waterMesh.receiveShadow = true;
  scene.add(waterMesh);

  // Hero procedural landmarks layered on exact DXF footprints
  const vimanaHero = buildSriVimana(sceneData.anchors, graniteMat, trimMat, goldMat);
  const gopuramHero = buildGopuram(sceneData.anchors, graniteMat, trimMat, goldMat);
  scene.add(vimanaHero, gopuramHero);

  // Subtle unfinished Chola granite block prop near Rajarajan Gopuram (Clue #4)
  const unfinishedBlock = new THREE.Mesh(new THREE.BoxGeometry(5.5, 2.4, 3.6), trimMat);
  unfinishedBlock.position.set(
    sceneData.anchors.unfinishedBlock[0],
    sceneData.anchors.unfinishedBlock[1] + 1.2,
    sceneData.anchors.unfinishedBlock[2]
  );
  unfinishedBlock.rotation.y = axisYaw + 0.18;
  unfinishedBlock.castShadow = unfinishedBlock.receiveShadow = true;
  scene.add(unfinishedBlock);

  // Small monolithic Nandi silhouette inside the Nayak Nandi Mandapam
  const nandiGroup = new THREE.Group();
  nandiGroup.position.set(
    sceneData.anchors.nandiMandapa[0],
    sceneData.anchors.nandiMandapa[1] + 1.6,
    sceneData.anchors.nandiMandapa[2]
  );
  nandiGroup.rotation.y = axisYaw;
  const nandiMat = new THREE.MeshStandardMaterial({ color: 0x3b312a, roughness: 0.65, metalness: 0.15 });
  const nandiBody = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.8, 2.8), nandiMat);
  const nandiHead = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.8, 1.9), nandiMat);
  nandiHead.position.set(-3.1, 1.3, 0);
  nandiGroup.add(nandiBody, nandiHead);
  scene.add(nandiGroup);

  // Era-tagged building & roof meshes (smoothly animated on era change)
  const eraPalette = {
    'chola-1010': { wall: 0xd5b186, roof: 0xb68658 },
    'pandya-1250': { wall: 0xd9a87f, roof: 0xb8764b },
    'nayak-1600': { wall: 0xc98f6b, roof: 0x9c5a3c },
    'maratha-1800': { wall: 0xc79f7d, roof: 0x8f563e },
    'modern-asi': { wall: 0xd6cab8, roof: 0x8a7969 },
  };
  const eraGroups = {};
  const eraAnimState = {};

  for (const eraId of ERA_ORDER) {
    const grp = new THREE.Group();
    grp.name = `era-${eraId}`;
    const bData = sceneData.buildingsByEra[eraId];
    const rData = sceneData.roofsByEra[eraId];
    const pal = eraPalette[eraId];

    const wallMat = new THREE.MeshStandardMaterial({
      color: pal.wall,
      map: eraId === 'modern-asi' ? null : graniteTex.map,
      roughness: eraId === 'modern-asi' ? 0.88 : 0.8,
      metalness: 0.04,
      transparent: true,
      opacity: 1,
    });
    const roofMat = new THREE.MeshStandardMaterial({
      color: pal.roof,
      roughness: 0.86,
      metalness: 0.02,
      transparent: true,
      opacity: 1,
    });

    if (bData && bData.positions.length >= 9) {
      const m = new THREE.Mesh(makeGeometry(bData), wallMat);
      m.castShadow = eraId !== 'modern-asi';
      m.receiveShadow = true;
      grp.add(m);
    }
    if (rData && rData.positions.length >= 9) {
      const rm = new THREE.Mesh(makeGeometry(rData), roofMat);
      rm.receiveShadow = true;
      grp.add(rm);
    }

    if (eraId === 'nayak-1600') {
      grp.add(nandiGroup);
    }

    scene.add(grp);
    eraGroups[eraId] = { group: grp, wallMat, roofMat };
    eraAnimState[eraId] = { current: 1, target: 1 };
  }

  // Instanced tropical trees (781 real DXF placements)
  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.48, 1, 6);
  trunkGeo.translate(0, 0.5, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x563d29, roughness: 0.96 });

  const crownGeo = new THREE.IcosahedronGeometry(1, 1);
  crownGeo.scale(1.05, 0.82, 1.05);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0x4e743c, roughness: 0.92 });

  const treeCount = sceneData.trees.length;
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, treeCount);
  crownInst.castShadow = false;
  crownInst.receiveShadow = true;
  scene.add(trunkInst, crownInst);

  const dummy = new THREE.Object3D();
  const treeScaleCache = new Float32Array(treeCount).fill(1);
  const treeTargetScale = new Float32Array(treeCount).fill(1);
  const tintColor = new THREE.Color();

  for (let i = 0; i < treeCount; i++) {
    const shade = 0.82 + ((i * 37) % 19) / 55;
    tintColor.setRGB(0.27 * shade, 0.43 * shade, 0.21 * shade);
    crownInst.setColorAt(i, tintColor);
  }
  if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;

  function applyTreeMatrices() {
    for (let i = 0; i < treeCount; i++) {
      const [x, y, z, h, r] = sceneData.trees[i];
      const s = treeScaleCache[i];
      if (s < 0.02) {
        dummy.scale.set(0, 0, 0);
        dummy.position.set(x, y - 5, z);
        dummy.updateMatrix();
        trunkInst.setMatrixAt(i, dummy.matrix);
        crownInst.setMatrixAt(i, dummy.matrix);
        continue;
      }
      // Trunk
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, (i * 1.7) % (Math.PI * 2), 0);
      dummy.scale.set(Math.max(0.7, r * 0.25) * s, h * 0.48 * s, Math.max(0.7, r * 0.25) * s);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);

      // Crown
      dummy.position.set(x, y + h * 0.62 * s, z);
      dummy.scale.set(r * s, h * 0.34 * s, r * s);
      dummy.updateMatrix();
      crownInst.setMatrixAt(i, dummy.matrix);
    }
    trunkInst.instanceMatrix.needsUpdate = true;
    crownInst.instanceMatrix.needsUpdate = true;
  }
  applyTreeMatrices();

  // Solar Zenith East-West axis highlight beam (shown during May 24 noon check)
  const axisLen = 285;
  const axisGeo = new THREE.PlaneGeometry(axisLen, 2.2);
  axisGeo.rotateX(-Math.PI / 2);
  const axisLine = new THREE.Mesh(
    axisGeo,
    new THREE.MeshBasicMaterial({
      color: 0xffcf6e,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  axisLine.rotation.y = axisYaw;
  axisLine.position.set(
    (sceneData.anchors.vimana[0] + sceneData.anchors.gopuram[0]) * 0.5,
    0.85,
    (sceneData.anchors.vimana[2] + sceneData.anchors.gopuram[2]) * 0.5
  );
  scene.add(axisLine);

  // Hotspot markers
  const hotspots = createHotspotMarkers(clues, sceneData.anchors);
  scene.add(hotspots.group);

  // Sun positioning helper
  let activeEraObj = startEra;
  let solarZenithActive = false;
  const targetSunPos = new THREE.Vector3();
  const currentSunPos = new THREE.Vector3(140, 140, 110);

  function updateSunTarget() {
    if (solarZenithActive) {
      // May 24 at 10°47' N: Sun sits near exact zenith (~80.2°–88° altitude at local noon)
      const elevRad = THREE.MathUtils.degToRad(84.5);
      const azRad = THREE.MathUtils.degToRad(180);
      const dist = 280;
      targetSunPos.set(
        Math.cos(elevRad) * Math.sin(azRad) * dist,
        Math.sin(elevRad) * dist,
        Math.cos(elevRad) * Math.cos(azRad) * dist
      );
      sunLight.color.set('#fff5e0');
      sunLight.intensity = 3.15;
    } else {
      const { elevationDeg, azimuthDeg, color, intensity } = activeEraObj.sun;
      const elevRad = THREE.MathUtils.degToRad(elevationDeg);
      const azRad = THREE.MathUtils.degToRad(azimuthDeg);
      const dist = 280;
      targetSunPos.set(
        Math.cos(elevRad) * Math.sin(azRad) * dist,
        Math.sin(elevRad) * dist,
        Math.cos(elevRad) * Math.cos(azRad) * dist
      );
      sunLight.color.set(color);
      sunLight.intensity = intensity;
    }
  }
  updateSunTarget();
  currentSunPos.copy(targetSunPos);
  sunLight.position.copy(currentSunPos);
  sky.mat.uniforms.sunDir.value.copy(currentSunPos).normalize();

  // Camera presets & cancellable fly-to tween
  const eyePreset = {
    position: new THREE.Vector3(48, 8.5, 48),
    target: new THREE.Vector3(sceneData.anchors.vimana[0], 22, sceneData.anchors.vimana[2]),
  };
  const dioramaPreset = {
    position: new THREE.Vector3(165, 165, 215),
    target: new THREE.Vector3(12, 8, -4),
  };

  let flyTween = null;

  function cancelFly() {
    flyTween = null;
  }

  function flyTo(position, target, durationSec = 1.05) {
    flyTween = {
      startPos: camera.position.clone(),
      endPos: position.clone(),
      startTarget: controls.target.clone(),
      endTarget: target.clone(),
      elapsed: 0,
      duration: durationSec,
    };
  }

  // Launch at present-day Eye-Level Courtyard looking dramatically up at the 66m Vimana
  camera.position.copy(eyePreset.position);
  controls.target.copy(eyePreset.target);
  controls.update();

  // User drag/wheel cleanly cancels active camera tween (zero jitter)
  renderer.domElement.addEventListener('pointerdown', cancelFly);
  renderer.domElement.addEventListener('wheel', cancelFly, { passive: true });

  // Pointer picking for hotspots (distinguish click vs drag)
  const pointerDownPos = { x: 0, y: 0 };
  const pointerNdc = new THREE.Vector2();

  function setPointerNdc(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  renderer.domElement.addEventListener('pointerdown', (e) => {
    pointerDownPos.x = e.clientX;
    pointerDownPos.y = e.clientY;
  });

  renderer.domElement.addEventListener('pointermove', (e) => {
    setPointerNdc(e.clientX, e.clientY);
    const id = hotspots.pick(pointerNdc, camera);
    renderer.domElement.style.cursor = id ? 'pointer' : 'grab';
    if (onHoverClue) onHoverClue(id);
  });

  renderer.domElement.addEventListener('pointerup', (e) => {
    const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    if (dist > 6) return;
    setPointerNdc(e.clientX, e.clientY);
    const clueId = hotspots.pick(pointerNdc, camera);
    if (clueId && onSelectClue) {
      onSelectClue(clueId);
    }
  });

  // Gentle WASD / Arrow glide in eye-level exploration
  const pressedKeys = new Set();
  const onKeyDown = (e) => {
    if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
    pressedKeys.add(e.code);
  };
  const onKeyUp = (e) => pressedKeys.delete(e.code);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  // Era API
  const targetTopColor = new THREE.Color(startEra.sky.top);
  const targetHorizonColor = new THREE.Color(startEra.sky.horizon);
  const targetFogColor = new THREE.Color(startEra.sky.fogColor);

  function setEra(eraId) {
    const era = getEra(eraId);
    activeEraObj = era;
    const vis = new Set(era.visibleEras);
    for (const id of ERA_ORDER) {
      eraAnimState[id].target = vis.has(id) ? 1 : 0;
    }

    // Shift trees: fewer urban trees in early Chola era, keeping sacred groves
    for (let i = 0; i < treeCount; i++) {
      const keepChola = sceneData.trees[i][5] === 1;
      if (era.id === 'chola-1010') treeTargetScale[i] = keepChola ? 1.1 : 0;
      else if (era.id === 'pandya-1250') treeTargetScale[i] = keepChola || i % 3 === 0 ? 1.05 : 0;
      else if (era.id === 'nayak-1600') treeTargetScale[i] = i % 2 === 0 || keepChola ? 1.0 : 0;
      else if (era.id === 'maratha-1800') treeTargetScale[i] = i % 4 !== 0 ? 1.0 : 0;
      else treeTargetScale[i] = 1.0;
    }

    roadMesh.visible = era.showRoads;
    greenMesh.visible = era.showTownLawns;
    targetTopColor.set(era.sky.top);
    targetHorizonColor.set(era.sky.horizon);
    targetFogColor.set(era.sky.fogColor);
    hemiLight.color.set(era.sun.hemiSky);
    hemiLight.groundColor.set(era.sun.hemiGround);
    hemiLight.intensity = era.sun.ambientIntensity;
    scene.fog.density = era.sky.fogDensity;
    updateSunTarget();
  }

  function setCameraMode(mode) {
    cancelFly();
    if (mode === 'eye-level') {
      flyTo(eyePreset.position, eyePreset.target, 1.0);
    } else {
      flyTo(dioramaPreset.position, dioramaPreset.target, 1.05);
    }
  }

  function focusClue(clueId) {
    const focus = hotspots.getClueFocus(clueId);
    if (focus) flyTo(focus.position, focus.target, 0.95);
  }

  function setSolarZenith(enabled) {
    solarZenithActive = Boolean(enabled);
    updateSunTarget();
    if (solarZenithActive) {
      flyTo(new THREE.Vector3(24, 96, 138), new THREE.Vector3(sceneData.anchors.vimana[0] + 10, 14, sceneData.anchors.vimana[2]), 0.95);
    }
  }

  // Render loop
  let rafId = 0;
  let lastTime = performance.now();
  let startTime = lastTime;
  let storeRef = null;
  let onFrameLabels = null;

  const moveVec = new THREE.Vector3();
  const forwardVec = new THREE.Vector3();
  const rightVec = new THREE.Vector3();

  function animate(now) {
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    const elapsed = (now - startTime) / 1000;

    // Animated water ripple UV drift
    waterBump.offset.x = (elapsed * 0.025) % 1;
    waterBump.offset.y = (elapsed * 0.014) % 1;

    // Smooth sky & sun transitions
    sky.mat.uniforms.topColor.value.lerp(targetTopColor, dt * 3.2);
    sky.mat.uniforms.horizonColor.value.lerp(targetHorizonColor, dt * 3.2);
    scene.fog.color.lerp(targetFogColor, dt * 3.2);
    currentSunPos.lerp(targetSunPos, dt * 3.5);
    sunLight.position.copy(currentSunPos);
    sky.mat.uniforms.sunDir.value.copy(currentSunPos).normalize();

    // Solar zenith axis ray fade
    const axisTargetOpacity = solarZenithActive ? 0.55 + Math.sin(elapsed * 2.5) * 0.1 : 0.0;
    axisLine.material.opacity = THREE.MathUtils.lerp(axisLine.material.opacity, axisTargetOpacity, dt * 4);
    axisLine.visible = axisLine.material.opacity > 0.01;

    // Smooth era building rise/recede
    for (const id of ERA_ORDER) {
      const st = eraAnimState[id];
      const eg = eraGroups[id];
      st.current = THREE.MathUtils.lerp(st.current, st.target, dt * 4.5);
      if (Math.abs(st.current - st.target) < 0.005) st.current = st.target;
      const visible = st.current > 0.02;
      eg.group.visible = visible;
      if (visible) {
        eg.group.scale.y = Math.max(0.01, st.current);
        eg.wallMat.opacity = st.current;
        eg.roofMat.opacity = st.current;
      }
    }

    // Smooth tree scale updates
    let treesDirty = false;
    for (let i = 0; i < treeCount; i++) {
      const diff = treeTargetScale[i] - treeScaleCache[i];
      if (Math.abs(diff) > 0.01) {
        treeScaleCache[i] += diff * Math.min(1, dt * 3.8);
        treesDirty = true;
      }
    }
    if (treesDirty) applyTreeMatrices();

    // Keyboard glide
    if (pressedKeys.size > 0) {
      camera.getWorldDirection(forwardVec);
      forwardVec.y = 0;
      forwardVec.normalize();
      rightVec.crossVectors(forwardVec, camera.up).normalize();
      moveVec.set(0, 0, 0);
      if (pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp')) moveVec.add(forwardVec);
      if (pressedKeys.has('KeyS') || pressedKeys.has('ArrowDown')) moveVec.sub(forwardVec);
      if (pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight')) moveVec.add(rightVec);
      if (pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft')) moveVec.sub(rightVec);
      if (moveVec.lengthSq() > 0) {
        cancelFly();
        moveVec.normalize().multiplyScalar(32 * dt);
        camera.position.add(moveVec);
        controls.target.add(moveVec);
      }
    }

    // Smooth cancellable fly-to tween
    if (flyTween) {
      flyTween.elapsed += dt;
      const u = Math.min(1, flyTween.elapsed / flyTween.duration);
      const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      camera.position.lerpVectors(flyTween.startPos, flyTween.endPos, ease);
      controls.target.lerpVectors(flyTween.startTarget, flyTween.endTarget, ease);
      if (u >= 1) flyTween = null;
    }

    controls.update();

    // Hotspot animations & screen projection labels
    const st = storeRef ? storeRef.getState() : { discoveredClues: new Set(), canOpenTheoryBoard: false };
    hotspots.update(elapsed, st.discoveredClues, st.canOpenTheoryBoard);
    renderer.render(scene, camera);

    if (onFrameLabels) {
      const projected = hotspots.getProjectedPositions(camera, renderer.domElement.clientWidth, renderer.domElement.clientHeight);
      onFrameLabels(projected);
    }
  }

  function handleResize() {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  window.addEventListener('resize', handleResize);

  function bindStore(store, labelsCallback) {
    storeRef = store;
    onFrameLabels = labelsCallback;
    const s = store.getState();
    setEra(s.activeEra);
    setSolarZenith(s.solarZenithActive);
  }

  rafId = requestAnimationFrame(animate);

  function dispose() {
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', handleResize);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    controls.dispose();
    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  }

  return {
    bindStore,
    setEra,
    setCameraMode,
    focusClue,
    setSolarZenith,
    flyTo,
    dispose,
  };
}
