// Pillar 3, item 1: undo and redo of the user's inputs. The history holds input snapshots, never engine output.
import { beforeEach, describe, expect, it } from 'vitest'
import { History, pickInputs, changedKeys, connectHistory } from '../history'
import { useStore, buildInput } from '../store'
import { PRESETS, edgeNearest } from '../presets'
import { normaliseRing } from '../geom'
import type { LngLat } from '../localFrame'

describe('History (pure)', () => {
  it('undo and redo walk the snapshots; a new change drops the redo branch', () => {
    const h = new History('a')
    h.commit('b', 'x', 0)
    h.commit('c', 'y', 10_000)
    expect(h.undo()).toBe('b')
    expect(h.undo()).toBe('a')
    expect(h.undo()).toBeNull()
    expect(h.redo()).toBe('b')
    h.commit('d', 'z', 20_000)
    expect(h.canRedo).toBe(false)
    expect(h.undo()).toBe('b')
  })
  it('repeated changes to the same inputs in quick succession are one step (typing, a drag)', () => {
    const h = new History(0)
    h.commit(1, 'w', 1000)
    h.commit(12, 'w', 1300)
    h.commit(120, 'w', 1600)
    expect(h.undo()).toBe(0)
    expect(h.canUndo).toBe(false)
  })
  it('the same inputs changed again after a pause are a new step', () => {
    const h = new History(0)
    h.commit(1, 'w', 1000)
    h.commit(2, 'w', 5000)
    expect(h.undo()).toBe(1)
  })
  it('a step never merges into the one before an undo', () => {
    const h = new History(0)
    h.commit(1, 'w', 1000)
    h.undo()
    h.commit(2, 'w', 1100)
    expect(h.undo()).toBe(0)
  })
  it('back() discards the present without a redo step (Esc while drawing)', () => {
    const h = new History('plot')
    h.commit('none', 'p', 0)
    expect(h.back()).toBe('plot')
    expect(h.canRedo).toBe(false)
  })
  it('amend() replaces the present without a step (a change the map made, not the user)', () => {
    const h = new History('a')
    h.commit('b', 'x', 0)
    h.amend('b2')
    expect(h.present).toBe('b2')
    expect(h.undo()).toBe('a')
    expect(h.redo()).toBe('b2')
  })
  it('keeps at most `limit` steps', () => {
    const h = new History(0, 3)
    for (let i = 1; i <= 10; i++) h.commit(i, String(i), i * 10_000)
    let n = 0
    while (h.undo() !== null) n++
    expect(n).toBe(3)
  })
})

const P = PRESETS.find((p) => p.id === 'soi35-12')!
const ring0 = normaliseRing(P.ring)
const st = () => useStore.getState()
const tick = () => new Promise((r) => setTimeout(r, 0))

describe('history wired to the store', () => {
  let ctl: ReturnType<typeof connectHistory>
  beforeEach(() => {
    ctl?.dispose()
    st().setPlot(null, 'new')
    ctl = connectHistory()
  })

  it('design step 3: the road side picked by default (quietly) is part of the closing step, not a step of its own', async () => {
    const { quietly } = await import('../history')
    st().setPlot(ring0, 'new'); await tick()
    quietly(() => st().setFrontEdge(edgeNearest(st().plotRing!, P.frontNear))); await tick()
    expect(st().frontEdge).not.toBeNull()
    ctl.back()
    expect(st().plotRing).toBeNull() // one undo goes back to before the plot, as before the default pick
  })

  it('records inputs only, and undo restores every input and the derived roads', async () => {
    st().setPlot(ring0, 'new'); st().setFrontEdge(edgeNearest(st().plotRing!, P.frontNear)); st().setFrontWidth(12)
    await tick()
    const before = pickInputs(st())
    st().setUse('office'); await tick()
    st().setFloorHeight(4); await tick()
    expect(changedKeys(before, pickInputs(st())).sort()).toEqual(['floorHeight', 'use'])
    expect(ctl.undo()).not.toBeNull()
    expect(st().floorHeight).not.toBe(4)
    expect(st().use).toBe('office')
    ctl.undo()
    expect(st().use).toBe('condo')
    expect(pickInputs(st())).toEqual(before)
    expect(buildInput(st())).not.toBeNull()
    ctl.redo(); ctl.redo()
    expect(st().use).toBe('office')
    expect(st().floorHeight).toBe(4)
  })

  it('an example load (several store calls in one tick) is one step', async () => {
    st().setPlot(ring0, 'new'); st().setFrontEdge(edgeNearest(st().plotRing!, P.frontNear)); st().setFrontWidth(12)
    await tick()
    ctl.undo()
    expect(st().plotRing).toBeNull()
    expect(st().frontWidth).toBeNull()
  })

  it('undo of a new plot brings back the previous plot with its answers', async () => {
    st().setPlot(ring0, 'new'); st().setFrontEdge(edgeNearest(st().plotRing!, P.frontNear)); st().setFrontWidth(12)
    const others = [0, 1, 2, 3].filter((e) => !st().frontEdges.includes(e))
    await tick()
    st().addRoadEdge(others[0]); await tick()
    st().setRoadWidth(others[0], 6); await tick()
    st().setMapRoadEdges([others[1]], { [others[1]]: 'Soi B' }); await tick() // the map, not the user
    st().clearRoadEdge(others[1]); await tick()
    const answered = pickInputs(st())
    st().setPlot(ring0.map(([x, y]) => [x + 0.002, y] as LngLat), 'new'); await tick()
    expect(st().sideRoads).toEqual([])
    const r = ctl.undo()!
    expect(r.plotChanged).toBe(true)
    expect(pickInputs(st())).toEqual(answered)
    expect(st().roads.length).toBe(2) // front road and the marked one, derived again
    expect(st().restoreSeq).toBeGreaterThan(0)
  })

  it('a change the map makes (a stale answer dropped) is not an undo step of its own', async () => {
    st().setPlot(ring0, 'new'); st().setFrontEdge(edgeNearest(st().plotRing!, P.frontNear)); st().setFrontWidth(12)
    await tick()
    const e = [0, 1, 2, 3].find((x) => !st().frontEdges.includes(x))!
    st().setMapRoadEdges([e], { [e]: 'Soi A' }); await tick()
    st().clearRoadEdge(e); await tick()
    st().setMapRoadEdges([e], { [e]: 'Soi Z' }); await tick() // another road there: the answer lapses
    expect(st().clearedEdges).toEqual([])
    ctl.undo() // undoes the user's "not a public road" answer, not the map's change
    expect(st().clearedEdges).toEqual([])
    ctl.undo()
    expect(st().plotRing).toBeNull()
  })

  it('back() returns to the plot before a drawing was started', async () => {
    st().setPlot(ring0, 'new'); st().setFrontEdge(edgeNearest(st().plotRing!, P.frontNear)); st().setFrontWidth(12)
    await tick()
    st().setPlot(null, 'new'); await tick() // "New plot" clears the map first
    const r = ctl.back()!
    expect(r.plotChanged).toBe(true)
    expect(st().plotRing).toEqual(ring0)
    expect(st().frontWidth).toBe(12)
    expect(ctl.canRedo()).toBe(false)
  })
})

describe('design step 2: one gesture is one step', () => {
  it('commits in the same gesture merge however far apart in time; a new gesture is a new step', async () => {
    const { History } = await import('../history')
    const h = new History<number>(0)
    h.commit(1, 'plotRing', 0, 7)
    h.commit(2, 'plotRing', 5000, 7)
    h.commit(3, 'plotRing', 9000, 7)
    expect(h.past).toEqual([0])
    h.commit(4, 'plotRing', 20000, 8)
    expect(h.past).toEqual([0, 3])
  })
})
