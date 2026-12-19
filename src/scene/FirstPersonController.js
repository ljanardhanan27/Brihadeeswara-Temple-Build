import * as THREE from 'three';

export const EYE_HEIGHT = 1.75;

/**
 * Accessible First-Person Courtyard Walk controller (no PointerLock trap).
 * Supports click-drag mouse/touch look, WASD/Arrow movement, optional mobile
 * virtual step input, click-to-walk smooth glide, gentle head-bob, and soft
 * collision keep-outs around the Sri Vimana sanctum core and Nandi pedestal.
 */
export function createFirstPersonController({ camera, anchors, scene }) {
  const axisYaw = -anchors.axisAngleRad;
  const vimanaCenter = new THREE.Vector3(anchors.vimana[0], 0, anchors.vimana[2]);
  const nandiCenter = new THREE.Vector3(anchors.nandiMandapa[0], 0, anchors.nandiMandapa[2]);

  const state = {
    active: false,
    yaw: 0,
    pitch: 0.24, // Slight upward awe angle toward the 66 m Vimana
    dragging: false,
    lastX: 0,
    lastY: 0,
    bobPhase: 0,
    pos: new THREE.Vector3(0, EYE_HEIGHT, 0),
    mobileFwd: 0,
    mobileRight: 0,
    walkTween: null,
  };

  // Golden ground teleport ripple marker
  const rippleGeo = new THREE.RingGeometry(0.6, 1.1, 32);
  rippleGeo.rotateX(-Math.PI / 2);
  const rippleMat = new THREE.MeshBasicMaterial({
    color: 0xffd685,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const rippleMesh = new THREE.Mesh(rippleGeo, rippleMat);
  rippleMesh.position.y = 0.55;
  scene.add(rippleMesh);
  let rippleAge = 99;

  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const fwd = new THREE.Vector3();
  const right = new THREE.Vector3();
  const move = new THREE.Vector3();

  function lookAtPoint(fromPos, targetPos) {
    const dir = new THREE.Vector3().subVectors(targetPos, fromPos);
    const flatDist = Math.max(0.001, Math.hypot(dir.x, dir.z));
    // Three.js default camera faces -Z at yaw=0
    state.yaw = Math.atan2(-dir.x, -dir.z);
    state.pitch = THREE.MathUtils.clamp(Math.atan2(dir.y, flatDist), -0.62, 1.24);
  }

  function applyCamera(bobOffset = 0) {
    camera.position.set(state.pos.x, state.pos.y + bobOffset, state.pos.z);
    euler.set(state.pitch, state.yaw, 0, 'YXZ');
    camera.quaternion.setFromEuler(euler);
  }

  function clampCollisions(p) {
    // Keep within outer site grounds
    p.x = THREE.MathUtils.clamp(p.x, -220, 240);
    p.z = THREE.MathUtils.clamp(p.z, -240, 220);

    // Keep out of solid Sri Vimana sanctum core (radius ~21m)
    const dvx = p.x - vimanaCenter.x;
    const dvz = p.z - vimanaCenter.z;
    const dVimana = Math.hypot(dvx, dvz);
    const minVimana = 22.5;
    if (dVimana < minVimana && dVimana > 0.001) {
      const k = minVimana / dVimana;
      p.x = vimanaCenter.x + dvx * k;
      p.z = vimanaCenter.z + dvz * k;
    }

    // Keep slightly clear of solid Nandi pedestal center
    const dnx = p.x - nandiCenter.x;
    const dnz = p.z - nandiCenter.z;
    const dNandi = Math.hypot(dnx, dnz);
    const minNandi = 5.4;
    if (dNandi < minNandi && dNandi > 0.001) {
      const k = minNandi / dNandi;
      p.x = nandiCenter.x + dnx * k;
      p.z = nandiCenter.z + dnz * k;
    }

    // Keep player grounded at human eye height (or elevated if a guided stop sets higher eyeY)
    p.y = Math.max(EYE_HEIGHT, p.y);
  }

  function activate(startPos, targetPos) {
    state.active = true;
    state.walkTween = null;
    state.pos.copy(startPos);
    clampCollisions(state.pos);
    lookAtPoint(state.pos, targetPos);
    applyCamera(0);
  }

  function deactivate() {
    state.active = false;
    state.dragging = false;
    state.walkTween = null;
    state.mobileFwd = 0;
    state.mobileRight = 0;
  }

  function walkTo(targetPos, lookTarget = null, durationSec = 1.2) {
    const end = targetPos.clone();
    end.y = targetPos.y;
    clampCollisions(end);
    rippleMesh.position.set(end.x, 0.56, end.z);
    rippleAge = 0;

    const startYaw = state.yaw;
    const startPitch = state.pitch;
    let endYaw = startYaw;
    let endPitch = startPitch;
    if (lookTarget) {
      const dir = new THREE.Vector3().subVectors(lookTarget, end);
      const flatDist = Math.max(0.001, Math.hypot(dir.x, dir.z));
      endYaw = Math.atan2(-dir.x, -dir.z);
      endPitch = THREE.MathUtils.clamp(Math.atan2(dir.y, flatDist), -0.62, 1.24);
    }

    // Shortest angular delta for smooth turn
    let dYaw = endYaw - startYaw;
    while (dYaw > Math.PI) dYaw -= Math.PI * 2;
    while (dYaw < -Math.PI) dYaw += Math.PI * 2;

    state.walkTween = {
      startPos: state.pos.clone(),
      endPos: end,
      startYaw,
      dYaw,
      startPitch,
      endPitch,
      elapsed: 0,
      duration: Math.max(0.35, durationSec),
    };
  }

  function handlePointerDown(clientX, clientY) {
    if (!state.active) return;
    state.dragging = true;
    state.lastX = clientX;
    state.lastY = clientY;
  }

  function handlePointerMove(clientX, clientY) {
    if (!state.active || !state.dragging) return;
    const dx = clientX - state.lastX;
    const dy = clientY - state.lastY;
    state.lastX = clientX;
    state.lastY = clientY;
    state.walkTween = null;

    const sensitivity = 0.0042;
    state.yaw -= dx * sensitivity;
    state.pitch = THREE.MathUtils.clamp(state.pitch + dy * sensitivity, -0.62, 1.24);
  }

  function handlePointerUp() {
    state.dragging = false;
  }

  function setMobileInput(fwdAmount, rightAmount) {
    state.mobileFwd = fwdAmount;
    state.mobileRight = rightAmount;
  }

  function update(dt, pressedKeys) {
    // Animate teleport ripple
    if (rippleAge < 1.1) {
      rippleAge += dt;
      const t = Math.min(1, rippleAge / 1.1);
      rippleMesh.scale.setScalar(0.8 + t * 2.8);
      rippleMat.opacity = (1 - t) * 0.72;
    } else if (rippleMat.opacity > 0) {
      rippleMat.opacity = 0;
    }

    if (!state.active) return;

    let moving = false;

    if (state.walkTween) {
      state.walkTween.elapsed += dt;
      const u = Math.min(1, state.walkTween.elapsed / state.walkTween.duration);
      const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      state.pos.lerpVectors(state.walkTween.startPos, state.walkTween.endPos, ease);
      state.yaw = state.walkTween.startYaw + state.walkTween.dYaw * ease;
      state.pitch = THREE.MathUtils.lerp(state.walkTween.startPitch, state.walkTween.endPitch, ease);
      moving = u < 0.96 && state.pos.y < 4;
      if (u >= 1) state.walkTween = null;
    }

    // Keyboard & mobile movement
    let inputFwd = state.mobileFwd;
    let inputRight = state.mobileRight;
    if (pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp')) inputFwd += 1;
    if (pressedKeys.has('KeyS') || pressedKeys.has('ArrowDown')) inputFwd -= 1;
    if (pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight')) inputRight += 1;
    if (pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft')) inputRight -= 1;

    if (Math.abs(inputFwd) > 0.01 || Math.abs(inputRight) > 0.01) {
      state.walkTween = null;
      // Flatten forward vector along ground
      fwd.set(-Math.sin(state.yaw), 0, -Math.cos(state.yaw));
      right.set(Math.cos(state.yaw), 0, -Math.sin(state.yaw));
      move.set(0, 0, 0).addScaledVector(fwd, inputFwd).addScaledVector(right, inputRight);
      const speed = pressedKeys.has('ShiftLeft') || pressedKeys.has('ShiftRight') ? 13.0 : 6.8;
      if (move.lengthSq() > 1) move.normalize();
      state.pos.addScaledVector(move, speed * dt);
      // Gradually settle down to human eye height when manually walking
      state.pos.y = THREE.MathUtils.lerp(state.pos.y, EYE_HEIGHT, dt * 3.5);
      clampCollisions(state.pos);
      moving = true;
    }

    let bobOffset = 0;
    if (moving) {
      state.bobPhase += dt * 7.5;
      bobOffset = Math.sin(state.bobPhase) * 0.055;
    }

    applyCamera(bobOffset);
  }

  return {
    activate,
    deactivate,
    walkTo,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    setMobileInput,
    update,
    isActive: () => state.active,
    getPosition: () => state.pos.clone(),
    getLookTarget: () => {
      const dir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(state.pitch, state.yaw, 0, 'YXZ'));
      return state.pos.clone().addScaledVector(dir, 40);
    },
    axisYaw,
  };
}
