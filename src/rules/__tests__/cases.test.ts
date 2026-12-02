import { describe, expect, it } from 'vitest';
import raw from '../../engine/__tests__/cases.json';
import { parseCases } from '../casesSchema';

describe('golden cases file', () => {
  const file = parseCases(raw);

  it('has Cases A to E', () => {
    const ids = file.golden.map((c) => c.id);
    for (const id of ['A', 'B', 'C-height', 'C-area', 'D-no-station', 'D-station', 'E']) {
      expect(ids).toContain(id);
    }
  });

  it('Case D has the station variant with opposite results', () => {
    const d0 = file.golden.find((c) => c.id === 'D-no-station')!;
    const d1 = file.golden.find((c) => c.id === 'D-station')!;
    expect(d0.expected['check.Z10-USE-OFFICE']).toBe('fail');
    expect(d1.expected['check.Z10-USE-OFFICE']).toBe('pass');
  });

  it('covers both sides of every threshold in EDGE-CASES section 1', () => {
    const tags = new Set(file.thresholds.map((t) => t.tag));
    for (const tag of [
      'height-23', 'overrun', 'area-10000', 'area-30000', 'cl41-bands', 'two-storey-switch',
      'frontage-12', 'road-10', 'office-10000', 'station-500', 'hotel-80', 'roof-deck',
      'open-space-class-switch', 'planted-vs-parking', 'basement', 'bma55-15m', 'parking-2000', 'eia',
    ]) {
      expect(tags, tag).toContain(tag);
    }
  });

  it('threshold pairs are really on both sides (at least two cases per tag)', () => {
    const count: Record<string, number> = {};
    for (const t of file.thresholds) count[t.tag] = (count[t.tag] ?? 0) + 1;
    for (const [tag, n] of Object.entries(count)) expect(n, tag).toBeGreaterThanOrEqual(2);
  });

  it('every golden plot ring is counter-clockwise with no repeated closing point', () => {
    for (const c of file.golden) {
      const r = c.input.plot;
      let a = 0;
      for (let i = 0; i < r.length; i++) {
        const [x1, y1] = r[i]; const [x2, y2] = r[(i + 1) % r.length];
        a += x1 * y2 - x2 * y1;
      }
      expect(a, c.id).toBeGreaterThan(0);
      expect(r[0]).not.toEqual(r[r.length - 1]);
    }
  });
});
