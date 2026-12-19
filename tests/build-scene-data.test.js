import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import {
  DEFAULT_DXF_ENTRY,
  DEFAULT_ZIP_PATH,
  buildSceneDataFromZip,
  extractZipEntry,
  parseBinaryDxf,
  tagBuildingEra,
  triangulateFace,
} from '../scripts/build-scene-data.mjs';

describe('build-scene-data binary DXF pipeline', () => {
  it('throws a clear error when zip archive or entry is missing', () => {
    expect(() => extractZipEntry(Buffer.alloc(10), 'missing.dxf')).toThrow(/Invalid or empty ZIP/i);
    const zipBuf = fs.readFileSync(DEFAULT_ZIP_PATH);
    expect(() => extractZipEntry(zipBuf, 'does-not-exist.dxf')).toThrow(/not found/i);
  });

  it('fan-triangulates quads and n-gons', () => {
    expect(triangulateFace([0, 1, 2])).toEqual([0, 1, 2]);
    expect(triangulateFace([0, 1, 2, 3])).toEqual([0, 1, 2, 0, 2, 3]);
    expect(triangulateFace([1, 2])).toEqual([]);
  });

  it('parses binary DXF entities from topoexport-3E0CC5.zip', () => {
    const zipBuf = fs.readFileSync(DEFAULT_ZIP_PATH);
    const dxfBuf = extractZipEntry(zipBuf, DEFAULT_DXF_ENTRY);
    const parsed = parseBinaryDxf(dxfBuf);

    expect(parsed.terrain).not.toBeNull();
    expect(parsed.terrain.xs.length).toBeGreaterThan(1000);
    expect(parsed.buildings.length).toBeGreaterThanOrEqual(500);
    expect(parsed.roofs.length).toBeGreaterThanOrEqual(1000);
    expect(parsed.waterways.length).toBeGreaterThanOrEqual(8);
    expect(parsed.roads.length).toBeGreaterThanOrEqual(70);
    expect(parsed.trees.length).toBeGreaterThanOrEqual(700);
  });

  it('tags landmarks into their historically accurate dynasty eras', () => {
    // Sri Vimana (60m)
    expect(tagBuildingEra({ cx: 263, cy: 228, w: 20, d: 20, h: 60, minZ: 59 })).toBe('chola-1010');
    // Nandi Mandapam
    expect(tagBuildingEra({ cx: 375, cy: 269, w: 16, d: 16, h: 8, minZ: 59 })).toBe('nayak-1600');
    // Outer modern Thanjavur house
    expect(tagBuildingEra({ cx: 88, cy: 620, w: 14, d: 12, h: 6, minZ: 56 })).toBe('modern-asi');
  });

  it('produces compact normalized Y-up scene data centered on the temple complex', () => {
    const data = buildSceneDataFromZip();
    expect(data.meta.counts.buildings).toBeGreaterThanOrEqual(500);
    expect(data.meta.counts.trees).toBeGreaterThanOrEqual(700);
    expect(data.anchors.vimanaHeight).toBe(66);
    expect(Math.abs(data.anchors.prakara[0])).toBeLessThan(1);
    expect(Math.abs(data.anchors.prakara[2])).toBeLessThan(1);
    const payloadBytes = Buffer.byteLength(JSON.stringify(data), 'utf8');
    expect(payloadBytes).toBeLessThan(2_200_000);
  });
});
