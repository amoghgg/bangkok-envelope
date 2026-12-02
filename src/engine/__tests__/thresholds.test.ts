// Every threshold case in cases.json, both sides of each line (EDGE-CASES §1).
import { describe, expect, it } from 'vitest';
import raw from './cases.json';
import { parseCases } from '../../rules/casesSchema';
import {
  basementClearance,
  bma55,
  classify,
  cl41Setback,
  designHeight,
  eiaFlag,
  openGroundRule,
  parkingFor,
  plantedCheck,
  r33Road,
  roofDeck,
  useCondition,
} from '../formulas';
import type { Use } from '../types';

const file = parseCases(raw);
type G = Record<string, string | number | boolean | null>;
const num = (g: G, k: string) => g[k] as number;

function evaluate(ruleId: string, g: G): Record<string, unknown> {
  switch (ruleId) {
    case 'R-CLASS-HIGH': {
      const h = 'height' in g
        ? num(g, 'height')
        : designHeight(num(g, 'floors'), num(g, 'floorHeight'), num(g, 'overrun'), g.overrunCounts as boolean);
      return { height: h, highRise: classify(h, 0).highRise };
    }
    case 'R-CLASS-XL':
      return { extraLarge: classify(0, num(g, 'gfa')).extraLarge };
    case 'R-33-road': {
      const r = r33Road(num(g, 'roadWidth'), num(g, 'frontage'), num(g, 'gfa'));
      return { minRoad: r.minRoad, status: r.status, regimes: r.regimes.join(',') };
    }
    case 'R-55-cl41': {
      const s = cl41Setback(num(g, 'roadWidth'), num(g, 'storeys'), num(g, 'height'));
      return { tall: s.tall, fromBoundary: s.fromBoundary };
    }
    case 'Z10-USE-OFFICE':
    case 'Z10-USE-HOTEL':
      return {
        status: useCondition(g.use as Use, {
          gfa: (g.gfa as number) ?? 0,
          units: (g.units as number | null) ?? null,
          roadWidth: num(g, 'roadWidth'),
          nearestStationM: (g.nearestStationM as number | null) ?? null,
        }).status,
      };
    case 'R-33-roof': {
      const r = roofDeck(g.highRise as boolean, num(g, 'topPlateW'), num(g, 'topPlateD'));
      return { applies: r.applies, status: r.status };
    }
    case 'R-55-cl33':
    case 'R-33-cl6':
    case 'BMA-52-1': {
      const h = num(g, 'height');
      const gfa = num(g, 'gfa');
      const cls = classify(h, gfa);
      const regime = cls.highRise || cls.extraLarge ? 'large' : 'small';
      const r = openGroundRule(ruleId, g.use as Use, num(g, 'plotArea'), num(g, 'largestFloor'), num(g, 'openGround'));
      return { regime, limit: r.limit, status: r.status };
    }
    case 'Z10-PLANTED': {
      const r = plantedCheck(num(g, 'openGround'), num(g, 'surfaceParkingSpaces'), num(g, 'gfa'));
      return { openGround: num(g, 'openGround'), plantedAvailable: r.available, plantedRequired: r.required, status: r.status };
    }
    case 'R-33-cl4':
      return { status: basementClearance(num(g, 'aboveGroundDistance'), num(g, 'basementDistance')).status };
    case 'BMA-55': {
      const r = bma55(num(g, 'height'), num(g, 'minDistance'));
      return { limit: r.limit, status: r.status };
    }
    case 'PARK-BMA': {
      const r = parkingFor(g.use as Use, num(g, 'nonParkingGfa'), (g.units as number | null) ?? null);
      return { largeBuilding: r.largeBuilding, spaces: r.spaces, area: r.area, status: r.status };
    }
    case 'EIA-FLAG': {
      const r = eiaFlag((g.units as number | null) ?? null, num(g, 'gfa'));
      return { flag: r.flag, status: r.status };
    }
  }
  throw new Error(`no evaluator for ${ruleId}`);
}

describe('threshold cases', () => {
  for (const t of file.thresholds) {
    it(`${t.id}: ${t.title}`, () => {
      const got = evaluate(t.ruleId, t.given as G);
      for (const [k, v] of Object.entries(t.expected)) {
        if (typeof v === 'number') expect(got[k] as number, k).toBeCloseTo(v, 3);
        else expect(got[k], k).toBe(v);
      }
    });
  }
});
