import * as THREE from 'three';

/**
 * Renders 5 glowing 3D beacon pins anchored to exact DXF landmark coordinates.
 * Provides raycast picking and animated pulse/discovered/finale visual states.
 */
export function createHotspotMarkers(clues, anchors) {
  const group = new THREE.Group();
  group.name = 'hotspot-markers';

  const entries = [];
  const pickTargets = [];

  const gemGeo = new THREE.OctahedronGeometry(2.1, 0);
  const ringGeo = new THREE.RingGeometry(2.8, 3.7, 28);
  ringGeo.rotateX(-Math.PI / 2);
  const hitGeo = new THREE.SphereGeometry(5.5, 10, 10);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });

  for (const clue of clues) {
    const base = anchors[clue.anchorKey] || [0, 0, 0];
    const pos = new THREE.Vector3(
      base[0] + clue.offset[0],
      base[1] + clue.offset[1],
      base[2] + clue.offset[2]
    );

    const marker = new THREE.Group();
    marker.position.copy(pos);

    const gemMat = new THREE.MeshStandardMaterial({
      color: 0xffc864,
      emissive: 0xe6952e,
      emissiveIntensity: 1.4,
      roughness: 0.25,
      metalness: 0.65,
    });
    const gem = new THREE.Mesh(gemGeo, gemMat);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffd685,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = -2.2;

    // Subtle vertical light stem
    const stemGeo = new THREE.CylinderGeometry(0.18, 0.18, 4.4, 6);
    const stemMat = new THREE.MeshBasicMaterial({
      color: 0xffd685,
      transparent: true,
      opacity: 0.45,
    });
    const stem = new THREE.Mesh(stemGeo, stemMat);
    stem.position.y = -2.2;

    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.userData.clueId = clue.id;

    marker.add(gem, ring, stem, hitMesh);
    group.add(marker);
    pickTargets.push(hitMesh);

    entries.push({
      clue,
      basePosition: pos,
      marker,
      gem,
      gemMat,
      ring,
      ringMat,
      stemMat,
    });
  }

  const raycaster = new THREE.Raycaster();
  const projVec = new THREE.Vector3();

  function pick(pointerNdc, camera) {
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(pickTargets, false);
    return hits.length > 0 ? hits[0].object.userData.clueId : null;
  }

  function update(elapsedSec, discoveredSet, canOpenTheoryBoard) {
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const discovered = discoveredSet.has(e.clue.id);
      const isFinale = e.clue.id === 'karana-gallery' && canOpenTheoryBoard;

      const phase = elapsedSec * (isFinale ? 3.4 : 2.1) + i * 1.1;
      e.gem.position.y = Math.sin(phase) * (isFinale ? 1.1 : 0.6);
      e.gem.rotation.y = elapsedSec * (isFinale ? 1.6 : 0.85) + i;

      const s = isFinale ? 1.38 + Math.sin(phase) * 0.15 : 1 + Math.sin(phase) * 0.08;
      e.gem.scale.setScalar(s);

      const rs = 1 + ((elapsedSec * 0.8 + i * 0.25) % 1) * (isFinale ? 1.2 : 0.75);
      e.ring.scale.setScalar(rs);
      e.ringMat.opacity = (1 - (rs - 1) / (isFinale ? 1.2 : 0.75)) * (isFinale ? 0.9 : 0.65);

      if (isFinale) {
        e.gemMat.color.setHex(0xffe49c);
        e.gemMat.emissive.setHex(0xffae2b);
        e.gemMat.emissiveIntensity = 2.0;
        e.ringMat.color.setHex(0xffd685);
        e.stemMat.color.setHex(0xffd685);
      } else if (discovered) {
        e.gemMat.color.setHex(0x6bd4b5);
        e.gemMat.emissive.setHex(0x2d9c7d);
        e.gemMat.emissiveIntensity = 0.85;
        e.ringMat.color.setHex(0x57b59a);
        e.stemMat.color.setHex(0x57b59a);
      } else {
        e.gemMat.color.setHex(0xffc864);
        e.gemMat.emissive.setHex(0xe6952e);
        e.gemMat.emissiveIntensity = 1.35;
        e.ringMat.color.setHex(0xffd685);
        e.stemMat.color.setHex(0xffd685);
      }
    }
  }

  function getProjectedPositions(camera, width, height) {
    return entries.map((e) => {
      projVec.copy(e.marker.position);
      projVec.y += 3.0;
      projVec.project(camera);
      const visible = projVec.z >= -1 && projVec.z <= 1 && Math.abs(projVec.x) <= 1.05 && Math.abs(projVec.y) <= 1.05;
      return {
        id: e.clue.id,
        shortLabel: e.clue.shortLabel,
        number: e.clue.number,
        x: (projVec.x * 0.5 + 0.5) * width,
        y: (-projVec.y * 0.5 + 0.5) * height,
        visible,
      };
    });
  }

  function getClueFocus(clueId) {
    const entry = entries.find((e) => e.clue.id === clueId);
    if (!entry) return null;
    const target = entry.basePosition.clone();
    const camPos = target.clone().add(
      new THREE.Vector3(
        entry.clue.cameraOffset[0],
        entry.clue.cameraOffset[1],
        entry.clue.cameraOffset[2]
      )
    );
    return { position: camPos, target };
  }

  return { group, pick, update, getProjectedPositions, getClueFocus };
}
