// Amogh (4 Dec, 20:40): the Choose this design sheet shows the building's actual layout (a plan, north up, to
// scale), and lets you save it as a JPG and save the coordinates (CSV and GeoJSON). Display only: every shape is
// the engine's own (plot, buildable footprint, each floor clipped to that footprint, as the map draws them).
import polygonClipping from 'polygon-clipping'
import type { AppState } from '../state/store'
import type { EngineOutput } from '../state/engineClient'
import { toLngLat, toLocal } from '../state/localFrame'

type Design = EngineOutput['designs'][number]
type P = [number, number]
type S = Pick<AppState, 'output' | 'plotRing' | 'frontEdges' | 'frontWidth'>

export type PlanGeometry = {
  origin: P
  plot: P[]
  footprint: P[] | null
  floors: { floor: number; base: number; top: number; rings: P[][] }[]
  road: { band: P[][]; edge: P[]; width: number } | null
}

const close = (r: P[]) => [...r, r[0]]

/** The plan's shapes in local metres (x east, y north) around the engine's origin. */
export function planGeometry(s: S, d: Design): PlanGeometry | null {
  const o = s.output
  if (!o || !s.plotRing || !o.origin) return null
  const origin = o.origin as P
  const plot = toLocal(s.plotRing, origin).ring as P[]
  const fp = (o.footprint && o.footprint.length >= 3 ? o.footprint : null) as P[] | null
  const floors = d.floors.map((f, k) => {
    let rings: P[][] = [f.ring as P[]]
    if (fp) {
      try { rings = (polygonClipping.intersection([close(f.ring as P[])], [close(fp)]) as P[][][]).map((poly) => poly[0].slice(0, -1) as P[]) } catch { rings = [] }
    }
    return { floor: k + 1, base: f.z0, top: f.z1, rings }
  })
  let road: PlanGeometry['road'] = null
  if (s.frontEdges.length && s.frontWidth) {
    const n = plot.length
    const cx = plot.reduce((a, p) => a + p[0], 0) / n, cy = plot.reduce((a, p) => a + p[1], 0) / n
    const edge = [...s.frontEdges.map((i) => plot[i]), plot[(s.frontEdges[s.frontEdges.length - 1] + 1) % n]]
    const band = s.frontEdges.map((i) => {
      const a = plot[i], b = plot[(i + 1) % n]
      const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1
      let nx = dy / L, ny = -dx / L
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2
      if ((mx - cx) * nx + (my - cy) * ny < 0) { nx = -nx; ny = -ny }
      const w = s.frontWidth!
      return [a, b, [b[0] + nx * w, b[1] + ny * w], [a[0] + nx * w, a[1] + ny * w]] as P[]
    })
    road = { band, edge, width: s.frontWidth }
  }
  return { origin, plot, footprint: fp, floors, road }
}

const niceScale = (span: number) => [5, 10, 20, 25, 50, 100, 200].find((v) => v >= span / 5) ?? 200

/** The plan as an SVG string, fitted to w × h, north up. Used on the sheet and for the JPG. */
export function planSvg(g: PlanGeometry, { w, h, font = 'Inter, Arial, sans-serif' }: { w: number; h: number; font?: string }): string {
  const pts = [...g.plot, ...(g.road?.band.flat() ?? [])]
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1])
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
  const pad = 28
  const k = Math.min((w - 2 * pad) / (x1 - x0 || 1), (h - 2 * pad - 18) / (y1 - y0 || 1))
  const ox = (w - (x1 - x0) * k) / 2, oy = (h - 18 - (y1 - y0) * k) / 2
  const X = (p: P) => `${(ox + (p[0] - x0) * k).toFixed(1)},${(oy + (y1 - p[1]) * k).toFixed(1)}`
  const path = (r: P[]) => `M${r.map(X).join('L')}Z`
  const top = g.floors.length ? g.floors[g.floors.length - 1] : null
  const ground = g.floors[0]
  const parts: string[] = []
  parts.push(`<rect width="${w}" height="${h}" fill="#FEFEFE"/>`)
  if (g.road) {
    parts.push(`<g data-plan="road">${g.road.band.map((b) => `<path d="${path(b)}" fill="#E4E1DB"/>`).join('')}<path d="M${g.road.edge.map(X).join('L')}" fill="none" stroke="#1C1B1A" stroke-width="3.5" stroke-linecap="round"/></g>`)
    const b = g.road.band[0], m: P = [(b[2][0] + b[3][0] + b[0][0] + b[1][0]) / 4, (b[2][1] + b[3][1] + b[0][1] + b[1][1]) / 4]
    const [mx, my] = X(m).split(',').map(Number)
    // Along the road, kept upright.
    const [ax, ay] = X(b[0]).split(',').map(Number), [bx, by] = X(b[1]).split(',').map(Number)
    let ang = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI
    if (ang > 90) ang -= 180; else if (ang < -90) ang += 180
    parts.push(`<text x="${mx}" y="${my}" dy="4" transform="rotate(${ang.toFixed(1)} ${mx} ${my})" text-anchor="middle" font-family="${font}" font-size="11" fill="#55534F">${g.road.width} m road</text>`)
  }
  parts.push(`<path data-plan="plot" d="${path(g.plot)}" fill="#EEF5EF" stroke="#004E23" stroke-width="1.6"/>`)
  if (g.footprint) parts.push(`<path data-plan="footprint" d="${path(g.footprint)}" fill="none" stroke="#1E7F3A" stroke-width="1.2" stroke-dasharray="5 3"/>`)
  if (ground) parts.push(`<g data-plan="building">${ground.rings.map((r) => `<path d="${path(r)}" fill="#3B6E9E" fill-opacity=".88" stroke="#1F4466" stroke-width="1.2"/>`).join('')}${top && top !== ground ? top.rings.map((r) => `<path d="${path(r)}" fill="none" stroke="#FEFEFE" stroke-width="1" stroke-dasharray="3 2"/>`).join('') : ''}</g>`)
  // North arrow, top right.
  parts.push(`<g data-plan="north" transform="translate(${w - 20},22)"><path d="M0,-12 L6,6 L0,2 L-6,6 Z" fill="#1C1B1A"/><text y="18" text-anchor="middle" font-family="${font}" font-size="10" font-weight="600" fill="#1C1B1A">N</text></g>`)
  // Scale bar, bottom left.
  const sv = niceScale(x1 - x0), L = sv * k
  parts.push(`<g data-plan="scale" transform="translate(${pad},${h - 14})"><path d="M0,0H${L.toFixed(1)}M0,-4V0M${L.toFixed(1)},-4V0" stroke="#1C1B1A" stroke-width="1.4" fill="none"/><text x="${(L + 6).toFixed(1)}" y="3" font-family="${font}" font-size="10" fill="#1C1B1A">${sv} m</text></g>`)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Plan of the plot and the building, north up, to scale">${parts.join('')}</svg>`
}

const f7 = (v: number) => v.toFixed(7)
const lls = (g: PlanGeometry, r: P[]) => toLngLat(r, g.origin) as P[]

/** Every corner, one row each: the plot, the road side, the buildable footprint and each floor with its heights. */
export function coordinatesCsv(s: S, d: Design): string {
  const g = planGeometry(s, d)
  const rows = ['shape,floor,base_m,top_m,vertex,longitude,latitude']
  if (!g) return rows.join('\n') + '\n'
  const add = (shape: string, r: P[], floor = '', base = '', top = '') => lls(g, r).forEach(([x, y], i) => rows.push(`${shape},${floor},${base},${top},${i + 1},${f7(x)},${f7(y)}`))
  add('plot', g.plot)
  if (g.road) add('road side', g.road.edge)
  if (g.footprint) add('buildable footprint', g.footprint)
  for (const f of g.floors) for (const r of f.rings) add('building', r, String(f.floor), f.base.toFixed(2), f.top.toFixed(2))
  return rows.join('\n') + '\n'
}

/** The same shapes as GeoJSON (WGS84 longitude, latitude), for GIS tools. */
export function coordinatesGeoJSON(s: S, d: Design): string {
  const g = planGeometry(s, d)
  const ring = (r: P[]) => { const x = lls(g!, r); return [...x, x[0]] }
  const features: object[] = []
  if (g) {
    features.push({ type: 'Feature', properties: { shape: 'plot' }, geometry: { type: 'Polygon', coordinates: [ring(g.plot)] } })
    if (g.road) features.push({ type: 'Feature', properties: { shape: 'road side', road_width_m: g.road.width }, geometry: { type: 'LineString', coordinates: lls(g, g.road.edge) } })
    if (g.footprint) features.push({ type: 'Feature', properties: { shape: 'buildable footprint' }, geometry: { type: 'Polygon', coordinates: [ring(g.footprint)] } })
    for (const f of g.floors) for (const r of f.rings) features.push({ type: 'Feature', properties: { shape: 'building', design: d.id, floor: f.floor, base_m: +f.base.toFixed(2), top_m: +f.top.toFixed(2) }, geometry: { type: 'Polygon', coordinates: [ring(r)] } })
  }
  return JSON.stringify({ type: 'FeatureCollection', features }, null, 1)
}
