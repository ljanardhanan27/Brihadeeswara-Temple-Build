import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');

export const DEFAULT_ZIP_PATH = path.join(PROJECT_ROOT, 'topoexport-3E0CC5.zip');
export const DEFAULT_DXF_ENTRY = 'topoexport_3D_modeling.dxf';
export const DEFAULT_OUTPUT_PATH = path.join(PROJECT_ROOT, 'public', 'data', 'temple-scene.json');

/**
 * Pure-Node ZIP entry extractor using Central Directory + node:zlib.
 * Throws loudly if archive or target entry is missing or corrupt.
 */
export function extractZipEntry(zipBuffer, entryName) {
  if (!Buffer.isBuffer(zipBuffer) || zipBuffer.length < 22) {
    throw new Error(`Invalid or empty ZIP buffer while reading "${entryName}".`);
  }

  // Locate End of Central Directory (EOCD) signature 0x06054b50 from end
  let eocdOffset = -1;
  const searchStart = Math.max(0, zipBuffer.length - 65557);
  for (let i = zipBuffer.length - 22; i >= searchStart; i--) {
    if (zipBuffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error(`ZIP end-of-central-directory record not found while looking for "${entryName}".`);
  }

  const totalEntries = zipBuffer.readUInt16LE(eocdOffset + 10);
  const cdOffset = zipBuffer.readUInt32LE(eocdOffset + 16);
  let pos = cdOffset;

  for (let i = 0; i < totalEntries; i++) {
    if (pos + 46 > zipBuffer.length || zipBuffer.readUInt32LE(pos) !== 0x02014b50) {
      throw new Error(`Corrupt ZIP central directory entry at index ${i}.`);
    }
    const method = zipBuffer.readUInt16LE(pos + 10);
    const compressedSize = zipBuffer.readUInt32LE(pos + 20);
    const fileNameLen = zipBuffer.readUInt16LE(pos + 28);
    const extraLen = zipBuffer.readUInt16LE(pos + 30);
    const commentLen = zipBuffer.readUInt16LE(pos + 32);
    const localHeaderOffset = zipBuffer.readUInt32LE(pos + 42);
    const name = zipBuffer.subarray(pos + 46, pos + 46 + fileNameLen).toString('utf8');

    if (name === entryName || path.posix.basename(name) === entryName) {
      if (localHeaderOffset + 30 > zipBuffer.length || zipBuffer.readUInt32LE(localHeaderOffset) !== 0x04034b50) {
        throw new Error(`Corrupt local file header for "${entryName}".`);
      }
      const localNameLen = zipBuffer.readUInt16LE(localHeaderOffset + 26);
      const localExtraLen = zipBuffer.readUInt16LE(localHeaderOffset + 28);
      const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
      const compressed = zipBuffer.subarray(dataStart, dataStart + compressedSize);
      if (method === 0) return Buffer.from(compressed);
      if (method === 8) return zlib.inflateRawSync(compressed);
      throw new Error(`Unsupported ZIP compression method ${method} for "${entryName}".`);
    }

    pos += 46 + fileNameLen + extraLen + commentLen;
  }

  throw new Error(`Entry "${entryName}" not found inside ZIP archive.`);
}

export function triangulateFace(indices) {
  if (!indices || indices.length < 3) return [];
  const out = [];
  for (let i = 1; i < indices.length - 1; i++) {
    out.push(indices[0], indices[i], indices[i + 1]);
  }
  return out;
}

function readDxfValue(buf, state, code) {
  const { len } = state;
  if (
    (code >= 0 && code <= 9) ||
    (code >= 100 && code <= 109) ||
    (code >= 300 && code <= 309) ||
    (code >= 320 && code <= 369) ||
    (code >= 390 && code <= 399) ||
    (code >= 410 && code <= 419) ||
    (code >= 430 && code <= 439) ||
    (code >= 470 && code <= 479) ||
    (code >= 480 && code <= 481) ||
    code === 999 ||
    (code >= 1000 && code <= 1009)
  ) {
    let end = state.pos;
    while (end < len && buf[end] !== 0) end++;
    const str = buf.subarray(state.pos, end).toString('utf8');
    state.pos = end + 1;
    return str;
  }
  if ((code >= 310 && code <= 319) || code === 1004) {
    const n = buf.readUInt8(state.pos);
    state.pos += 1 + n;
    return null;
  }
  if (
    (code >= 10 && code <= 59) ||
    (code >= 110 && code <= 149) ||
    (code >= 210 && code <= 239) ||
    (code >= 460 && code <= 469) ||
    (code >= 1010 && code <= 1059)
  ) {
    const v = buf.readDoubleLE(state.pos);
    state.pos += 8;
    return v;
  }
  if (
    (code >= 60 && code <= 79) ||
    (code >= 170 && code <= 179) ||
    (code >= 270 && code <= 289) ||
    (code >= 370 && code <= 389) ||
    (code >= 400 && code <= 409) ||
    (code >= 1060 && code <= 1070)
  ) {
    const v = buf.readInt16LE(state.pos);
    state.pos += 2;
    return v;
  }
  if (
    (code >= 90 && code <= 99) ||
    (code >= 420 && code <= 429) ||
    (code >= 440 && code <= 459) ||
    code === 1071
  ) {
    const v = buf.readInt32LE(state.pos);
    state.pos += 4;
    return v;
  }
  if (code >= 160 && code <= 169) {
    state.pos += 8;
    return 0;
  }
  if (code >= 290 && code <= 299) {
    const v = buf.readUInt8(state.pos);
    state.pos += 1;
    return v;
  }
  throw new Error(`Unsupported binary DXF group code ${code} at byte offset ${state.pos}.`);
}

function finalizeMesh(records) {
  let layer = null;
  const xs = [];
  const ys = [];
  const zs = [];
  let vertRemaining = 0;
  let faceIntsRemaining = 0;
  let seenVertCount = false;
  const rawFaceInts = [];

  for (let i = 1; i < records.length; i++) {
    const [code, val] = records[i];
    if (code === 8) {
      layer = val;
    } else if (code === 92 && !seenVertCount) {
      seenVertCount = true;
      vertRemaining = val;
    } else if (vertRemaining > 0) {
      if (code === 10) xs.push(val);
      else if (code === 20) ys.push(val);
      else if (code === 30) {
        zs.push(val);
        vertRemaining--;
      }
    } else if (seenVertCount && vertRemaining === 0 && code === 93 && faceIntsRemaining === 0 && rawFaceInts.length === 0) {
      faceIntsRemaining = val;
    } else if (faceIntsRemaining > 0 && code === 90) {
      rawFaceInts.push(val);
      faceIntsRemaining--;
    }
  }

  const indices = [];
  let p = 0;
  while (p < rawFaceInts.length) {
    const n = rawFaceInts[p++];
    if (n < 3 || p + n > rawFaceInts.length) break;
    const face = rawFaceInts.slice(p, p + n);
    p += n;
    const tris = triangulateFace(face);
    for (let t = 0; t < tris.length; t++) indices.push(tris[t]);
  }

  return { layer, xs, ys, zs, indices };
}

function computeBbox(xs, ys, zs) {
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < xs.length; i++) {
    if (xs[i] < minX) minX = xs[i];
    if (xs[i] > maxX) maxX = xs[i];
    if (ys[i] < minY) minY = ys[i];
    if (ys[i] > maxY) maxY = ys[i];
    if (zs[i] < minZ) minZ = zs[i];
    if (zs[i] > maxZ) maxZ = zs[i];
  }
  return {
    minX, maxX, minY, maxY, minZ, maxZ,
    cx: (minX + maxX) / 2,
    cy: (minY + maxY) / 2,
    w: maxX - minX,
    d: maxY - minY,
    h: maxZ - minZ,
  };
}

/**
 * Parses AutoCAD Binary DXF (AC1024) buffer into categorized layers and tree block specs.
 */
export function parseBinaryDxf(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 22) {
    throw new Error('Invalid DXF buffer.');
  }
  const sig = buf.subarray(0, 22).toString('ascii');
  if (!sig.startsWith('AutoCAD Binary DXF')) {
    throw new Error(`Expected AutoCAD Binary DXF header, got: ${sig.trim()}`);
  }

  const state = { pos: 22, len: buf.length };
  let section = null;
  let currentBlockName = null;
  let blockStats = null;
  const blocks = {};

  let entityRecs = null;
  const terrainMeshes = [];
  const buildings = [];
  const roofs = [];
  const roads = [];
  const waterways = [];
  const greenSpaces = [];
  const trees = [];

  const flushEntity = () => {
    if (!entityRecs || !entityRecs.length) return;
    const type = entityRecs[0][1];
    if (section === 'BLOCKS') {
      if (type === 'BLOCK') {
        const nameRec = entityRecs.find(([c]) => c === 2);
        currentBlockName = nameRec ? nameRec[1] : null;
        blockStats = currentBlockName
          ? { maxZ: -Infinity, minZ: Infinity, maxR: 0 }
          : null;
      } else if (type === 'ENDBLK') {
        if (currentBlockName && blockStats) {
          blocks[currentBlockName] = {
            height: Number.isFinite(blockStats.maxZ - blockStats.minZ) && blockStats.maxZ > blockStats.minZ
              ? blockStats.maxZ - blockStats.minZ
              : 10,
            radius: blockStats.maxR > 0.2 ? blockStats.maxR : 3.2,
          };
        }
        currentBlockName = null;
        blockStats = null;
      } else if (blockStats) {
        let lastX = null;
        let lastY = null;
        for (let i = 1; i < entityRecs.length; i++) {
          const [c, v] = entityRecs[i];
          if (c === 10 || c === 11) lastX = v;
          else if (c === 20 || c === 21) {
            lastY = v;
            if (lastX !== null) {
              const r = Math.hypot(lastX, lastY);
              if (r > blockStats.maxR && r < 40) blockStats.maxR = r;
            }
          } else if (c === 30 || c === 31) {
            if (v < blockStats.minZ) blockStats.minZ = v;
            if (v > blockStats.maxZ && v < 80) blockStats.maxZ = v;
          }
        }
      }
      entityRecs = null;
      return;
    }

    if (section !== 'ENTITIES') {
      entityRecs = null;
      return;
    }

    if (type === 'MESH') {
      const m = finalizeMesh(entityRecs);
      if (m.xs.length >= 3 && m.indices.length >= 3) {
        const bbox = computeBbox(m.xs, m.ys, m.zs);
        const item = { layer: m.layer, xs: m.xs, ys: m.ys, zs: m.zs, indices: m.indices, bbox };
        if (m.layer === 'TPX_TERRAIN_TERRAIN_MESH') terrainMeshes.push(item);
        else if (m.layer === 'TPX_BUILDINGS') buildings.push(item);
        else if (m.layer === 'TPX_ROOFS') roofs.push(item);
        else if (m.layer === 'TPX_ROADS_HATCH') roads.push(item);
        else if (m.layer === 'TPX_WATERWAYS_HATCH') waterways.push(item);
        else if (m.layer === 'TPX_VEGETATION_GREEN_SPACES_HATCH') greenSpaces.push(item);
      }
    } else if (type === 'INSERT') {
      let layer = null;
      let blockName = null;
      let x = 0, y = 0, z = 0;
      let sx = 1, sz = 1;
      for (let i = 1; i < entityRecs.length; i++) {
        const [c, v] = entityRecs[i];
        if (c === 8) layer = v;
        else if (c === 2) blockName = v;
        else if (c === 10) x = v;
        else if (c === 20) y = v;
        else if (c === 30) z = v;
        else if (c === 41) sx = Math.abs(v) || 1;
        else if (c === 43) sz = Math.abs(v) || 1;
      }
      if (layer === 'TPX_VEGETATION_TREES_INDIVIDUAL') {
        trees.push({ blockName, x, y, z, sx, sz });
      }
    }

    entityRecs = null;
  };

  while (state.pos < state.len - 1) {
    const code = buf.readInt16LE(state.pos);
    state.pos += 2;
    const val = readDxfValue(buf, state, code);

    if (code === 0 && val === 'SECTION') {
      flushEntity();
      const c2 = buf.readInt16LE(state.pos);
      state.pos += 2;
      section = readDxfValue(buf, state, c2);
      continue;
    }
    if (code === 0 && val === 'ENDSEC') {
      flushEntity();
      section = null;
      continue;
    }
    if (code === 0 && val === 'EOF') {
      flushEntity();
      break;
    }
    if (code === 0) {
      flushEntity();
      entityRecs = [[code, val]];
    } else if (entityRecs) {
      entityRecs.push([code, val]);
    }
  }

  return {
    blocks,
    terrain: terrainMeshes[0] ?? null,
    terrainMeshes,
    buildings,
    roofs,
    roads,
    waterways,
    greenSpaces,
    trees,
  };
}

/**
 * Assigns a historical dynasty era tag to a building/roof bbox (in DXF meters).
 */
export function tagBuildingEra(bbox) {
  const { cx, cy, w, d, h, minZ } = bbox;

  // Distance to Sri Vimana center (263, 228)
  const dVimana = Math.hypot(cx - 263, cy - 228);
  // Distance to Maha Mandapa center (306, 242)
  const dMaha = Math.hypot(cx - 306, cy - 242);
  // Distance to Nandi Mandapam center (375, 269)
  const dNandi = Math.hypot(cx - 375, cy - 269);
  // Distance to Eastern Gopuram center (497, 314)
  const dGopuram = Math.hypot(cx - 497, cy - 314);

  // Sri Vimana core tower + tiers + attached sanctum structures
  if (dVimana < 42 && (h >= 12 || minZ >= 72)) return 'chola-1010';
  // Maha Mandapa
  if (dMaha < 32 && w >= 20) return 'chola-1010';
  // Prakara outer cloister wall (269 x 195 m)
  if (w >= 180 && d >= 130) return 'chola-1010';
  // Inner Chola Keralantakan Gopuram core (18-26 m tall)
  if (dGopuram < 26 && (h >= 7 || minZ >= 70)) return 'chola-1010';

  // Pandya 13th c. Brihanayaki Amman shrine (northwest inside temple enclosure)
  if (cx >= 225 && cx <= 315 && cy >= 280 && cy <= 355) return 'pandya-1250';

  // Nayak 16th-17th c. Nandi Mandapam + Subrahmanya shrine (SW courtyard)
  if (dNandi < 26) return 'nayak-1600';
  if (cx >= 200 && cx <= 275 && cy >= 155 && cy <= 212) return 'nayak-1600';

  // Maratha 18th-19th c. outer eastern gateway bastion & courtyard mandapas
  if (cx >= 475 && cx <= 548 && cy >= 260 && cy <= 355) return 'maratha-1800';
  if (cx >= 330 && cx <= 465 && cy >= 155 && cy <= 335 && Math.hypot(cx - 320, cy - 250) < 155) {
    return 'maratha-1800';
  }

  // Remaining surrounding Thanjavur urban fabric
  return 'modern-asi';
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function convertMeshToThree(item, originX, originY, baseZ) {
  const positions = new Array(item.xs.length * 3);
  for (let i = 0; i < item.xs.length; i++) {
    positions[i * 3] = round2(item.xs[i] - originX);
    positions[i * 3 + 1] = round2(item.zs[i] - baseZ);
    positions[i * 3 + 2] = round2(-(item.ys[i] - originY));
  }
  return {
    positions,
    indices: item.indices,
  };
}

function mergeGroup(meshes) {
  const positions = [];
  const indices = [];
  let offset = 0;
  for (const m of meshes) {
    for (let i = 0; i < m.positions.length; i++) positions.push(m.positions[i]);
    for (let i = 0; i < m.indices.length; i++) indices.push(m.indices[i] + offset);
    offset += m.positions.length / 3;
  }
  return { positions, indices };
}

function toThreePoint(dxfX, dxfY, dxfZ, originX, originY, baseZ) {
  return [round2(dxfX - originX), round2(dxfZ - baseZ), round2(-(dxfY - originY))];
}

function isTempleHeroBlock(bbox) {
  const dVimana = Math.hypot(bbox.cx - 263, bbox.cy - 228);
  const dGopuram = Math.hypot(bbox.cx - 497, bbox.cy - 314);
  if (dVimana < 28 && bbox.h >= 20) return true;
  if (dGopuram < 22 && (bbox.h >= 12 || bbox.minZ >= 72)) return true;
  return false;
}

export function buildSceneDataFromZip(zipPath = DEFAULT_ZIP_PATH, entryName = DEFAULT_DXF_ENTRY) {
  if (!fs.existsSync(zipPath)) {
    throw new Error(`DXF archive not found at "${zipPath}".`);
  }
  const zipBuf = fs.readFileSync(zipPath);
  const dxfBuf = extractZipEntry(zipBuf, entryName);
  const parsed = parseBinaryDxf(dxfBuf);

  if (!parsed.terrain) {
    throw new Error('Parsed DXF is missing TPX_TERRAIN_TERRAIN_MESH.');
  }

  // Center scene on the outer temple complex enclosure (320, 250) with courtyard floor at Z=59.0m
  const originX = 320;
  const originY = 250;
  const baseZ = 59.0;

  const terrain = convertMeshToThree(parsed.terrain, originX, originY, baseZ);

  const eraIds = ['chola-1010', 'pandya-1250', 'nayak-1600', 'maratha-1800', 'modern-asi'];
  const buildingsByEra = Object.fromEntries(eraIds.map((e) => [e, []]));
  const roofsByEra = Object.fromEntries(eraIds.map((e) => [e, []]));
  const buildingCounts = Object.fromEntries(eraIds.map((e) => [e, 0]));

  for (const b of parsed.buildings) {
    const era = tagBuildingEra(b.bbox);
    buildingCounts[era]++;
    if (isTempleHeroBlock(b.bbox)) {
      // Keep base geometry in era mesh too as subtle foundation backing for non-hero parts
      if (b.bbox.h < 22 && b.bbox.minZ < 72) {
        buildingsByEra[era].push(convertMeshToThree(b, originX, originY, baseZ));
      }
      continue;
    }
    buildingsByEra[era].push(convertMeshToThree(b, originX, originY, baseZ));
  }

  for (const r of parsed.roofs) {
    const era = tagBuildingEra(r.bbox);
    if (isTempleHeroBlock(r.bbox)) continue;
    roofsByEra[era].push(convertMeshToThree(r, originX, originY, baseZ));
  }

  const mergedBuildings = {};
  const mergedRoofs = {};
  for (const era of eraIds) {
    mergedBuildings[era] = mergeGroup(buildingsByEra[era]);
    mergedRoofs[era] = mergeGroup(roofsByEra[era]);
  }

  const roads = mergeGroup(parsed.roads.map((m) => convertMeshToThree(m, originX, originY, baseZ)));
  const waterways = mergeGroup(parsed.waterways.map((m) => convertMeshToThree(m, originX, originY, baseZ)));
  const greenSpaces = mergeGroup(parsed.greenSpaces.map((m) => convertMeshToThree(m, originX, originY, baseZ)));

  // Deterministic tree sizing from block definitions or fallback height profile
  const trees = parsed.trees.map((t, idx) => {
    const blk = parsed.blocks[t.blockName];
    const pseudo = ((idx * 9301 + 49297) % 233280) / 233280;
    const height = blk ? Math.min(18, Math.max(5.5, blk.height * t.sz)) : 7.5 + pseudo * 7.5;
    const radius = blk ? Math.min(7.5, Math.max(2.2, blk.radius * t.sx)) : 2.8 + pseudo * 2.6;
    const [x, y, z] = toThreePoint(t.x, t.y, t.z, originX, originY, baseZ);
    // Tag trees near temple/moat as historic sacred groves so 1010 CE still looks lush
    const distComplex = Math.hypot(t.x - 320, t.y - 250);
    const keepInChola = distComplex > 140 && distComplex < 260 ? (idx % 3 === 0 ? 1 : 0) : distComplex >= 260 ? (idx % 2 === 0 ? 1 : 0) : (idx % 4 === 0 ? 1 : 0);
    return [x, y, z, round2(height), round2(radius), keepInChola];
  });

  // Compute real-world east-west axis from Vimana (263, 228) -> Gopuram (497, 314)
  const axisAngleRad = Math.atan2(-(314 - 228), 497 - 263); // Three.js X-Z plane angle

  const anchors = {
    vimana: toThreePoint(263, 228, 59.1, originX, originY, baseZ),
    mahaMandapa: toThreePoint(306, 242, 59.1, originX, originY, baseZ),
    nandiMandapa: toThreePoint(375, 269, 59.1, originX, originY, baseZ),
    gopuram: toThreePoint(497, 314, 59.3, originX, originY, baseZ),
    prakara: toThreePoint(320, 250, 59.0, originX, originY, baseZ),
    ammanShrine: toThreePoint(270, 315, 59.1, originX, originY, baseZ),
    subrahmanyaShrine: toThreePoint(238, 185, 59.1, originX, originY, baseZ),
    unfinishedBlock: toThreePoint(466, 294, 59.2, originX, originY, baseZ),
    moatWest: toThreePoint(167, 456, 56.5, originX, originY, baseZ),
    axisAngleRad: Math.round(axisAngleRad * 10000) / 10000,
    vimanaHeight: 66.0,
    gopuramHeight: 26.0,
  };

  return {
    meta: {
      source: path.basename(zipPath),
      entry: entryName,
      originDxf: [originX, originY, baseZ],
      counts: {
        terrainVerts: terrain.positions.length / 3,
        buildings: parsed.buildings.length,
        roofs: parsed.roofs.length,
        roads: parsed.roads.length,
        waterways: parsed.waterways.length,
        greenSpaces: parsed.greenSpaces.length,
        trees: trees.length,
        byEra: buildingCounts,
      },
    },
    bounds: {
      minX: round2(parsed.terrain.bbox.minX - originX),
      maxX: round2(parsed.terrain.bbox.maxX - originX),
      minY: round2(parsed.terrain.bbox.minZ - baseZ),
      maxY: round2(parsed.terrain.bbox.maxZ - baseZ),
      minZ: round2(-(parsed.terrain.bbox.maxY - originY)),
      maxZ: round2(-(parsed.terrain.bbox.minY - originY)),
    },
    anchors,
    terrain,
    buildingsByEra: mergedBuildings,
    roofsByEra: mergedRoofs,
    roads,
    waterways,
    greenSpaces,
    trees,
  };
}

// Run as CLI if executed directly
const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const data = buildSceneDataFromZip();
  fs.mkdirSync(path.dirname(DEFAULT_OUTPUT_PATH), { recursive: true });
  const json = JSON.stringify(data);
  fs.writeFileSync(DEFAULT_OUTPUT_PATH, json, 'utf8');
  const kb = (Buffer.byteLength(json, 'utf8') / 1024).toFixed(1);
  console.log(`Built ${DEFAULT_OUTPUT_PATH} (${kb} KB)`);
  console.log('Counts:', JSON.stringify(data.meta.counts));
}
