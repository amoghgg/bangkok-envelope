// The allowed-space solid (output.mesh) drawn with deck.gl over MapLibre.
// Mesh positions are local metres (x east, y north, z up) about output.origin,
// which is exactly deck.gl's METER_OFFSETS coordinate system.
import { MapboxOverlay } from '@deck.gl/mapbox'
import { COORDINATE_SYSTEM } from '@deck.gl/core'
import { LineLayer, SolidPolygonLayer } from '@deck.gl/layers'
import type { Map as MlMap, IControl } from 'maplibre-gl'

type Mesh = { positions: Float32Array; indices: Uint32Array }
type P3 = [number, number, number]

export interface EnvelopeOverlay {
  set(mesh: Mesh | null, origin: [number, number] | null, visible: boolean): void
  remove(): void
}

function triangles(m: Mesh): P3[][] {
  const p = m.positions
  const v = (i: number): P3 => [p[3 * i], p[3 * i + 1], p[3 * i + 2]]
  const out: P3[][] = []
  for (let k = 0; k + 2 < m.indices.length; k += 3) out.push([v(m.indices[k]), v(m.indices[k + 1]), v(m.indices[k + 2])])
  return out
}

/** Wall quads come as 4 vertices: ground p, ground q, top q, top p (engine envelopeMesh). */
function outline(m: Mesh): { a: P3; b: P3 }[] {
  const p = m.positions
  const out: { a: P3; b: P3 }[] = []
  for (let i = 0; i + 3 < p.length / 3; i++) {
    const z0 = p[3 * i + 2], z1 = p[3 * i + 5]
    if (z0 !== 0 || z1 !== 0 || p[3 * i + 6] !== p[3 * i + 3] || p[3 * i + 10] !== p[3 * i]) continue
    const g0: P3 = [p[3 * i], p[3 * i + 1], 0]
    const t1: P3 = [p[3 * i + 6], p[3 * i + 7], p[3 * i + 8]]
    const t0: P3 = [p[3 * i + 9], p[3 * i + 10], p[3 * i + 11]]
    out.push({ a: t0, b: t1 }, { a: g0, b: t0 })
    i += 3
  }
  return out
}

export function createEnvelopeOverlay(map: MlMap): EnvelopeOverlay {
  const overlay = new MapboxOverlay({ interleaved: false, layers: [] })
  map.addControl(overlay as unknown as IControl)
  return {
    set(mesh, origin, visible) {
      if (!mesh || !origin || !visible || mesh.indices.length === 0) {
        overlay.setProps({ layers: [] })
        return
      }
      const common = { coordinateSystem: COORDINATE_SYSTEM.METER_OFFSETS, coordinateOrigin: [origin[0], origin[1], 0] as [number, number, number] }
      overlay.setProps({
        layers: [
          new SolidPolygonLayer<P3[]>({
            id: 'allowed-space',
            ...common,
            data: triangles(mesh),
            getPolygon: (d) => d,
            _full3d: true,
            filled: true,
            extruded: false,
            getFillColor: [46, 134, 222, 55],
            parameters: { depthWriteEnabled: false },
          }),
          new LineLayer<{ a: P3; b: P3 }>({
            id: 'allowed-space-edges',
            ...common,
            data: outline(mesh),
            getSourcePosition: (d) => d.a,
            getTargetPosition: (d) => d.b,
            getColor: [20, 90, 170, 200],
            getWidth: 1.5,
          }),
        ],
      })
    },
    remove() {
      map.removeControl(overlay as unknown as IControl)
    },
  }
}
