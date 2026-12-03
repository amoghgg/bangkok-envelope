import { describe, expect, it } from 'vitest';
import raw from '../rules.json';
import { parseLedger, ledger } from '../schema';
import { RULE_IDS } from '../../engine/types';

describe('rules.json ledger', () => {
  it('parses against the Zod schema', () => {
    expect(() => parseLedger(raw)).not.toThrow();
  });

  it('has exactly one record per RuleId, no extras', () => {
    const ids = ledger.rules.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual([...RULE_IDS].sort());
  });

  it('rejects a record with an unknown status', () => {
    const bad = structuredClone(raw) as { rules: { status: string }[] };
    bad.rules[0].status = 'PROBABLY';
    expect(() => parseLedger(bad)).toThrow();
  });

  it('rejects a record with an unknown id', () => {
    const bad = structuredClone(raw) as { rules: { id: string }[] };
    bad.rules[0].id = 'R-made-up';
    expect(() => parseLedger(bad)).toThrow();
  });

  const rule = (id: string) => ledger.rules.find((r) => r.id === id)!;

  it('carries the zone numbers for ย.10', () => {
    expect(rule('Z10-FAR').params).toMatchObject({ far: 8 });
    expect(rule('Z10-OSR').params).toMatchObject({ osrOfGfa: 0.04 });
    expect(rule('Z10-PLANTED').params).toMatchObject({ plantedShareOfOsr: 0.5 });
    expect(rule('Z10-FAR').when.zone).toEqual(['ย.10']);
  });

  it('carries the class lines and MR33 road access numbers', () => {
    expect(rule('R-CLASS-HIGH').params).toMatchObject({ highRiseMinHeight: 23 });
    expect(rule('R-CLASS-XL').params).toMatchObject({ extraLargeMinArea: 10000 });
    expect(rule('R-33-road').params).toMatchObject({
      minRoad: 10, minFrontage: 12, largeAreaOver: 30000, minRoadOverLargeArea: 18,
    });
  });

  it('keeps unevaluable rules MANUAL', () => {
    for (const id of ['R-33-onward', 'R-33-strip', 'R-33-cl3', 'R-33-2021']) {
      expect(rule(id).status).toBe('MANUAL');
    }
  });

  it('keeps BMA rules MEDIUM (parking ASSUMED, ruling C) and the small-regime side distance ASSUMED', () => {
    expect(rule('BMA-52-1').status).toBe('MEDIUM');
    expect(rule('BMA-55').status).toBe('MEDIUM');
    expect(rule('PARK-BMA').status).toBe('ASSUMED'); // ruling C (3 Dec): the per-flat reading is assumed
    expect(rule('R-SMALL-SIDE').status).toBe('ASSUMED');
  });

  it('has the parameters with their defaults', () => {
    const p = Object.fromEntries(ledger.parameters.map((x) => [x.id, x.value]));
    expect(p).toMatchObject({
      floorHeight: 3.0,
      overrun: 3, // decision 1 (3 Dec)
      overrunCounts: true,
      parkingAreaPerSpace: 28,
      plantedMayOverlapFireRoad: false,
      parkingCountsInFAR: true,
    });
  });

  it('every rule cites a source', () => {
    for (const r of ledger.rules) expect(r.source.length).toBeGreaterThan(3);
  });
});
