const { chromium } = require('playwright-core')
const fs = require('fs')
const OUT = process.argv[2]
const exe = require('os').homedir() + '/Library/Caches/ms-playwright/chromium-1255/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'
;(async () => {
  const b = await chromium.launch({ executablePath: exe, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const p = await b.newPage({ viewport: { width: 1366, height: 768 } })
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message))
  await p.goto((process.env.BASE || 'https://assignment.amoghbajpai.com') + '/?debug', { waitUntil: 'networkidle' })
  await p.waitForFunction(() => window.__map && window.__map.loaded(), null, { timeout: 30000 })
  await p.evaluate(() => window.__map.jumpTo({ center: [100.5715, 13.7375], zoom: 17, pitch: 0, bearing: 0 }))
  await p.waitForTimeout(3000)
  // Soi 39 centreline from the vector tiles
  const road = await p.evaluate(() => {
    const fs = window.__map.querySourceFeatures('openmaptiles', { sourceLayer: 'transportation_name' })
      .filter((f) => /(Sukhumvit|สุขุมวิท)\s*39/i.test((f.properties.name || '') + ' ' + (f.properties['name:en'] || '') + ' ' + (f.properties['name:latin'] || '')))
    return fs.map((f) => ({ name: f.properties.name, en: f.properties['name:en'], type: f.geometry.type, coords: f.geometry.type === 'LineString' ? f.geometry.coordinates : f.geometry.coordinates.flat() }))
  })
  console.log('Soi 39 features:', road.length, road.slice(0, 3).map((r) => `${r.name} / ${r.en} (${r.coords.length} pts)`).join(' | '))
  const pts = road.flatMap((r) => r.coords)
  // segment nearest lat 13.7375
  let best = null
  for (const r of road) for (let i = 0; i + 1 < r.coords.length; i++) {
    const a = r.coords[i], c = r.coords[i + 1], mid = (a[1] + c[1]) / 2
    const len = Math.hypot((c[0] - a[0]) * 108150, (c[1] - a[1]) * 110637)
    if (len > 30 && (!best || Math.abs(mid - 13.7375) < Math.abs(best.mid - 13.7375))) best = { a, c, mid, len }
  }
  console.log('segment', JSON.stringify(best))
  const plot = await p.evaluate(({ a, c }) => {
    const M = [108150, 110637]
    const dx = (c[0] - a[0]) * M[0], dy = (c[1] - a[1]) * M[1], L = Math.hypot(dx, dy)
    let t = [dx / L, dy / L], n = [t[1], -t[0]] // right of the direction
    if (n[0] < 0) n = [-n[0], -n[1]] // east side of the soi
    const m0 = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]
    const P = (s, d) => [m0[0] + (t[0] * s + n[0] * d) / M[0], m0[1] + (t[1] * s + n[1] * d) / M[1]]
    // front boundary 4 m off the centreline (an 8 m soi); 40 m frontage, 60 m deep; front drawn as two edges
    const fl = P(-20, 4), fm = P(0, 4.6), fr = P(20, 4), br = P(20, 64), bl = P(-20, 64)
    return { pts: [br, bl, fl, fm, fr], frontMid: P(-10, 4.3) }
  }, best)
  await p.getByRole('button', { name: /Draw plot/ }).click()
  await p.waitForTimeout(700)
  await p.evaluate(({ c }) => window.__map.jumpTo({ center: c, zoom: 18.2, pitch: 0, bearing: 0 }), { c: plot.pts[2] })
  await p.waitForTimeout(2500)
  const box = await p.locator('main canvas.maplibregl-canvas').boundingBox()
  const px = async (ll) => { const q = await p.evaluate((ll) => window.__map.project(ll), ll); return [box.x + q.x, box.y + q.y] }
  for (const ll of plot.pts) { const [x, y] = await px(ll); await p.mouse.click(x, y); await p.waitForTimeout(250) }
  { const [x, y] = await px(plot.pts[0]); await p.mouse.click(x, y); await p.waitForTimeout(1200) }
  { const [x, y] = await px(plot.frontMid); await p.mouse.click(x, y); await p.waitForTimeout(600) }
  await p.waitForTimeout(1500)
  const rep = await p.evaluate(() => {
    const m = window.__map
    const ring = m.getSource('plot').serialize().data.geometry.coordinates[0].slice(0, -1)
    const M = [108150, 110637], o = ring[0]
    const L = (q) => [(q[0] - o[0]) * M[0], (q[1] - o[1]) * M[1]]
    const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1; const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy) }
    const out = []
    const feats = m.querySourceFeatures('openmaptiles', { sourceLayer: 'transportation' })
    const seen = new Set()
    for (let e = 0; e < ring.length; e++) {
      const A = L(ring[e]), B = L(ring[(e + 1) % ring.length]), ex = B[0] - A[0], ey = B[1] - A[1], el = Math.hypot(ex, ey)
      for (const f of feats) {
        const lines = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.type === 'MultiLineString' ? f.geometry.coordinates : []
        for (const ln of lines) for (let k = 0; k + 1 < ln.length; k++) {
          const a = L(ln[k]), b = L(ln[k + 1]), sx = b[0] - a[0], sy = b[1] - a[1], sl = Math.hypot(sx, sy)
          if (sl < 1e-6) continue
          const ang = Math.acos(Math.min(1, Math.abs(ex * sx + ey * sy) / (el * sl))) * 180 / Math.PI
          let dmin = 1e9
          for (let s = 0.1; s <= 0.9001; s += 0.1) dmin = Math.min(dmin, segD([A[0] + ex * s, A[1] + ey * s], a, b))
          if (dmin <= 12 && ang <= 30) {
            const key = e + '|' + JSON.stringify(f.properties)
            if (seen.has(key)) continue; seen.add(key)
            out.push({ edge: e + 1, dist: +dmin.toFixed(1), angle: +ang.toFixed(0), props: f.properties })
          }
        }
      }
    }
    const names = m.querySourceFeatures('openmaptiles', { sourceLayer: 'transportation_name' }).filter((f) => {
      return true }).length
    return { ring, out, names }
  })
  for (const r of rep.out) console.log('edge', r.edge, 'dist', r.dist, 'angle', r.angle, JSON.stringify(r.props))
  // names for nearby features from transportation_name
  const nm = await p.evaluate(() => {
    const m = window.__map
    const ring = m.getSource('plot').serialize().data.geometry.coordinates[0].slice(0, -1)
    const M = [108150, 110637], o = ring[0]
    const L = (q) => [(q[0] - o[0]) * M[0], (q[1] - o[1]) * M[1]]
    const cx = ring.reduce((s, q) => s + q[0], 0) / ring.length, cy = ring.reduce((s, q) => s + q[1], 0) / ring.length
    const C = L([cx, cy])
    return m.querySourceFeatures('openmaptiles', { sourceLayer: 'transportation_name' }).map((f) => {
      const ls = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates
      let d = 1e9; for (const ln of ls) for (const q of ln) { const P = L(q); d = Math.min(d, Math.hypot(P[0] - C[0], P[1] - C[1])) }
      return { d: Math.round(d), p: f.properties }
    }).filter((x) => x.d < 80).sort((a, b) => a.d - b.d).slice(0, 8)
  })
  for (const x of nm) console.log('name within 80 m of plot centre:', x.d, 'm', JSON.stringify(x.p))
  await b.close()
})()
