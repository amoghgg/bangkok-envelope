// Displayed numbers (block 2, 3 Dec; wording ruling 4 Dec). Pure, no UI imports, so engine notes
// and the panel round the same way.
//  - Running-text areas (areaText) are rounded DOWN, so an "under 10,000 m2" claim stays true.
//  - Check rows round to NEAREST: whole m2 and one decimal for metres in the row, exact (3 decimals) when the
//    row is opened. A rounded value is never shown on the wrong side of its limit: decimals are added until it
//    shows on its own side. Pass and fail are decided by the engine on the exact numbers, never on these.
import type { Check } from './types';
import { ledger, parameterDefaults } from '../rules/schema';
import { paramsOf } from './formulas';

const P = (dp: number) => 10 ** dp;
export const floorTo = (x: number, dp: number) => Math.floor(x * P(dp) + 1e-7) / P(dp);
export const roundTo = (x: number, dp: number) => Math.round(x * P(dp)) / P(dp);
const text = (x: number, dp: number, min = 0) => x.toLocaleString('en-GB', { maximumFractionDigits: dp, minimumFractionDigits: Math.min(min, dp) });

/** An area in running text: whole square metres, rounded down. */
export const areaText = (x: number) => text(floorTo(x, 0), 0);

/** Measured and limit for one check row: 'row' (whole m2, metres to 0.1) or 'exact' (3 decimals). */
export function rowValues(k: Pick<Check, 'measured' | 'limit' | 'unit' | 'compare' | 'status'>, mode: 'row' | 'exact' = 'row'): { measured: string; limit: string } {
  const dp0 = mode === 'exact' ? 3 : k.unit === 'm' ? 1 : 0;
  const min = k.unit === 'm' ? 1 : 0;
  const t = (x: number, dp: number) => text(x, dp, min);
  if (k.measured === null || k.limit === null) {
    return {
      measured: k.measured === null ? '-' : t(roundTo(k.measured, dp0), dp0),
      limit: k.limit === null ? '-' : t(roundTo(k.limit, dp0), dp0),
    };
  }
  const m0 = k.measured, l0 = k.limit;
  const wrongSide = (m: number, l: number) => (k.compare === '<=' ? m > l : k.compare === '<' ? m >= l : m < l);
  for (let dp = dp0; dp <= 6; dp++) {
    let m = roundTo(m0, dp);
    const l = roundTo(l0, dp);
    if (k.status === 'fail') {
      if (wrongSide(m, l) || dp === 6) return { measured: t(m, dp), limit: t(l, dp) };
      continue;
    }
    if (k.status === 'pass' && wrongSide(m, l)) {
      if (k.compare === '<') { if (dp < 6) continue; m = l - 1 / P(dp); }
      else m = l; // within the check's tolerance: shown at the limit, never past it
    }
    return { measured: t(m, dp), limit: t(l, dp) };
  }
  return { measured: t(m0, 6), limit: t(l0, 6) };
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
  // S5: the figure is the binding one's own, never the smallest of three estimates.
  const lim = c.binding === 'FAR' ? c.byFar : c.binding === 'envelope' ? c.byEnvelope : (c.byClass ?? Math.min(c.byEnvelope, c.byFar));
  const what = {
    FAR: 'the floor area ratio (FAR)',
    envelope: 'the allowed space (setbacks and the height line)',
    class: `the road: it only allows a building under ${text(paramsOf('R-CLASS-HIGH').highRiseMinHeight as number, 1)} m and under ${text(paramsOf('R-CLASS-XL').extraLargeMinArea as number, 0)} m2`,
    road: `the road: MR33 needs an ${text(paramsOf('R-33-road').minRoadOverLargeArea as number, 1)} m road above ${text(paramsOf('R-33-road').largeAreaOver as number, 0)} m2`,
    use: `the office rule: over ${text(paramsOf('Z10-USE-OFFICE').areaOver as number, 0)} m2 needs a ${text(paramsOf('Z10-USE-OFFICE').minRoad as number, 1)} m road or a station within ${text(paramsOf('Z10-USE-OFFICE').stationWithin as number, 0)} m`,
  }[c.binding];
  const head = c.binding === 'class' ? `Capacity: just under ${text(paramsOf('R-CLASS-XL').extraLargeMinArea as number, 0)} m2` : `Capacity: about ${areaText(lim)} m2`;
  return `${head}, set by ${what}. FAR alone would allow ${areaText(c.byFar)} m2; the largest design this search found in the allowed space holds about ${areaText(c.byEnvelope)} m2.`;
}

/**
 * Moment 3: one plain sentence per plot naming what limits it. null when the result
 * is an error the panel already explains in its own words.
 * `far` defaults to the ย.10 figure in rules.json.
 */
/**
 * S7 (review 2): a result emptied only by a design assumption never says "nothing can be built". It
 * names the assumption, says it is not law, and what would change it. null when a rule did it.
 */
export function assumptionEmptySentence(out: { error: string | null; rejected?: unknown; assumptionDrops?: { minFloorPlate: number; maxSlenderness: number } }): string | null {
  const d = out.assumptionDrops
  if (out.error !== 'no-legal-design' || out.rejected || !d || d.minFloorPlate + d.maxSlenderness === 0) return null
  const parts: string[] = []
  if (d.minFloorPlate > 0) parts.push(`floor plates of ${text(parameterDefaults.minFloorPlate as number, 0)} m2 or more`)
  if (d.maxSlenderness > 0) parts.push(`height at most ${text(parameterDefaults.maxSlenderness as number, 1)} x the narrowest plate width`)
  return `No design meets the tool's design assumption of ${parts.join(' and ')}. That is a design assumption, not law: no rule rules this plot out. A wider plot, or a smaller assumed minimum, would change it.`
}

/** Group A2 (3 Dec): FAR's own figure and the share of it Design A uses; no estimates. */
export function farUseSentence(byFar: number, gfaA: number): string {
  return `FAR alone would allow ${areaText(byFar)} m2; Design A uses ${Math.round((gfaA / byFar) * 100)}% of it.`
}

/** Group A (3 Dec): a rule a larger variant of Design A breaks, in plain words. */
export function limitPhrase(id: string, label: string, roadWidth: number, far: number, byFar: number): string {
  const pct = /(\d+(?:\.\d+)?)\s*%/.exec(label)?.[1]
  const metres = /(\d+(?:\.\d+)?)\s*m\b/.exec(label)?.[1]
  const hi = text(paramsOf('R-CLASS-HIGH').highRiseMinHeight as number, 1)
  const xl = text(paramsOf('R-CLASS-XL').extraLargeMinArea as number, 0)
  switch (id) {
    case 'R-33-road': return roadWidth < (paramsOf('R-33-road').minRoad as number)
      ? `the class this ${text(roadWidth, 1)} m road allows (under ${hi} m and under ${xl} m2)`
      : `the road width this size of building needs`
    case 'R-CLASS-HIGH': return `the high-rise line (under ${hi} m)`
    case 'R-CLASS-XL': return `the extra-large line (under ${xl} m2)`
    case 'Z10-FAR': return `the floor area ratio (FAR ${text(far, 2)} allows at most ${areaText(byFar)} m2)`
    case 'R-55-cl44': return 'the height line (at most twice the distance to the far side of the road)'
    case 'R-55-cl41': return 'the road setback'
    case 'R-33-cl4': return `the ${metres ?? '6'} m a large building must keep from every boundary`
    case 'R-SMALL-SIDE': return `the ${metres ?? '3'} m distance from the side and rear boundaries`
    case 'BMA-55': return 'the clear space all round above 15 m'
    case 'BMA-52-1': case 'R-33-cl6': return `the rule to keep ${pct ?? 'a share'}% of the plot open`
    case 'R-55-cl33': return `the open space required beside the largest floor (${pct ?? ''}% of it)`
    case 'Z10-OSR': return `the open space ratio (${pct ?? '4'}% of floor area)`
    case 'Z10-PLANTED': return 'the planted ground the open space must include'
    case 'PARK-BMA': return 'the parking a larger building needs'
    case 'R-33-roof': return 'the clear roof deck a high-rise needs'
    case 'Z10-USE-OFFICE': { const o = paramsOf('Z10-USE-OFFICE'); return `the office rule (an office over ${text(o.areaOver as number, 0)} m2 needs a ${text(o.minRoad as number, 1)} m road or a station within ${text(o.stationWithin as number, 0)} m, and this plot has neither)` }
    default: return label.charAt(0).toLowerCase() + label.slice(1)
  }
}

const ASSUMPTION_PHRASE: Record<string, () => string> = {
  minFloorPlate: () => `the ${text(parameterDefaults.minFloorPlate as number, 0)} m2 smallest floor plate (a design assumption, not law)`,
  maxSlenderness: () => `the slenderness limit of ${text(parameterDefaults.maxSlenderness as number, 1)} x the plate width (a design assumption, not law)`,
}

const join = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)

export function siteSentence(
  out: { error: string | null; capacity: { byEnvelope: number; byFar: number; byClass: number | null; binding: 'FAR' | 'envelope' | 'class' | 'road' | 'use' };
    designs?: { gfa: number }[]; limit?: { ruleIds: string[]; labels: string[]; assumptions: string[]; together?: boolean; keys?: string[]; effects?: { key: string; label: string; gain: number; ruleIds?: string[] }[] } | null; limitPending?: boolean },
  roadWidth: number,
  far = paramsOf('Z10-FAR').far as number,
  unitsEntered: number | null = null,
): string | null {
  // C11: one message: the reason, with the real minimum width, when the engine gives one.
  if (out.error === 'no-footprint') return (out as { footprintNote?: string }).footprintNote ?? 'Nothing can be built on this plot: the road setback and the boundary distances leave no ground.';
  if (out.error === 'no-legal-design') return closestFailSentence(out as never, roadWidth, unitsEntered) ?? assumptionEmptySentence(out as never) ?? 'No design in this search passes every rule.';
  if (out.error) return null;
  // Ruling V3/V4: the limit is found by test (each rule relaxed alone) and comes after the result.
  const A = out.designs?.[0]
  if (A && out.limitPending && !out.limit) return `Design A has ${areaText(A.gfa)} m2 of floor area. Working out which rules limit this plot…`
  if (A && out.limit && out.limit.ruleIds.length + out.limit.assumptions.length > 0) {
    // Ruling V3/V4: one phrase per relaxation that made a difference, most effect first.
    const L = out.limit
    const ids = [...L.ruleIds]
    const effectOf = (k: string) => L.effects?.find((e) => e.key === k)
    const phraseOf = (k: string): string => {
      // Reviewer L1: only a widened road ('road-<width>') is a road; 'road-setback' is the setback rule.
      if (/^road-\d/.test(k)) {
        const e = effectOf(k)!, w2 = Number(k.slice(5))
        // The office rule's road (12 m) is the office rule.
        if (e.ruleIds?.[0] === 'Z10-USE-OFFICE') return limitPhrase('Z10-USE-OFFICE', '', roadWidth, far, out.capacity.byFar)
        const an = /^(8|11|18)(\D|$)/.test(String(w2)) ? 'an' : 'a'
        const more = `${an} ${text(w2, 1)} m road would allow ${Math.round(e.gain * 100)}% more`
        const r = paramsOf('R-33-road')
        return roadWidth < (r.minRoad as number)
          ? `its ${text(roadWidth, 1)} m road (on a road under ${text(r.minRoad as number, 1)} m a building must stay under ${text(paramsOf('R-CLASS-HIGH').highRiseMinHeight as number, 1)} m and under ${text(paramsOf('R-CLASS-XL').extraLargeMinArea as number, 0)} m2; ${more})`
          : `the ${text(roadWidth, 1)} m road's width (${more})`
      }
      if (k.startsWith('other-road-')) { const l = effectOf(k)?.label ?? 'another road'; return l.charAt(0).toLowerCase() + l.slice(1) }
      if (k.startsWith('assume-')) return ASSUMPTION_PHRASE[k.slice(7)]?.() ?? k
      const P: Record<string, () => string> = {
        use: () => limitPhrase('Z10-USE-OFFICE', '', roadWidth, far, out.capacity.byFar),
        class: () => limitPhrase('R-33-road', '', roadWidth, far, out.capacity.byFar),
        open: () => 'the open ground the rules require',
        planted: () => 'the planted ground the open space must include (with the fire-road ring kept clear of it)',
        height: () => limitPhrase('R-55-cl44', '', roadWidth, far, out.capacity.byFar),
        far: () => limitPhrase('Z10-FAR', '', roadWidth, far, out.capacity.byFar),
        'road-setback': () => 'the road setback',
        boundary: () => 'the distances the building must keep from the boundaries',
        roof: () => 'the clear roof deck a high-rise needs',
      }
      return P[k]?.() ?? k
    }
    const phrases = L.keys ? [...new Set(L.keys.map(phraseOf))] : (() => {
      // Results made before the ruling (no keys): one phrase per rule.
      const SETBACK = ['R-55-cl41', 'R-33-cl4', 'R-SMALL-SIDE', 'BMA-55']
      const sb = ids.filter((id) => SETBACK.includes(id))
      const ps = [...new Set(ids.map((id) => (SETBACK.includes(id) && sb.length > 1 ? 'the distances the building must keep from the boundaries' : limitPhrase(id, L.labels[L.ruleIds.indexOf(id)], roadWidth, far, out.capacity.byFar))))]
      for (const a of L.assumptions) ps.push(ASSUMPTION_PHRASE[a]?.() ?? a)
      return ps
    })()
    if (out.limit.together) {
      return `This plot is limited by several rules together: relaxing any one of them alone lets Design A grow by 1% or less. The two with the largest effect are ${join(phrases)}. Design A reaches ${areaText(A.gfa)} m2.`
    }
    // FAR reached (the engine names it only within 1%): it is the cap, whatever else a larger variant breaks.
    if (ids[0] === 'Z10-FAR') {
      return `This plot is limited by its floor area ratio: FAR ${text(far, 2)} allows at most ${areaText(out.capacity.byFar)} m2 of floor area. Design A reaches ${areaText(A.gfa)} m2.`
    }
    const r = paramsOf('R-33-road')
    const roadOnly = L.keys && L.keys.length === 1 && (L.keys[0] === 'class' || (L.keys[0].startsWith('road-') && effectOf(L.keys[0])?.ruleIds?.[0] === 'R-33-road'))
    if (!L.together && roadOnly && roadWidth < (r.minRoad as number)) {
      const hi = text(paramsOf('R-CLASS-HIGH').highRiseMinHeight as number, 1), xl = text(paramsOf('R-CLASS-XL').extraLargeMinArea as number, 0)
      return `This plot is limited by its ${text(roadWidth, 1)} m road: on a road under ${text(r.minRoad as number, 1)} m a building must stay under ${hi} m and under ${xl} m2. Design A reaches ${areaText(A.gfa)} m2.`
    }
    // Three or more rules named (ruling 4 Dec): say they hold the design together and what relaxing each adds,
    // so it does not read as a list of separate limits.
    if (L.keys && phrases.length >= 3) {
      const SHORT: Record<string, string> = { use: 'the office rule', class: 'the class line', open: 'the open ground', planted: 'the planted ground', height: 'the height line', far: 'the floor area ratio', 'road-setback': 'the road setback', boundary: 'the boundary distances', roof: 'the roof deck' }
      const short = (k: string) => SHORT[k] ?? (/^road-\d/.test(k) ? `${/^(8|11|18)(\D|$)/.test(k.slice(5)) ? 'an' : 'a'} ${k.slice(5)} m road` : k.startsWith('other-road') ? 'removing the other road' : k)
      const pct = (g: number) => `${Math.round(g * 100)}%`
      const named = L.keys.filter((k, i) => L.keys!.findIndex((x) => phraseOf(x) === phraseOf(k)) === i)
      const gs = named.map((k) => effectOf(k)?.gain ?? 0)
      const equal = Math.max(...gs) - Math.min(...gs) <= 0.01
      return equal
        ? `${phrases.length} rules hold this plot equally: ${join(phrases)}. Relaxing any one of them alone would let Design A grow by about ${pct(Math.max(...gs))}. Design A reaches ${areaText(A.gfa)} m2.`
        : `${phrases.length} rules hold this plot together: ${join(phrases)}. Relaxing one of them alone would let Design A grow by about ${join(named.map((k, i) => `${pct(gs[i])} (${short(k)})`))}. Design A reaches ${areaText(A.gfa)} m2.`
    }
    return `This plot is limited by ${join(phrases)}. Design A reaches ${areaText(A.gfa)} m2.`
  }
  const fb = bindingSentence(out, roadWidth, far);
  return A ? `${fb} Design A reaches ${areaText(A.gfa)} m2.` : fb;
}

function bindingSentence(out: { capacity: { byEnvelope: number; byFar: number; byClass: number | null; binding: 'FAR' | 'envelope' | 'class' | 'road' | 'use' } }, roadWidth: number, far: number): string {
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
      return `This plot is limited by its setbacks and height line: the largest design this search found within them holds about ${areaText(c.byEnvelope)} m2, less than the ${areaText(c.byFar)} m2 FAR allows.`;
    case 'road':
      return `This plot is limited by its ${text(roadWidth, 1)} m road: above ${text(r.largeAreaOver as number, 0)} m2 a building needs an ${text(r.minRoadOverLargeArea as number, 1)} m road.`;
    case 'use':
      return `This plot is limited by the office rule: an office over ${text(o.areaOver as number, 0)} m2 needs a ${text(o.minRoad as number, 1)} m road or a station within ${text(o.stationWithin as number, 0)} m, and this plot has neither.`;
  }
}

/**
 * Wording ruling (4 Dec): candidates exist but none passes. Say so, name the rule the closest (the largest
 * rejected) design fails, with its numbers, say when that rule is an assumed reading, and say what to change.
 */
export function closestFailSentence(out: { rejected?: { checks: Check[] } | null }, roadWidth: number, units: number | null = null): string | null {
  const k = out.rejected?.checks.find((c) => c.status === 'fail')
  if (!k) return null
  const assumed = ledger.rules.find((r) => r.id === k.ruleId)?.status === 'ASSUMED' ? ' (an assumed reading)' : ''
  const head = 'No design in this search passes every rule.'
  const n = (x: number | null) => (x === null ? '-' : text(x, 0))
  if (k.ruleId === 'PARK-BMA' && k.unit === 'spaces') {
    return `${head} The closest fails parking${assumed}: ${n(k.measured)} spaces fit, ${n(k.limit)} are needed${units !== null ? ` for the ${n(units)} flats entered` : ''}. ${units !== null ? 'Enter fewer flats, or see the parking assumption.' : 'Change the plot or the use, or see the parking assumption.'}`
  }
  if (k.ruleId === 'Z10-USE-OFFICE') {
    const o = paramsOf('Z10-USE-OFFICE')
    return `${head} The closest fails the office rule${assumed}: the road is ${text(roadWidth, 1)} m, and an office over ${text(o.areaOver as number, 0)} m2 needs a ${text(o.minRoad as number, 1)} m road or a station within ${text(o.stationWithin as number, 0)} m. Enter a wider road or a nearer station, or keep the office under ${text(o.areaOver as number, 0)} m2.`
  }
  const name = ledger.rules.find((r) => r.id === k.ruleId)?.name ?? k.ruleId
  return `${head} The closest fails "${displayRuleName(name)}"${assumed}: ${rowText(k.label).label}. Change the plot, the road width or the use.`
}

/**
 * Wording ruling (4 Dec): a row's visible label is 25 words at most. A longer label is cut at its first clause
 * break; the rest is the row's detail, shown when the row is opened. The engine keeps the full text.
 */
export function rowText(label: string): { label: string; detail: string | null } {
  const words = (x: string) => x.trim().split(/\s+/).length
  if (words(label) <= 25) return { label, detail: null }
  for (const sep of ['; ', ': ', ' (']) {
    const i = label.indexOf(sep)
    if (i > 0 && words(label.slice(0, i)) <= 25) {
      const rest = (sep === ' (' ? '(' : '') + label.slice(i + sep.length)
      return { label: label.slice(0, i), detail: rest.charAt(0).toUpperCase() + rest.slice(1).replace(/;\s+([a-z])/g, (_m, c: string) => `. ${c.toUpperCase()}`) + (/[.)]$/.test(rest) ? '' : '.') }
    }
  }
  return { label, detail: null }
}

/** Wording ruling (4 Dec): rule names as the site shows them, without internal words ("regime", "size class"). */
export function displayRuleName(name: string): string {
  return name.replace(/^(Small|Large) regime:\s*/i, '').replace(/^./, (c) => c.toUpperCase())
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
