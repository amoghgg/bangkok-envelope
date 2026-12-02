import { describe, expect, it } from 'vitest';
import a from '../../../fixtures/output.caseA.json';
import b from '../../../fixtures/output.caseB.json';
import { parseOutputJson } from '../casesSchema';

const area = (r: number[][]) => {
  let s = 0;
  for (let i = 0; i < r.length; i++) {
    const [x1, y1] = r[i]; const [x2, y2] = r[(i + 1) % r.length];
    s += x1 * y2 - x2 * y1;
  }
  return s / 2;
};

describe('hand-computed fixtures', () => {
  it('parse as OutputJson', () => {
    expect(() => parseOutputJson(a)).not.toThrow();
    expect(() => parseOutputJson(b)).not.toThrow();
  });

  it('Case A: large-regime footprint 1,344 m2, FAR 19,200 m2', () => {
    const o = parseOutputJson(a);
    expect(area(o.footprint!)).toBeCloseTo(1344, 2);
    expect(o.capacity.byFar).toBe(19200);
  });

  it('Case B: small regime only, every design under 10,000 m2 and 23 m', () => {
    const o = parseOutputJson(b);
    for (const d of o.designs) {
      expect(d.regime).toBe('small');
      expect(d.gfa).toBeLessThan(10000);
      expect(d.height).toBeLessThan(23);
      expect(d.cls).toEqual({ highRise: false, extraLarge: false });
    }
  });

  it('design gfa equals the sum of its floor plates', () => {
    for (const o of [parseOutputJson(a), parseOutputJson(b)]) {
      for (const d of o.designs) {
        const sum = d.floors.reduce((s, f) => s + area(f.ring), 0);
        expect(sum).toBeCloseTo(d.gfa, 2);
      }
    }
  });

  it('no offered design has a failing check', () => {
    for (const o of [parseOutputJson(a), parseOutputJson(b)]) {
      for (const d of o.designs) expect(d.checks.filter((c) => c.status === 'fail')).toEqual([]);
    }
  });

  it('mesh indices point inside positions', () => {
    const o = parseOutputJson(a);
    const n = o.mesh!.positions.length / 3;
    expect(Math.max(...o.mesh!.indices)).toBeLessThan(n);
    expect(o.mesh!.indices.length % 3).toBe(0);
  });
});
