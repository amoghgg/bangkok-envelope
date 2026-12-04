// The 3D scene over MapLibre, drawn with deck.gl (docs/DESIGN.md, 3D view): the allowed space as a
// translucent tint with crisp edges and faint floor contours, its sloping height-line face in the
// height-line colour, the design's lift overrun, and the labels. Positions are local metres
// (x east, y north, z up) about output.origin, which is deck.gl's METER_OFFSETS system.
// Display only: everything here is drawn from engine output; nothing is computed that changes a result.
import { MapboxOverlay } from '@deck.gl/mapbox'
import { COORDINATE_SYSTEM } from '@deck.gl/core'
import { LineLayer, SolidPolygonLayer, TextLayer } from '@deck.gl/layers'
import type { Map as MlMap, IControl } from 'maplibre-gl'

type Mesh = { positions: Float32Array; indices: Uint32Array }
type P3 = [number, number, number]
type RGBA = [number, number, number, number]

export const COLORS = {
  // Design brief (4 Dec): pale green for the allowed space; the law line (height line) in plum, not green,
  // and not the red or amber the checks use for fail and needs review.
  allowed: [0x95, 0xd7, 0xa2] as const,
  heightline: [0x7a, 0x3e, 0x9d] as const,
  A: [57, 73, 171] as const,
  B: [43, 138, 110] as const,
}

export interface SceneLabel { at: P3; text: string; offset?: [number, number] }
export interface Scene {
  mesh: Mesh | null
  origin: [number, number] | null
  showSpace: boolean
  /** bangkok3.html: the space at 0.55 while the rules play, 0.2 around the finished building. */
  strong?: boolean
  /** Views from above: only the outlines, flat on the ground (4 Dec, 18:45). */
  flat?: boolean
  floorHeight: number
  /** The design's top floor ring (local metres), its top and the overrun height above it. */
  overrun?: { ring: [number, number][]; z0: number; z1: number; design: 'A' | 'B' } | null
  labels: SceneLabel[]
}

export interface EnvelopeOverlay {
  set(scene: Scene): void
  remove(): void
}

function triangles(m: Mesh): { tri: P3[]; sloped: boolean }[] {
  const p = m.positions
  const v = (i: number): P3 => [p[3 * i], p[3 * i + 1], p[3 * i + 2]]
  const out: { tri: P3[]; sloped: boolean }[] = []
  for (let k = 0; k + 2 < m.indices.length; k += 3) {
    const a = v(m.indices[k]), b = v(m.indices[k + 1]), c = v(m.indices[k + 2])
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
    const len = Math.hypot(n[0], n[1], n[2]) || 1
    const nz = Math.abs(n[2] / len)
    out.push({ tri: [a, b, c], sloped: nz > 0.05 && nz < 0.98 })
  }
  return out
}

/** Wall quads come as 4 vertices: ground p, ground q, top q, top p (engine envelopeMesh). */
function walls(m: Mesh): { g0: P3; g1: P3; t0: P3; t1: P3 }[] {
  const p = m.positions
  const out: { g0: P3; g1: P3; t0: P3; t1: P3 }[] = []
  for (let i = 0; i + 3 < p.length / 3; i++) {
    const z0 = p[3 * i + 2], z1 = p[3 * i + 5]
    if (z0 !== 0 || z1 !== 0 || p[3 * i + 6] !== p[3 * i + 3] || p[3 * i + 10] !== p[3 * i]) continue
    out.push({
      g0: [p[3 * i], p[3 * i + 1], 0], g1: [p[3 * i + 3], p[3 * i + 4], 0],
      t1: [p[3 * i + 6], p[3 * i + 7], p[3 * i + 8]], t0: [p[3 * i + 9], p[3 * i + 10], p[3 * i + 11]],
    })
    i += 3
  }
  return out
}

function edges(m: Mesh): { a: P3; b: P3 }[] {
  return walls(m).flatMap((w) => [{ a: w.t0, b: w.t1 }, { a: w.g0, b: w.t0 }])
}

/** Faint floor contours on the walls, one per floor height, where the wall reaches it. */
function contours(m: Mesh, fh: number): { a: P3; b: P3 }[] {
  const out: { a: P3; b: P3 }[] = []
  if (!(fh > 0)) return out
  for (const w of walls(m)) {
    const top = Math.min(w.t0[2], w.t1[2])
    for (let z = fh; z < top - 0.01; z += fh) out.push({ a: [w.g0[0], w.g0[1], z], b: [w.g1[0], w.g1[1], z] })
  }
  return out
}

export function createEnvelopeOverlay(map: MlMap): EnvelopeOverlay {
  const overlay = new MapboxOverlay({ interleaved: false, layers: [] })
  map.addControl(overlay as unknown as IControl)
  return {
    set(s) {
      if (!s.origin) { overlay.setProps({ layers: [] }); return }
      const common = { coordinateSystem: COORDINATE_SYSTEM.METER_OFFSETS, coordinateOrigin: [s.origin[0], s.origin[1], 0] as P3 }
      const layers = []
      if (s.flat) {
        if (s.mesh && s.showSpace && s.mesh.indices.length > 0) layers.push(new LineLayer<{ a: P3; b: P3 }>({
          id: 'allowed-space-flat', ...common, data: edges(s.mesh).map((d) => ({ a: [d.a[0], d.a[1], 0.05] as P3, b: [d.b[0], d.b[1], 0.05] as P3 })),
          getSourcePosition: (d) => d.a, getTargetPosition: (d) => d.b, getColor: [0x1e, 0x7f, 0x3a, 230], getWidth: 2,
        }))
      } else if (s.mesh && s.showSpace && s.mesh.indices.length > 0) {
        const tris = triangles(s.mesh)
        const al = COLORS.allowed
        layers.push(
          new SolidPolygonLayer<{ tri: P3[]; sloped: boolean }>({
            id: 'allowed-space', ...common, data: tris, getPolygon: (d) => d.tri, _full3d: true, filled: true, extruded: false,
            getFillColor: (d) => (d.sloped ? [al[0], al[1], al[2], s.strong ? 140 : 51] : [al[0], al[1], al[2], s.strong ? 140 : 51]) as RGBA,
            updateTriggers: { getFillColor: [s.strong] },
            parameters: { depthWriteEnabled: false },
          }),
          new LineLayer<{ a: P3; b: P3 }>({
            id: 'allowed-space-contours', ...common, data: contours(s.mesh, s.floorHeight),
            getSourcePosition: (d) => d.a, getTargetPosition: (d) => d.b, getColor: [0x1e, 0x7f, 0x3a, s.strong ? 60 : 25], getWidth: 1, updateTriggers: { getColor: [s.strong] },
          }),
          new LineLayer<{ a: P3; b: P3 }>({
            id: 'allowed-space-edges', ...common, data: edges(s.mesh),
            getSourcePosition: (d) => d.a, getTargetPosition: (d) => d.b, getColor: [0x1e, 0x7f, 0x3a, s.strong ? 200 : 70], getWidth: 1.5, updateTriggers: { getColor: [s.strong] },
          }),
        )
      }
      if (s.overrun) {
        const c = COLORS[s.overrun.design]
        const o = s.overrun
        layers.push(new SolidPolygonLayer<{ ring: [number, number][] }>({
          id: 'overrun', ...common, data: [{ ring: o.ring }], extruded: true, wireframe: true,
          getPolygon: (d) => d.ring.map(([x, y]) => [x, y, o.z0] as P3), getElevation: o.z1 - o.z0,
          getFillColor: [c[0], c[1], c[2], 60], getLineColor: [c[0], c[1], c[2], 220],
        }))
      }
      if (s.labels.length) {
        layers.push(new TextLayer<SceneLabel>({
          id: 'labels', ...common, data: s.labels, getPosition: (d) => d.at, getText: (d) => d.text, getPixelOffset: (d) => d.offset ?? [0, 0],
          getSize: 12, getColor: [22, 24, 29, 255], fontFamily: 'IBM Plex Sans, system-ui, sans-serif', fontWeight: 500,
          background: true, getBackgroundColor: [255, 255, 255, 235], backgroundPadding: [5, 2],
          getTextAnchor: 'middle', getAlignmentBaseline: 'center', characterSet: 'auto',
        }))
      }
      overlay.setProps({ layers })
    },
    remove() {
      map.removeControl(overlay as unknown as IControl)
    },
  }
}
