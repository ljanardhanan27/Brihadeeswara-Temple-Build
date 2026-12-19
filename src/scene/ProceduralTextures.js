import * as THREE from 'three';

function hash2d(x, y, seed = 1) {
  let n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * Generates seamless warm Thanjavur granite block albedo + bump textures.
 */
export function createGraniteTextures() {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  // Warm ochre-granite base
  ctx.fillStyle = '#c49d72';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);

  // Horizontal ashlar courses
  const rows = 8;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 4;
    const colW = size / cols;
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset;
      const y = r * rowH;
      const shade = (hash2d(c + 10, r + 3, 17) - 0.5) * 28;
      const rr = Math.min(255, Math.max(0, 198 + shade));
      const gg = Math.min(255, Math.max(0, 156 + shade * 0.85));
      const bb = Math.min(255, Math.max(0, 112 + shade * 0.65));
      ctx.fillStyle = `rgb(${rr | 0},${gg | 0},${bb | 0})`;
      ctx.fillRect(x + 1, y + 1, colW - 2, rowH - 2);

      const bv = Math.min(255, Math.max(0, 165 + shade * 1.4));
      bCtx.fillStyle = `rgb(${bv | 0},${bv | 0},${bv | 0})`;
      bCtx.fillRect(x + 1, y + 1, colW - 2, rowH - 2);

      // Subtle dark mortar seam
      ctx.strokeStyle = 'rgba(72, 48, 30, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, colW, rowH);

      bCtx.strokeStyle = '#383838';
      bCtx.lineWidth = 2;
      bCtx.strokeRect(x, y, colW, rowH);
    }
  }

  // Subtle vertical monsoon weathering streaks
  for (let i = 0; i < 42; i++) {
    const x = hash2d(i, 2, 9) * size;
    const w = 2 + hash2d(i, 5, 9) * 8;
    const grad = ctx.createLinearGradient(x, 0, x, size);
    grad.addColorStop(0, 'rgba(65, 44, 28, 0.16)');
    grad.addColorStop(0.55, 'rgba(65, 44, 28, 0.04)');
    grad.addColorStop(1, 'rgba(65, 44, 28, 0.14)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, w, size);
  }

  // Fine mineral grain
  for (let i = 0; i < 900; i++) {
    const x = hash2d(i, 11, 3) * size;
    const y = hash2d(i, 17, 5) * size;
    const light = hash2d(i, 23, 7) > 0.5;
    ctx.fillStyle = light ? 'rgba(255, 238, 205, 0.12)' : 'rgba(55, 36, 22, 0.14)';
    ctx.fillRect(x, y, 2, 2);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.repeat.set(2, 2);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);

  return { map, bumpMap };
}

/**
 * Generates warm red-ochre Thanjavur soil + faint stone texture for terrain.
 */
export function createTerrainTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#9c8360';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1600; i++) {
    const x = hash2d(i, 3, 41) * size;
    const y = hash2d(i, 7, 43) * size;
    const r = 1 + hash2d(i, 13, 47) * 5;
    const pick = hash2d(i, 19, 53);
    if (pick < 0.35) ctx.fillStyle = 'rgba(130, 102, 70, 0.18)';
    else if (pick < 0.7) ctx.fillStyle = 'rgba(166, 141, 103, 0.16)';
    else ctx.fillStyle = 'rgba(104, 114, 72, 0.14)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.repeat.set(16, 16);
  return tex;
}

/**
 * Generates courtyard flagstone texture for the temple prakara apron.
 */
export function createCourtyardTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#bfa888';
  ctx.fillRect(0, 0, size, size);

  const n = 8;
  const s = size / n;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const d = (hash2d(x, y, 91) - 0.5) * 20;
      ctx.fillStyle = `rgb(${(192 + d) | 0}, ${(168 + d * 0.9) | 0}, ${(135 + d * 0.8) | 0})`;
      ctx.fillRect(x * s + 1, y * s + 1, s - 2, s - 2);
      ctx.strokeStyle = 'rgba(102, 82, 58, 0.36)';
      ctx.strokeRect(x * s, y * s, s, s);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.repeat.set(18, 12);
  return tex;
}

/**
 * Generates soft ripple normal-like bump texture for moat water animation.
 */
export function createWaterBumpTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 65; i++) {
    const x = hash2d(i, 4, 101) * size;
    const y = hash2d(i, 8, 103) * size;
    const rx = 14 + hash2d(i, 12, 107) * 32;
    const ry = 4 + hash2d(i, 16, 109) * 10;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
    g.addColorStop(0, 'rgba(220,220,220,0.32)');
    g.addColorStop(0.6, 'rgba(90,90,90,0.2)');
    g.addColorStop(1, 'rgba(128,128,128,0)');
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    ctx.translate(-x, -y);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

/**
 * Renders the 11th-c. Chola mineral-pigment dancer fresco (under-layer)
 * onto a provided HTMLCanvasElement.
 */
export function drawCholaFrescoCanvas(canvas) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');

  // Warm aged lime-plaster base with mineral pigment washes
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#4f2419');
  bg.addColorStop(0.5, '#7c3c22');
  bg.addColorStop(1, '#3c1e16');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle fresco aura / mandala behind dancing figure
  const cx = w * 0.5;
  const cy = h * 0.5;
  ctx.strokeStyle = 'rgba(240, 198, 120, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, h * 0.36, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(104, 178, 146, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, h * 0.42, 0, Math.PI * 2);
  ctx.stroke();

  // Lotus flame dots around Prabhamandala
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const x = cx + Math.cos(a) * h * 0.42;
    const y = cy + Math.sin(a) * h * 0.42;
    ctx.fillStyle = '#f2be68';
    ctx.beginPath();
    ctx.arc(x, y, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stylized Chola dancing silhouette (dynamic Karana posture)
  ctx.save();
  ctx.translate(cx, cy + 4);
  ctx.fillStyle = '#e8b366';
  ctx.strokeStyle = '#3d190e';
  ctx.lineWidth = 2;

  // Crown & head
  ctx.beginPath();
  ctx.arc(0, -h * 0.2, h * 0.075, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-h * 0.06, -h * 0.25);
  ctx.lineTo(0, -h * 0.37);
  ctx.lineTo(h * 0.06, -h * 0.25);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Torso
  ctx.beginPath();
  ctx.moveTo(-h * 0.08, -h * 0.11);
  ctx.lineTo(h * 0.08, -h * 0.11);
  ctx.lineTo(h * 0.04, h * 0.05);
  ctx.lineTo(-h * 0.04, h * 0.05);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Raised right arm & flowing left arm
  ctx.strokeStyle = '#e8b366';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-h * 0.07, -h * 0.09);
  ctx.lineTo(-h * 0.22, -h * 0.17);
  ctx.lineTo(-h * 0.29, -h * 0.04);
  ctx.moveTo(h * 0.07, -h * 0.09);
  ctx.lineTo(h * 0.21, -h * 0.14);
  ctx.lineTo(h * 0.27, -h * 0.26);
  ctx.stroke();

  // Legs in Bhujangatrasita / classical Karana stance
  ctx.strokeStyle = '#d98f46';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(-h * 0.03, h * 0.04);
  ctx.lineTo(-h * 0.14, h * 0.19);
  ctx.lineTo(-h * 0.06, h * 0.32);
  ctx.moveTo(h * 0.03, h * 0.04);
  ctx.lineTo(h * 0.16, h * 0.15);
  ctx.lineTo(h * 0.08, h * 0.24);
  ctx.stroke();

  // Malachite sash accents
  ctx.strokeStyle = '#4fb391';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-h * 0.12, h * 0.04);
  ctx.quadraticCurveTo(0, h * 0.14, h * 0.13, h * 0.02);
  ctx.stroke();
  ctx.restore();

  // Delicate age patina cracks
  ctx.strokeStyle = 'rgba(28, 14, 10, 0.34)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 14; i++) {
    let x = hash2d(i, 1, 200) * w;
    let y = hash2d(i, 2, 200) * h;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 4; s++) {
      x += (hash2d(i, s + 3, 210) - 0.5) * 44;
      y += hash2d(i, s + 7, 215) * 28;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Painted Tamil-era ornamental frame line
  ctx.strokeStyle = 'rgba(242, 190, 104, 0.5)';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, w - 16, h - 16);
}

/**
 * Renders the 16th-c. Nayak over-painted decorative fresco (top layer).
 */
export function drawNayakOverlayCanvas(canvas) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');

  // Deep indigo & soot-dulled ochre Nayak plaster layer
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#1e2c44');
  bg.addColorStop(0.55, '#2b3a4f');
  bg.addColorStop(1, '#1c2029');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Horizontal Nayak narrative bands & borders
  const bandColor = '#c97b36';
  ctx.fillStyle = 'rgba(201, 123, 54, 0.25)';
  ctx.fillRect(0, 0, w, 26);
  ctx.fillRect(0, h - 26, w, 26);
  ctx.strokeStyle = bandColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 26); ctx.lineTo(w, 26);
  ctx.moveTo(0, h - 26); ctx.lineTo(w, h - 26);
  ctx.stroke();

  // Repeating stylized lotus medallions (characteristic bold Nayak patterning)
  for (let x = 28; x < w; x += 56) {
    ctx.fillStyle = 'rgba(235, 178, 92, 0.45)';
    ctx.beginPath();
    ctx.arc(x, 13, 5, 0, Math.PI * 2);
    ctx.arc(x, h - 13, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stylized Nayak court arch hiding the Chola dancer beneath
  ctx.strokeStyle = '#df9a4e';
  ctx.lineWidth = 4;
  ctx.strokeRect(w * 0.16, h * 0.2, w * 0.68, h * 0.6);

  ctx.fillStyle = 'rgba(218, 165, 90, 0.16)';
  ctx.fillRect(w * 0.22, h * 0.27, w * 0.56, h * 0.46);

  // Subtle lamp-soot vignette & flaking plaster hint (centered right-biased so half-peel stays crisp)
  ctx.fillStyle = 'rgba(244, 214, 164, 0.8)';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('16th c. Nayak Layer', w * 0.58, h * 0.48);
  ctx.font = '10.5px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(200, 214, 232, 0.78)';
  ctx.fillText('Over soot-darkened 11th c. fresco', w * 0.58, h * 0.56);

  // Smoke smudge speckles
  for (let i = 0; i < 420; i++) {
    const x = hash2d(i, 5, 300) * w;
    const y = hash2d(i, 9, 303) * h;
    ctx.fillStyle = 'rgba(10, 8, 6, 0.18)';
    ctx.fillRect(x, y, 3, 2);
  }
}
