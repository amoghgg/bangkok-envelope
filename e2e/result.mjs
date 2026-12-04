// After the result (bangkok3.html layout, 4 Dec). Usage: node e2e/result.mjs <base url>
// The panel's options and verdict, each i (camera, replay, caption), four i buttons 300 ms apart, the toolbar
// (2D/3D, rotate, orbit, satellite), the level buttons on a click on the building, and reduced motion.
import { chromium } from 'playwright'
import { openApp, newPlot } from './open.mjs'
const BASE = (process.argv[2] || 'http://localhost:4173').replace(/\/$/, '')
const browser = await chromium.launch()
let fails = 0
const ok = (cond, name, extra = '') => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? `  (${extra})` : ''}`); if (!cond) fails++ }

async function fresh(reducedMotion) {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion })
  const errors = []; page.on('pageerror', (e) => errors.push(e.message))
  await openApp(page, BASE)
  await newPlot(page)
  await page.evaluate(() => window.__map.jumpTo({ center: [100.57014, 13.73570], zoom: 18.3, pitch: 0, bearing: 0 })); await page.waitForTimeout(600)
  const b = await page.locator('.map .maplibregl-canvas').first().boundingBox(); const c = { x: b.x + b.width / 2, y: b.y + b.height / 2 }
  for (const [x, y] of [[-128, -110], [40, -110], [40, 110], [-128, 110]]) { await page.mouse.click(c.x + x, c.y + y); await page.waitForTimeout(250) }
  await page.keyboard.press('Enter'); await page.waitForTimeout(2500)
  if (await page.evaluate(() => window.__store.getState().frontEdge === null)) { await page.mouse.click(c.x - 128, c.y); await page.waitForTimeout(300) }
  await page.getByRole('group', { name: 'Quick picks' }).getByRole('button', { name: '12', exact: true }).click()
  await page.getByRole('button', { name: 'Use this road' }).click()
  await page.waitForFunction(() => window.__store.getState().output !== null, null, { timeout: 15000 }).catch(() => {})
  await page.waitForSelector('[data-build-card]', { timeout: 10000 }).catch(() => {})
  // Through the build quickly: Begin, then Next past step 6.
  for (let i = 0; i < 6; i++) { await page.locator('[data-build-card] .go2').click().catch(() => {}); await page.waitForTimeout(150) }
  await page.waitForTimeout(1500)
  return { page, errors }
}
const st = (page, f) => page.evaluate(f)
const sane = (page) => page.evaluate(() => { const s = window.__store.getState(); return s.stepMesh === null && s.designsHidden === null && !s.stacking })
const cap = (page) => page.locator('[data-cap]').textContent().catch(() => '')

try {
  const { page, errors } = await fresh('no-preference')
  const panel = page.locator('[data-panel]')
  ok(/Design A/.test(await page.locator('#head').textContent().catch(() => '') ?? ''), 'after the build the panel reads "Design A"')
  const box = await panel.boundingBox().catch(() => null)
  ok(!!box && box.x >= 16 && box.y >= 16 && box.x + box.width <= 1366 - 16 && box.y + box.height <= 768 - 16, 'the panel stays inside the window', box ? `${Math.round(box.x)},${Math.round(box.y)} ${Math.round(box.width)}x${Math.round(box.height)}` : '')
  ok((await page.locator('[data-verdict]').textContent().catch(() => '') ?? '').length > 10, 'the verdict is on the panel')
  ok(/^Result · Design A/.test(await cap(page) ?? ''), 'the caption card shows the result')
  const opts = page.getByRole('group', { name: 'Designs' })
  if (await opts.count()) {
    const v0 = await page.locator('[data-panel] .row').nth(4).textContent()
    await opts.getByRole('button').nth(1).click(); await page.waitForTimeout(400)
    ok(await st(page, () => window.__store.getState().shownDesign) === 'B' && /Design B/.test(await page.locator('#head').textContent() ?? '') && (await page.locator('[data-panel] .row').nth(4).textContent()) !== v0, 'option B shows Design B and its figures')
    await opts.getByRole('button').nth(0).click(); await page.waitForTimeout(400)
  } else ok(true, 'one design only: no options')
  // The i on the height row: camera from the side, that rule replayed, its sum in the caption.
  const bearing0 = await st(page, () => window.__map.getBearing())
  await page.locator('[data-panel] .ib').nth(2).click(); await page.waitForTimeout(200)
  ok(await st(page, () => window.__store.getState().stepMesh !== null && window.__store.getState().designsHidden === 'replay'), 'the height i replays that rule on the map')
  ok(/How tall may the front be\?/.test(await cap(page) ?? '') && /12\.0 m road/.test(await cap(page) ?? ''), 'and explains it with this road', (await cap(page))?.slice(0, 80))
  await page.waitForTimeout(1700)
  ok(Math.abs((await st(page, () => window.__map.getBearing())) - bearing0) > 1 && (await st(page, () => window.__map.getPitch())) > 65, 'and looks from the side')
  await page.waitForTimeout(7000)
  ok(await sane(page) && /^Result/.test(await cap(page) ?? ''), 'the replay ends with the design and the result caption back')
  // Four i buttons 300 ms apart end in a sane state.
  const is = page.locator('[data-panel] .ib')
  for (const i of [0, 1, 2, 4]) { await is.nth(i).click().catch(() => {}); await page.waitForTimeout(300) }
  ok(await page.locator('[data-panel] .ib[aria-pressed="true"]').count() === 1 && /How much floor/.test(await cap(page) ?? ''), 'four i buttons 300 ms apart: the last one shows')
  await page.waitForTimeout(400 + 20 * 420 + 4500)
  ok(await sane(page), 'four i buttons 300 ms apart: the map ends sane')
  // Toolbar.
  const tb = (t) => page.locator(`[data-bar] [data-title="${t}"]`)
  const wasTop = await st(page, () => window.__map.getPitch() < 5)
  await tb('Switch between 2D and 3D').click(); await page.waitForTimeout(1200)
  ok((await st(page, () => window.__map.getPitch() < 5)) !== wasTop, '2D / 3D switches the view')
  if (await st(page, () => window.__map.getPitch() < 5)) { await tb('Switch between 2D and 3D').click(); await page.waitForTimeout(1200) }
  const b1 = await st(page, () => window.__map.getBearing())
  await tb('Rotate right').click(); await page.waitForTimeout(800)
  const b2 = await st(page, () => window.__map.getBearing())
  ok(Math.abs(((b2 - b1 + 540) % 360) - 180) > 40, 'rotate right turns the view 45°', `${b1.toFixed(0)} -> ${b2.toFixed(0)}`)
  await tb('Orbit around the building').click(); await page.waitForTimeout(800)
  const o1 = await st(page, () => window.__map.getBearing()); await page.waitForTimeout(500); const o2 = await st(page, () => window.__map.getBearing())
  ok(o1 !== o2, 'orbit turns the view')
  const mb = await page.locator('.map .maplibregl-canvas').first().boundingBox()
  await page.mouse.click(mb.x + 120, mb.y + mb.height - 300); await page.waitForTimeout(300)
  const o3 = await st(page, () => window.__map.getBearing()); await page.waitForTimeout(400)
  ok(o3 === await st(page, () => window.__map.getBearing()), 'a press on the map stops the orbit')
  // 4 Dec 19:45: closing the plot switches to the satellite photograph; the toolbar switches back and forth.
  ok(await st(page, () => window.__store.getState().satellite && window.__map.getPaintProperty('sat', 'raster-opacity') > 0.95), 'after drawing, the satellite photograph is on')
  await tb('Switch to the plan map').click(); await page.waitForTimeout(1800)
  ok(await st(page, () => window.__map.getPaintProperty('sat', 'raster-opacity') < 0.05), 'the toolbar switches to the plan')
  await tb('Switch to the satellite photograph').click(); await page.waitForTimeout(1800)
  ok(await st(page, () => window.__map.getPaintProperty('sat', 'raster-opacity') > 0.95 && window.__map.getLayoutProperty('b3d', 'visibility') === 'visible'), 'and back to the satellite photograph, with its 3D buildings')
  await tb('Switch to the plan map').click(); await page.waitForTimeout(1800)
  // Level buttons: a click on the building (top view: the building stands over the plot's centre).
  await tb('Switch between 2D and 3D').click(); await page.waitForTimeout(1200)
  const ctr = await st(page, () => { const s = window.__store.getState(); const d = s.output.designs.find((x) => x.id === s.shownDesign) ?? s.output.designs[0]; const o = s.output.origin; const r = d.floors[d.floors.length - 1].ring; const cx = r.reduce((a, p) => a + p[0], 0) / r.length, cy = r.reduce((a, p) => a + p[1], 0) / r.length; const k = Math.cos(o[1] * Math.PI / 180); const ll = [o[0] + cx / (111320 * k), o[1] + cy / 110574]; const q = window.__map.project(ll); const b = window.__map.getCanvas().getBoundingClientRect(); return [q.x + b.left, q.y + b.top] })
  await page.mouse.click(ctr[0], ctr[1]); await page.waitForTimeout(500)
  const n = await page.locator('.lvb').count()
  ok(n > 0 && n === await st(page, () => window.__store.getState().output.designs[0].floors.length), 'a click on the building shows one level button per floor', `${n}`)
  await page.locator('.lvb').nth(2).click().catch(() => {}); await page.waitForTimeout(300)
  ok(await st(page, () => window.__store.getState().hiFloor === 2) && /^Floor 3/.test(await cap(page) ?? ''), 'a level button picks that floor', `hi ${await st(page, () => window.__store.getState().hiFloor)}, cap ${(await cap(page))?.slice(0, 40)}`)
  ok(errors.length === 0, 'no page errors', errors.join(' | ').slice(0, 200))
  await page.close()

  const p2 = await fresh('reduce')
  await p2.page.locator('[data-panel] .ib').nth(2).click(); await p2.page.waitForTimeout(100)
  const mA = await st(p2.page, () => { const m = window.__store.getState().stepMesh; return m ? m.positions.length : 0 }); await p2.page.waitForTimeout(900)
  const mB = await st(p2.page, () => { const m = window.__store.getState().stepMesh; return m ? m.positions.length : 0 })
  ok(mA > 0 && mA === mB, 'reduced motion: the rule is shown in its final state at once')
  ok(await p2.page.locator('[data-bar] [data-title="Orbit around the building"]').count() === 0, 'reduced motion: no orbit')
  await p2.page.close()
} catch (e) { ok(false, 'ran to the end', String(e).slice(0, 300)) }
await browser.close()
console.log(fails ? `RESULT FAILED: ${fails}` : 'RESULT PASSED')
process.exit(fails ? 1 : 0)
