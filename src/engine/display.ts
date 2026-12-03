// Displayed numbers (block 2, 3 Dec). Pure, no UI imports, so engine notes
// and the panel round the same way.
//  - Areas are rounded DOWN.
//  - Heights and distances are rounded, then a passing value is held on its
//    side of the limit; a failing value gets decimals until it shows on the
//    wrong side.
import type { Check } from './types';
import { paramsOf } from './formulas';

const P = (dp: number) => 10 ** dp;
export const floorTo = (x: number, dp: number) => Math.floor(x * P(dp) + 1e-7) / P(dp);
export const roundTo = (x: number, dp: number) => Math.round(x * P(dp)) / P(dp);
const text = (x: number, dp: number) => x.toLocaleString('en-GB', { maximumFractionDigits: dp });

/** An area in running text: whole square metres, rounded down. */
export const areaText = (x: number) => text(floorTo(x, 0), 0);

function shown(x: number, unit: string, dp: number) {
  return unit === 'm2' ? floorTo(x, dp) : roundTo(x, dp);
}

/** Measured and limit for one check row. */
export function rowValues(k: Pick<Check, 'measured' | 'limit' | 'unit' | 'compare' | 'status'>): { measured: string; limit: string } {
  if (k.measured === null || k.limit === null) {
    return {
      measured: k.measured === null ? '-' : text(shown(k.measured, k.unit, 2), 2),
      limit: k.limit === null ? '-' : text(shown(k.limit, k.unit, 2), 2),
    };
  }
  const m0 = k.measured, l0 = k.limit;
  const wrongSide = (m: number, l: number) => (k.compare === '<=' ? m > l : k.compare === '<' ? m >= l : m < l);
  for (let dp = 2; dp <= 6; dp++) {
    let m = shown(m0, k.unit, dp);
    const l = shown(l0, k.unit, dp);
    if (k.status === 'fail') {
      if (wrongSide(m, l) || dp === 6) return { measured: text(m, dp), limit: text(l, dp) };
      continue;
    }
    if (k.status === 'pass' && wrongSide(m, l)) {
      if (k.compare === '<') { if (dp < 6) continue; m = l - 1 / P(dp); }
      else m = l; // within the check's tolerance: shown at the limit, never past it
    }
    return { measured: text(m, dp), limit: text(l, dp) };
  }
  return { measured: text(m0, 6), limit: text(l0, 6) };
}

/**
 * Review R1: a building height in running text. Under the high-rise line it
 * gets decimals until it shows under the line (22.996, never 23.0); a high-rise
 * is shown to one decimal.
 */
export function heightText(h: number, highRise: boolean, line = 23): string {
  if (highRise) return roundTo(h, 1).toLocaleString('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  for (let dp = 1; dp <= 6; dp++) {
    const r = roundTo(h, dp);
    if (r < line) return r.toLocaleString('en-GB', { minimumFractionDigits: Math.min(dp, 1), maximumFractionDigits: dp });
  }
  return floorTo(h, 6).toLocaleString('en-GB', { maximumFractionDigits: 6 });
}

/** Review M2: the capacity sentence, naming what binds. */
export function capacitySentence(c: { byEnvelope: number; byFar: number; byClass: number | null; binding: 'FAR' | 'envelope' | 'class' | 'road' | 'use' }): string {
  const lim = Math.min(c.byEnvelope, c.byFar, c.byClass ?? Infinity);
  const what = {
    FAR: 'the floor area ratio (FAR)',
    envelope: 'the allowed space (setbacks and the height line)',
    class: `the road: it only allows a building under ${text(paramsOf('R-CLASS-HIGH').highRiseMinHeight as number, 1)} m and under ${text(paramsOf('R-CLASS-XL').extraLargeMinArea as number, 0)} m2`,
    road: `the road: MR33 needs an ${text(paramsOf('R-33-road').minRoadOverLargeArea as number, 1)} m road above ${text(paramsOf('R-33-road').largeAreaOver as number, 0)} m2`,
    use: `the office rule: over ${text(paramsOf('Z10-USE-OFFICE').areaOver as number, 0)} m2 needs a ${text(paramsOf('Z10-USE-OFFICE').minRoad as number, 1)} m road or a station within ${text(paramsOf('Z10-USE-OFFICE').stationWithin as number, 0)} m`,
  }[c.binding];
  const head = c.binding === 'class' ? `Capacity: just under ${text(paramsOf('R-CLASS-XL').extraLargeMinArea as number, 0)} m2` : `Capacity: about ${areaText(lim)} m2`;
  return `${head}, set by ${what}. FAR alone would allow ${areaText(c.byFar)} m2; the allowed space could hold about ${areaText(c.byEnvelope)} m2.`;
}

/**
 * Moment 3: one plain sentence per plot naming what limits it. null when the result
 * is an error the panel already explains in its own words.
 * `far` defaults to the ย.10 figure in rules.json.
 */
export function siteSentence(
  out: { error: string | null; capacity: { byEnvelope: number; byFar: number; byClass: number | null; binding: 'FAR' | 'envelope' | 'class' | 'road' | 'use' } },
  roadWidth: number,
  far = paramsOf('Z10-FAR').far as number,
): string | null {
  if (out.error === 'no-footprint') return 'Nothing can be built on this plot: the road setback and the boundary distances leave no ground.';
  if (out.error === 'no-legal-design') return 'Nothing can be built on this plot: no design passes every rule.';
  if (out.error) return null;
  const c = out.capacity;
  const hi = text(paramsOf('R-CLASS-HIGH').highRiseMinHeight as number, 1);
  const xl = text(paramsOf('R-CLASS-XL').extraLargeMinArea as number, 0);
  const r = paramsOf('R-33-road'), o = paramsOf('Z10-USE-OFFICE');
  switch (c.binding) {
    case 'class':
      return `This plot is limited by its ${text(roadWidth, 1)} m road: on a road under ${text(r.minRoad as number, 1)} m a building must stay under ${hi} m and under ${xl} m2.`;
    case 'FAR':
      return `This plot is limited by its floor area ratio: FAR ${text(far, 2)} allows at most ${areaText(c.byFar)} m2 of floor area.`;
    case 'envelope':
      return `This plot is limited by its setbacks and height line: they leave room for about ${areaText(c.byEnvelope)} m2, less than the ${areaText(c.byFar)} m2 FAR allows.`;
    case 'road':
      return `This plot is limited by its ${text(roadWidth, 1)} m road: above ${text(r.largeAreaOver as number, 0)} m2 a building needs an ${text(r.minRoadOverLargeArea as number, 1)} m road.`;
    case 'use':
      return `This plot is limited by the office rule: an office over ${text(o.areaOver as number, 0)} m2 needs a ${text(o.minRoad as number, 1)} m road or a station within ${text(o.stationWithin as number, 0)} m, and this plot has neither.`;
  }
}

/** Moment 3: one sentence per design giving floors, height, floor area and class. */
export function designSentence(d: { id: string; floors: unknown[]; height: number; gfa: number; cls: { highRise: boolean; extraLarge: boolean } }): string {
  const hiLine = paramsOf('R-CLASS-HIGH').highRiseMinHeight as number;
  const cls = d.cls.highRise && d.cls.extraLarge ? 'high-rise and extra-large'
    : d.cls.highRise ? 'high-rise, not extra-large'
      : d.cls.extraLarge ? 'extra-large, not high-rise'
        : `neither high-rise nor extra-large (under ${text(hiLine, 1)} m and under ${text(paramsOf('R-CLASS-XL').extraLargeMinArea as number, 0)} m2)`;
  const n = d.floors.length;
  return `Design ${d.id}: ${n} floor${n === 1 ? '' : 's'}, ${heightText(d.height, d.cls.highRise, hiLine)} m high, ${areaText(d.gfa)} m2 of floor area, ${cls}.`;
}
