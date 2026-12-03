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
  p.on('dialog', (d) => d.accept()); await p.waitForTimeout(12000); await p.getByRole('button', { name: /Draw plot|New plot/ }).click()
  await p.waitForTimeout(700)
  await p.evaluate(({ c }) => window.__map.jumpTo({ center: c, zoom: 18.2, pitch: 0, bearing: 0 }), { c: plot.pts[2] })
  await p.waitForTimeout(2500)
  const box = await p.locator('main canvas.maplibregl-canvas').boundingBox()
  const px = async (ll) => { const q = await p.evaluate((ll) => window.__map.project(ll), ll); return [box.x + q.x, box.y + q.y] }
  for (const ll of plot.pts) { const [x, y] = await px(ll); await p.mouse.click(x, y); await p.waitForTimeout(250) }
  { const [x, y] = await px(plot.pts[0]); await p.mouse.click(x, y); await p.waitForTimeout(1200) }
  { const [x, y] = await px(plot.frontMid); await p.mouse.click(x, y); await p.waitForTimeout(600) }
  const grab = async (re) => (await p.locator('aside').innerText()).split('\n').filter((l) => re.test(l)).join('\n')
  await p.getByPlaceholder('e.g. 8').fill('12'); await p.waitForTimeout(3500)
  console.log('BEFORE\n' + await grab(/The map shows a road|Height within/))
  await p.evaluate(() => { const r = document.querySelector('[role=alert]'); if (r) r.scrollIntoView({ block: 'center' }) })
  await p.screenshot({ path: `${OUT}/browser-warning-before-confirm.png` })
  await p.getByRole('button', { name: 'Not a public road' }).first().click(); await p.waitForTimeout(3500)
  console.log('AFTER\n' + await grab(/The map shows a road|Height within/))
  await p.evaluate(() => { const r = [...document.querySelectorAll('aside [role=row]')].find((e) => /Height within/.test(e.textContent)); if (r) r.scrollIntoView({ block: 'center' }) })
  await p.screenshot({ path: `${OUT}/browser-warning-after-confirm.png` })
  console.log(await grab(/Production build/))
  await b.close()
})()
