// Wording pass (rulings 4 Dec): text only, the engine's numbers unchanged.
//  - Headlines end at the finding ("Design A reaches N m2."); the qualifier lives on the card and in Method.
//  - A plot whose candidates all fail says so and names the rule the closest one fails; "Nothing can be built"
//    is kept for the no-footprint case only.
//  - Every check row compares like with like: the first quantity its label states is in the row's unit.
//  - Every label is 25 words at most; the rest is in the row's detail.
//  - The EIA row reads ">= 4,000 m2" when the flag is raised.
//  - The height-line row says where its tightest floor stands.
import { describe, expect, it } from 'vitest'
import { computeLocal, type EngineResult } from '../engine'
import { siteSentence, rowText } from '../display'
import { randomPlot } from './randomPlots'
import raw from './cases.json'
import { parseCases } from '../../rules/casesSchema'

const rect = (W: number, D: number) => [[0, 0], [W, 0], [W, D], [0, D]] as never
const road = (w: number) => ({ line: [[-200, -w / 2], [300, -w / 2]], width: w, fronting: true }) as never
const run = (W: number, D: number, w: number, o: Record<string, unknown> = {}) =>
  computeLocal(rect(W, D), [road(w)], { use: 'condo', units: null, nearestStationM: null, overrun: 3, floorHeight: 3, ...o } as never)
const sentence = (o: EngineResult, w: number, units: number | null = null) => siteSentence(o as never, w, undefined, units)!

const file = parseCases(raw)
const golden = file.golden.map((g) => {
  const c = g.input as any
  return computeLocal(c.plot, c.roads, { use: c.use, units: c.units, nearestStationM: c.nearestStationM, floorHeight: file.defaults.floorHeight, overrun: file.defaults.overrun } as never)
})
const parking400 = run(50, 40, 8, { units: 400 })
const office1100 = run(40, 60, 10, { use: 'office', nearestStationM: 1100 })
const randoms = Array.from({ length: 30 }, (_, i) => { const p = randomPlot(i + 1); return computeLocal(p.ring, [p.road], { use: p.use, units: null, nearestStationM: p.station, overrun: 3, floorHeight: 3 } as never) })
const all = [...golden, parking400, office1100, run(40, 60, 8), run(40, 60, 8, { units: 60 }), ...randoms]
const rows = all.flatMap((o) => [...o.designs.flatMap((d) => d.checks), ...(o.rejected?.checks ?? [])])

describe('headline ends at the finding', () => {
  it('Soi 35-like 8 m road: the road sentence, then "Design A reaches 9,998 m2."', () => {
    const s = sentence(run(40, 60, 8), 8)
    expect(s).toBe('This plot is limited by its 8 m road: on a road under 10 m a building must stay under 23 m and under 10,000 m2. Design A reaches 9,998 m2.')
  })
  it('no headline with a design carries the qualifier; each ends "Design A reaches N m2."', () => {
    for (const o of all) {
      if (!o.designs.length) continue
      const w = (o as any).frontWidth ?? 10
      const s = sentence(o, w)
      expect(s, s).not.toMatch(/largest design this search found|is the largest/)
      expect(s, s).toMatch(/Design A reaches [\d,]+ m2\.$/)
    }
  }, 600000)
})

describe('no design passes: name the closest failure', () => {
  it('400 flats on 2,000 m2: never "Nothing can be built"; names parking with spaces, says it is assumed, says what to change', () => {
    const s = sentence(parking400, 8, 400)
    expect(s).not.toMatch(/Nothing can be built/)
    expect(s).toBe('No design in this search passes every rule. The closest fails parking (an assumed reading): 299 spaces fit, 400 are needed for the 400 flats entered. Enter fewer flats, or see the parking assumption.')
  })
  it('no footprint keeps its "Nothing can be built" sentence, where it is true', () => {
    const o = computeLocal(rect(6, 30), [road(8)], { use: 'condo', units: null, nearestStationM: null, overrun: 3, floorHeight: 3 } as never)
    expect(o.error).toBe('no-footprint')
    expect(sentence(o, 8)).toMatch(/^Nothing can be built/)
  })
})

describe('rows compare like with like', () => {
  const UNIT = /(\d[\d,.]*)\s*(m2|spaces|rooms|m)\b/
  it('the first quantity a label states is in the row unit (parking: spaces against spaces)', () => {
    const bad = rows.filter((k) => { const u = UNIT.exec(k.label); return u && k.measured !== null && u[2] !== k.unit }).map((k) => `${k.ruleId}: ${k.label} [${k.unit}]`)
    expect([...new Set(bad)]).toEqual([])
  })
  it('the parking row on the 400-flat plot: 299 spaces provided against 400 required, the flats in words below', () => {
    const k = parking400.rejected!.checks.find((c) => c.ruleId === 'PARK-BMA')!
    expect([k.measured, k.limit, k.unit, k.status]).toEqual([299, 400, 'spaces', 'fail'])
    expect(rowText(k.label).detail).toMatch(/400 flats entered need 24,000 m2 of flats at 60 m2 or more/)
    expect(rowText(k.label).detail).toMatch(/this design has 27 m2 left for flats/i)
  })
  it('the office row on the rejected design (10 m road, station 1,100 m): road width against road width', () => {
    const k = office1100.rejected!.checks.find((c) => c.ruleId === 'Z10-USE-OFFICE')!
    expect([k.measured, k.limit, k.unit, k.status]).toEqual([10, 12, 'm', 'fail'])
    expect(k.label.split(/\s+/).length).toBeLessThanOrEqual(25)
  })
})

describe('labels are short', () => {
  it('every label is 25 words at most', () => {
    const long = rows.filter((k) => rowText(k.label).label.split(/\s+/).length > 25).map((k) => `${k.ruleId}: ${k.label}`)
    expect([...new Set(long)]).toEqual([])
  })
  it('the parking and fire-road rows keep the rest in their detail', () => {
    const d = run(40, 60, 8, { units: 60 }).designs[0]
    expect(rowText(d.checks.find((c) => c.ruleId === 'PARK-BMA')!.label).detail).toMatch(/assumed reading/)
    const big = golden.find((o) => o.designs[0]?.cls.highRise)!
    expect(rowText(big.designs[0].checks.find((c) => c.ruleId === 'R-33-cl3')!.label).detail).toMatch(/assumed layout/)
  })
})

describe('EIA row', () => {
  it('flag raised: ">=" against 4,000 m2; not raised: "<"', () => {
    const k = run(40, 60, 8).designs[0].checks.find((c) => c.ruleId === 'EIA-FLAG')!
    expect(k.measured!).toBeGreaterThan(4000)
    expect(k.compare).toBe('>=')
    const small = run(30, 30, 8, { units: 10 }).designs[0].checks.find((c) => c.ruleId === 'EIA-FLAG')!
    expect(small.measured!).toBeLessThan(4000)
    expect(small.compare).toBe('<')
  })
})

describe('height line: one story', () => {
  it('Soi 35-like 8 m road: the row says the line allows 20.0 m at the setback line and the tightest point stands 2.5 m back at 21.0 m', () => {
    const k = run(40, 60, 8).designs[0].checks.find((c) => c.ruleId === 'R-55-cl44')!
    expect(k.label).toContain('the height line allows 20.0 m at the setback line, 2.0 m back from the front boundary, and rises 2 m for every 1 m further back. The tightest point of this design, 21.0 m high, stands 2.5 m back, where the line allows 21.0 m')
  })
})
