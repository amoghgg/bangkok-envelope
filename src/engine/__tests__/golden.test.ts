// Golden cases A to E from cases.json, run through the real engine.
// Every expected key is mapped to one engine quantity; an unmapped key fails.
import { describe, expect, it } from 'vitest';
import raw from './cases.json';
import { parseCases } from '../../rules/casesSchema';
import { analyse, computeLocal, measureBlock, runChecks } from '../engine';
import { classify, cl41Setback, openGroundRule, parkingFor, plantedCheck, r33Road, splitParking } from '../formulas';
import type { Ring, Road, Use } from '../types';

const file = parseCases(raw);

interface CaseIn { plot: Ring; roads: Road[]; use: Use; units: number | null; nearestStationM: number | null }

function value(key: string, c: CaseIn, design?: { floors: number; gfa: number; height: number; topPlate?: number[] }): unknown {
  const a = analyse(c.plot, c.roads, {
    use: c.use, units: c.units, nearestStationM: c.nearestStationM,
    // The case's own defaults (cases.json "defaults"), not rules.json.
    floorHeight: file.defaults.floorHeight as number, overrun: file.defaults.overrun as number,
  });
  const w = c.roads[0].width;
  const frontage = a.frontage;
  const fp = (r: 'small' | 'large') => a.regime[r]!;
  if (design) {
    const m = measureBlock(a, design);
    const checks = runChecks(a, m);
    const st = (id: string) => checks.filter((k) => k.ruleId === id).map((k) => k.status);
    switch (key) {
      case 'cls.highRise': return m.cls.highRise;
      case 'cls.extraLarge': return m.cls.extraLarge;
      case 'regime': return m.regime;
      case 'offered': return checks.every((k) => k.status !== 'fail');
    }
    if (key.startsWith('check.')) {
      const s = st(key.slice(6));
      return s.includes('fail') ? 'fail' : s.includes('manual') ? 'manual' : s[0];
    }
  }
  switch (key) {
    case 'plotArea': return a.plotArea;
    case 'capacity.byFar': return a.capacity.byFar;
    case 'capacity.byClass': return a.capacity.byClass;
    case 'capacity.binding': return a.capacity.binding;
    case 'cls.atFullFar.extraLarge': return classify(0, a.capacity.byFar).extraLarge;
    case 'regimes': return a.regimes.join(',');
    case 'largeRegimeSkippedBy': return a.largeSkippedBy;
    case 'setback.R-55-cl41.front': return cl41Setback(w, 3, 10).fromBoundary;
    case 'frontDistance.large': return fp('large').dFront;
    case 'frontDistance.small.over15m': return fp('small').dFront;
    case 'footprint.large.width': return fp('large').bounds.u1 - fp('large').bounds.u0;
    case 'footprint.large.depth': return fp('large').bounds.v1 - fp('large').bounds.v0;
    case 'footprint.large.area': return fp('large').area;
    case 'footprint.small.over15m.width': return fp('small').bounds.u1 - fp('small').bounds.u0;
    case 'footprint.small.over15m.depth': return fp('small').bounds.v1 - fp('small').bounds.v0;
    case 'footprint.small.over15m.area': return fp('small').area;
    case 'heightAt.large.frontFace': return a.heightAtV(fp('large').dFront);
    case 'heightAt.2mBack': return a.heightAtV(2);
    case 'floors.atFrontLine': return a.floorsAtV(fp('small').dFront);
    case 'faceSetback.for7Floors': return a.faceForFloors(7);
    case 'height.7Floors': return a.heightOf(7);
    case 'height.8Floors': return a.heightOf(8);
    case 'cls.8Floors.highRise': return classify(a.heightOf(8), 0).highRise;
    case 'straightBlock.floors': return a.floorsAtV(fp('large').dFront);
    case 'straightBlock.height': return a.heightOf(a.floorsAtV(fp('large').dFront));
    case 'straightBlock.gfa': return a.floorsAtV(fp('large').dFront) * fp('large').area;
    case 'osr.required.atFullFar': return 0.04 * a.capacity.byFar;
    case 'planted.required.atFullFar': return plantedCheck(0, 0, a.capacity.byFar).required;
    case 'osr.required.at9999': return 0.04 * 9999;
    case 'planted.required.at9999': return plantedCheck(0, 0, 9999).required;
    case 'openGround.R-33-cl6.required': return openGroundRule('R-33-cl6', c.use, a.plotArea, 0, 0).limit;
    case 'openGround.BMA-52-1.required': return openGroundRule('BMA-52-1', c.use, a.plotArea, 0, 0).limit;
    case 'openGround.R-55-cl33.required.plate1666': return openGroundRule('R-55-cl33', c.use, a.plotArea, 1666, 0).limit;
    case 'openGround.free.plate1666': return a.plotArea - 1666;
    case 'surfaceParking.maxSpaces.plate1666': return Math.max(0, Math.floor((a.plotArea - 1666 - 720) / 28));
    case 'plate.maxByBMA-52-1': return a.plotArea - openGroundRule('BMA-52-1', c.use, a.plotArea, 0, 0).limit;
    case 'parking.atFullFar.totalBasis.spaces': return Math.ceil(a.capacity.byFar / 120);
    case 'parking.atFullFar.totalBasis.area': return Math.ceil(a.capacity.byFar / 120) * 28;
    case 'parking.atFullFar.nonParkingBasis.flats': return splitParking(a.capacity.byFar, c.use, c.units).flats;
    case 'parking.atFullFar.nonParkingBasis.spaces': return splitParking(a.capacity.byFar, c.use, c.units).spaces;
    case 'parking.atFullFar.nonParkingBasis.area': return splitParking(a.capacity.byFar, c.use, c.units).area;
    case 'total.max': return a.capacity.byClass;
    case 'flats.max.nonParkingBasis': return splitParking(9999, c.use, c.units).flats;
    case 'parking.nonParkingBasis.spaces': return splitParking(9999, c.use, c.units).spaces;
    case 'parking.nonParkingBasis.area': return splitParking(9999, c.use, c.units).area;
    case 'flats.max.totalBasis': return 9999 - parkingFor(c.use, 9999, c.units).area;
    case 'parking.totalBasis.spaces': return parkingFor(c.use, 9999, c.units).spaces;
    case 'parking.totalBasis.area': return parkingFor(c.use, 9999, c.units).area;
    case 'check.R-33-road': return r33Road(w, frontage, a.capacity.byFar).status;
  }
  throw new Error(`unmapped expected key ${key}`);
}

describe('golden cases', () => {
  for (const g of file.golden) {
    it(`${g.id}: ${g.title}`, () => {
      const c = g.input as unknown as CaseIn;
      for (const [k, v] of Object.entries(g.expected)) {
        const got = value(k, c, g.design as never);
        if (typeof v === 'number') expect(got as number, k).toBeCloseTo(v, 2);
        else expect(got, k).toBe(v);
      }
    });
  }
});

describe('design search on the golden plots', () => {
  const sq: Ring = [[-20, -30], [20, -30], [20, 30], [-20, 30]];
  const road = (w: number): Road[] => [{ line: [[-100, -30 - w / 2], [100, -30 - w / 2]], width: w, fronting: true }];
  const run = (w: number, use: Use = 'condo', station: number | null = null) =>
    computeLocal(sq, road(w), { use, units: null, nearestStationM: station });

  it('road 8 m: only designs under 23 m and under 10,000 m2, all checks pass or manual', () => {
    const o = run(8);
    expect(o.designs.length).toBeGreaterThanOrEqual(1);
    for (const d of o.designs) {
      expect(d.height).toBeLessThan(23);
      expect(d.gfa).toBeLessThan(10000);
      expect(d.regime).toBe('small');
      expect(d.checks.some((k) => k.status === 'fail')).toBe(false);
      expect(d.checks.find((k) => k.ruleId === 'R-55-cl41')!.limit).toBeCloseTo(2, 6);
      expect(d.checks.some((k) => k.ruleId.startsWith('R-33') && k.status === 'pass')).toBe(false);
    }
  });

  it('road 12 m: a high-rise is offered with 6 m clearance and 1.2 m road setback', () => {
    const o = run(12);
    const hr = o.designs.find((d) => d.cls.highRise)!;
    expect(hr).toBeDefined();
    expect(hr.checks.find((k) => k.ruleId === 'R-55-cl41')!.limit).toBeCloseTo(1.2, 6);
    expect(hr.checks.find((k) => k.ruleId === 'R-33-cl4')!.limit).toBe(6);
    expect(hr.checks.some((k) => k.status === 'fail')).toBe(false);
    expect(hr.gfa).toBeLessThanOrEqual(19200 + 1e-6);
  });

  it('every floor plate lies inside the plot buildable footprint', () => {
    for (const w of [8, 12]) {
      const o = run(w);
      for (const d of o.designs) for (const f of d.floors) for (const [x, y] of f.ring) {
        expect(Math.abs(x)).toBeLessThanOrEqual(20 - 2 + 1e-6);
        expect(y).toBeGreaterThanOrEqual(-30 + 1.2 - 1e-6);
        expect(y).toBeLessThanOrEqual(30 - 3 + 1e-6);
      }
    }
  });

  it('office at 10 m, station 1,100 m: nothing over 10,000 m2 is offered; the rejection is reported', () => {
    const o = run(10, 'office', 1100);
    for (const d of o.designs) expect(d.gfa).toBeLessThanOrEqual(10000);
    const r = o.rules.find((x) => x.ruleId === 'Z10-USE-OFFICE')!;
    expect(r.note).toMatch(/fails/i);
    expect(o.rejected?.checks.find((k) => k.ruleId === 'Z10-USE-OFFICE')?.status).toBe('fail');
  });

  it('office at 10 m, station 400 m: over 10,000 m2 can be offered', () => {
    const o = run(10, 'office', 400);
    expect(o.designs.some((d) => d.gfa > 10000)).toBe(true);
  });

  it('two designs that differ', () => {
    const o = run(12);
    expect(o.designs.map((d) => d.id)).toEqual(['A', 'B']);
    expect(o.designs[0].gfa).not.toBe(o.designs[1].gfa);
  });
});
