// Rulings V3/V4 (3 Dec): a rule limits the plot if relaxing it alone lets Design A grow by more than 1%.
// The sentence names exactly those, most effect first; when none does, it says several rules together.
import { describe, expect, it } from 'vitest'
import { computeLocal } from '../engine'
import { siteSentence } from '../display'
import { rect, road, condo } from './adversarial/helpers'
import { randomPlot } from './randomPlots'

const check = (o: ReturnType<typeof computeLocal>) => {
  const L = o.limit!
  const gain = (k: string) => L.effects.find((e) => e.key === k)!.gain
  if (!L.together) {
    for (const k of L.keys) expect(gain(k), k).toBeGreaterThan(0.01)
    for (let i = 1; i < L.keys.length; i++) expect(gain(L.keys[i - 1])).toBeGreaterThanOrEqual(gain(L.keys[i]))
    const named = new Set(L.keys)
    for (const e of L.effects) if (!named.has(e.key) && !(e.key === 'class' && L.keys.some((k) => k.startsWith('road-')))) expect(e.gain, e.key).toBeLessThanOrEqual(0.01)
  } else {
    for (const e of L.effects) expect(e.gain, e.key).toBeLessThanOrEqual(0.01)
    expect(L.keys.length).toBe(2)
  }
}

describe('the limit is found by test', () => {
  it('V3 office on an 8 m road, no station: no single rule; the road class and the office rule together', () => {
    const o = computeLocal(rect(60, 50), [road(8)], { ...condo, use: 'office', nearestStationM: 2000 })
    check(o)
    expect(o.limit!.together).toBe(true)
    expect(siteSentence(o, 8)).toMatch(/several rules together/)
    expect(siteSentence(o, 8)).toMatch(/office rule/)
  }, 120000)
  it('V4: the 8 m road is not named, since a 10 m road allows nothing larger', () => {
    const rear = { line: [[-100, 25.9 + 2], [173.8, 25.9 + 2]], width: 4, fronting: false } as never
    const o = computeLocal(rect(73.8, 25.9), [road(8), rear], condo)
    check(o)
    expect(o.limit!.keys.some((k) => k.startsWith('road-') || k === 'class')).toBe(false)
    expect(siteSentence(o, 8)).not.toMatch(/8 m road/)
  }, 120000)
  it('the 30 m road case is limited by FAR alone', () => {
    const o = computeLocal(rect(40, 42.6), [road(30)], condo)
    check(o)
    expect(o.limit!.keys[0]).toBe('far')
  }, 120000)
  it('20 random plots: every named rule grows A by over 1% alone, in order; none left out does', () => {
    for (let seed = 7100; seed < 7120; seed++) {
      const p = randomPlot(seed)
      const o = computeLocal(p.ring, [p.road], { use: p.use, units: null, nearestStationM: p.station, overrun: 3, floorHeight: 3 } as never)
      if (o.designs.length) check(o)
    }
  }, 600000)
})
