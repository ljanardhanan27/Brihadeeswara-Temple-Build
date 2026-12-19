import * as THREE from 'three';

/**
 * Shared helper mapping (distance along Vimana->Gopuram axis, lateral offset, height)
 * into real world Three.js coordinates anchored to the DXF geometry.
 */
export function axisToWorld(anchors, axisDist, lateral = 0, y = 0) {
  const axisYaw = -anchors.axisAngleRad;
  const vx = anchors.vimana[0];
  const vz = anchors.vimana[2];
  const cos = Math.cos(axisYaw);
  const sin = Math.sin(axisYaw);
  // Forward unit along Vimana -> Gopuram is (cos, 0, -sin)
  // Lateral right unit is (sin, 0, cos)
  return new THREE.Vector3(
    vx + cos * axisDist + sin * lateral,
    y,
    vz - sin * axisDist + cos * lateral
  );
}

/**
 * Builds 100% free procedural Chola/Nayak courtyard props along the real DXF axis:
 * - Processional granite runner walkway
 * - Pillared Nandi Mandapam canopy + sculpted multi-part monolithic Nandi
 * - Brass-clad Dwajasthambam (flagstaff) & Bali Peetham altar
 * - 16 Kuthuvilakku standing brass oil lamps with flickering flames & dusk glow
 */
export function createCulturalProps({ scene, anchors, graniteMat, trimMat, goldMat, initialMood }) {
  const root = new THREE.Group();
  root.name = 'cultural-props';
  scene.add(root);

  const axisYaw = -anchors.axisAngleRad;

  // 1. Processional granite runner straight from Keralantakan Gopuram toward Maha Mandapa
  const runnerLen = 195;
  const runnerGeo = new THREE.BoxGeometry(runnerLen, 0.16, 10.5);
  const runnerMat = new THREE.MeshStandardMaterial({
    color: 0xcab08a,
    roughness: 0.88,
    metalness: 0.03,
  });
  const runner = new THREE.Mesh(runnerGeo, runnerMat);
  const midRunner = axisToWorld(anchors, 134, 0, 0.44);
  runner.position.copy(midRunner);
  runner.rotation.y = axisYaw;
  runner.receiveShadow = true;
  root.add(runner);

  // Subtle carved border curbs
  const curbGeo = new THREE.BoxGeometry(runnerLen, 0.28, 0.65);
  for (const side of [-5.5, 5.5]) {
    const curb = new THREE.Mesh(curbGeo, trimMat);
    curb.position.copy(axisToWorld(anchors, 134, side, 0.49));
    curb.rotation.y = axisYaw;
    curb.receiveShadow = true;
    root.add(curb);
  }

  // 2. Pillared Nandi Mandapam canopy + sculpted monolithic Nandi (added to Nayak+ group by caller)
  const nandiPavilion = new THREE.Group();
  nandiPavilion.name = 'nandi-pavilion-hero';
  nandiPavilion.position.set(anchors.nandiMandapa[0], anchors.nandiMandapa[1], anchors.nandiMandapa[2]);
  nandiPavilion.rotation.y = axisYaw;

  // Stepped platform base
  const plat = new THREE.Mesh(new THREE.BoxGeometry(17.5, 1.35, 15.5), trimMat);
  plat.position.y = 0.68;
  plat.castShadow = plat.receiveShadow = true;
  nandiPavilion.add(plat);

  // 12 Chola-Nayak carved stone columns around the perimeter
  const colGeo = new THREE.CylinderGeometry(0.42, 0.52, 6.2, 8);
  const capGeo = new THREE.BoxGeometry(1.4, 0.55, 1.4);
  const colXs = [-7.2, -2.4, 2.4, 7.2];
  const colZs = [-6.2, 6.2];
  for (const cx of colXs) {
    for (const cz of colZs) {
      const col = new THREE.Mesh(colGeo, graniteMat);
      col.position.set(cx, 4.45, cz);
      col.castShadow = col.receiveShadow = true;
      const cap = new THREE.Mesh(capGeo, trimMat);
      cap.position.set(cx, 7.65, cz);
      nandiPavilion.add(col, cap);
    }
  }
  for (const cz of [-2.1, 2.1]) {
    for (const cx of [-7.2, 7.2]) {
      const col = new THREE.Mesh(colGeo, graniteMat);
      col.position.set(cx, 4.45, cz);
      col.castShadow = col.receiveShadow = true;
      nandiPavilion.add(col);
    }
  }

  // Overhanging stone roof cornice & tiered pavilion crown
  const roof = new THREE.Mesh(new THREE.BoxGeometry(19.2, 1.1, 17.2), trimMat);
  roof.position.y = 8.45;
  roof.castShadow = roof.receiveShadow = true;
  const roofTier = new THREE.Mesh(new THREE.BoxGeometry(15.2, 1.2, 13.2), graniteMat);
  roofTier.position.y = 9.55;
  roofTier.castShadow = true;
  nandiPavilion.add(roof, roofTier);

  // Sculpted dark-granite monolithic Nandi bull silhouette facing Sri Vimana (-X local)
  const nandiMat = new THREE.MeshStandardMaterial({
    color: 0x3b2f26,
    roughness: 0.48,
    metalness: 0.22,
  });
  const bull = new THREE.Group();
  bull.position.set(0, 1.45, 0);

  const ped = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.85, 4.4), trimMat);
  ped.position.y = 0.42;
  bull.add(ped);

  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.75, 4.9, 10), nandiMat);
  body.rotation.z = Math.PI / 2;
  body.position.set(0.3, 2.1, 0);
  body.scale.set(0.95, 1, 1.1);
  body.castShadow = true;
  bull.add(body);

  const hump = new THREE.Mesh(new THREE.SphereGeometry(1.25, 10, 8), nandiMat);
  hump.position.set(-1.1, 3.05, 0);
  hump.scale.set(1.1, 0.85, 0.85);
  bull.add(hump);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.25, 2.0, 10), nandiMat);
  neck.position.set(-2.3, 2.8, 0);
  neck.rotation.z = 0.42;
  bull.add(neck);

  const head = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.35, 1.35), nandiMat);
  head.position.set(-3.1, 3.45, 0);
  head.rotation.z = 0.14;
  bull.add(head);

  // Curved brass/marigold ceremonial collar
  const garland = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.16, 8, 16), goldMat);
  garland.position.set(-1.9, 2.55, 0);
  garland.rotation.y = Math.PI / 2;
  garland.rotation.x = 0.25;
  bull.add(garland);

  // Horns
  for (const sz of [-0.46, 0.46]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.95, 6), nandiMat);
    horn.position.set(-2.75, 4.25, sz);
    horn.rotation.x = sz > 0 ? -0.45 : 0.45;
    horn.rotation.z = -0.25;
    bull.add(horn);
  }
  nandiPavilion.add(bull);

  // 3. Brass-clad Dwajasthambam (flagstaff) & Bali Peetham altar along the sacred axis
  const dwajaGroup = new THREE.Group();
  dwajaGroup.position.copy(axisToWorld(anchors, 92, 0, 0.45));
  dwajaGroup.rotation.y = axisYaw;
  const dwajaBase = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.9, 3.8), trimMat);
  dwajaBase.position.y = 0.95;
  dwajaBase.castShadow = dwajaBase.receiveShadow = true;
  const dwajaPole = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.46, 17.5, 12), goldMat);
  dwajaPole.position.y = 10.6;
  dwajaPole.castShadow = true;
  const dwajaTop = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.45, 0.5), goldMat);
  dwajaTop.position.set(0, 18.8, 0);
  const dwajaTip = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.4, 10), goldMat);
  dwajaTip.position.y = 19.8;
  dwajaGroup.add(dwajaBase, dwajaPole, dwajaTop, dwajaTip);
  root.add(dwajaGroup);

  const bali = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.7, 2.0, 8), trimMat);
  bali.position.copy(axisToWorld(anchors, 100, 0, 1.4));
  bali.castShadow = bali.receiveShadow = true;
  root.add(bali);

  // 4. 16 Kuthuvilakku standing brass oil lamps lining the processional path
  const flames = [];
  const lampStandGeo = new THREE.CylinderGeometry(0.14, 0.24, 2.4, 8);
  const lampBowlGeo = new THREE.CylinderGeometry(0.46, 0.22, 0.28, 10);
  const flameGeo = new THREE.ConeGeometry(0.18, 0.65, 8);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd073 });

  const lampDists = [64, 82, 106, 134, 152, 170, 188, 206];
  for (let i = 0; i < lampDists.length; i++) {
    const dist = lampDists[i];
    for (const side of [-6.8, 6.8]) {
      const lp = new THREE.Group();
      lp.position.copy(axisToWorld(anchors, dist, side, 0.45));
      const stand = new THREE.Mesh(lampStandGeo, goldMat);
      stand.position.y = 1.2;
      const bowl = new THREE.Mesh(lampBowlGeo, goldMat);
      bowl.position.y = 2.45;
      const flame = new THREE.Mesh(flameGeo, flameMat);
      flame.position.y = 2.9;
      lp.add(stand, bowl, flame);
      root.add(lp);
      flames.push({ flame, phase: i * 1.3 + (side > 0 ? 0.7 : 0) });
    }
  }

  // Budgeted amber PointLights (4 pooled lights along axis for rock-solid 60 FPS)
  const lampLights = [];
  for (const dist of [52, 92, 146, 192]) {
    const pl = new THREE.PointLight(0xffa74d, initialMood.lampIntensity * 28, 72, 1.5);
    pl.position.copy(axisToWorld(anchors, dist, 0, 5.2));
    root.add(pl);
    lampLights.push(pl);
  }

  // Subtle warm temple uplight hugging the Sri Vimana base at Dusk
  const vimanaUplight = new THREE.PointLight(0xffa952, initialMood.lampIntensity * 60, 125, 1.4);
  vimanaUplight.position.copy(axisToWorld(anchors, 26, 0, 8));
  root.add(vimanaUplight);

  let targetLampStrength = initialMood.lampIntensity;
  let currentLampStrength = initialMood.lampIntensity;

  function setMood(mood) {
    targetLampStrength = mood.lampIntensity;
  }

  function update(elapsed, dt) {
    currentLampStrength = THREE.MathUtils.lerp(currentLampStrength, targetLampStrength, dt * 2.8);
    const flamesVisible = currentLampStrength > 0.16;
    for (let i = 0; i < flames.length; i++) {
      const f = flames[i];
      f.flame.visible = flamesVisible;
      if (flamesVisible) {
        const flick = 0.88 + Math.sin(elapsed * 9.5 + f.phase) * 0.12 + Math.cos(elapsed * 14 + f.phase * 1.7) * 0.06;
        f.flame.scale.set(flick * 0.95, flick * (0.85 + currentLampStrength * 0.2), flick * 0.95);
      }
    }
    for (let i = 0; i < lampLights.length; i++) {
      const pulse = 0.92 + Math.sin(elapsed * 5.2 + i * 1.9) * 0.08;
      lampLights[i].intensity = currentLampStrength * 28 * pulse;
    }
    vimanaUplight.intensity = currentLampStrength * 52;
  }

  return { root, nandiPavilion, setMood, update };
}
