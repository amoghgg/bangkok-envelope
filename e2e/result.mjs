// Design step 5: after the result. Usage: node e2e/result.mjs <base url>
import { chromium } from 'playwright'
const BASE = (process.argv[2] || 'http://localhost:4173').replace(/\/$/, '')
const browser = await chromium.launch()
let fails = 0
const ok = (cond, name, extra = '') => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? `  (${extra})` : ''}`); if (!cond) fails++ }

async function fresh(reducedMotion) {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion })
  const errors = []; page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(`${BASE}/?debug`)
  await page.waitForFunction(() => window.__map?.loaded() && window.__drawing && window.__store, null, { timeout: 30000 })
  const skip = page.getByRole('button', { name: 'Skip', exact: true }); if (await skip.count()) await skip.click()
  await page.waitForTimeout(1200)
  await page.getByRole('button', { name: /Draw your own plot/ }).click()
  const got = page.getByRole('button', { name: 'Got it' }); await page.waitForTimeout(400); if (await got.count()) await got.click()
  await page.waitForTimeout(900)
  await page.evaluate(() => window.__map.jumpTo({ center: [100.57014, 13.73570], zoom: 18.3, pitch: 0, bearing: 0 })); await page.waitForTimeout(600)
  const b = await page.locator('.map .maplibregl-canvas').first().boundingBox(); const c = { x: b.x + b.width / 2, y: b.y + b.height / 2 }
  for (const [x, y] of [[-128, -110], [40, -110], [40, 110], [-128, 110]]) { await page.mouse.click(c.x + x, c.y + y); await page.waitForTimeout(250) }
  await page.keyboard.press('Enter'); await page.waitForTimeout(2500)
  if (await page.evaluate(() => window.__store.getState().frontEdge === null)) { await page.mouse.click(c.x - 128, c.y); await page.waitForTimeout(300) }
  await page.getByRole('group', { name: 'Quick picks' }).getByRole('button', { name: '12 m' }).click()
  await page.getByRole('button', { name: 'Use this road' }).click()
  await page.waitForFunction(() => window.__store.getState().output !== null, null, { timeout: 15000 }).catch(() => {})
  await page.getByRole('button', { name: 'Skip to the result' }).click().catch(() => {})
  await page.waitForTimeout(800)
  return { page, errors }
}
const st = (page, f) => page.evaluate(f)
const sane = (page) => page.evaluate(() => { const s = window.__store.getState(); return s.stepMesh === null && s.designsHidden === null })

try {
  const { page, errors } = await fresh('no-preference')
  const card = page.locator('[data-result-card]')
  ok(await card.isVisible().catch(() => false), 'the result card floats on the map after the build is skipped')
  const box = await card.boundingBox().catch(() => null)
  ok(!!box && box.x >= 24 && box.y >= 24 && box.x + box.width <= 1366 - 24 && box.y + box.height <= 768 - 24, 'the card stays 24 px inside the window', box ? `${Math.round(box.x)},${Math.round(box.y)} ${Math.round(box.width)}x${Math.round(box.height)}` : '')
  ok((await page.locator('[data-verdict]').textContent().catch(() => '') ?? '').length > 10, 'the verdict is on the card')
  const opts = page.getByRole('group', { name: 'Options' })
  if (await opts.count()) {
    const sumA = await page.locator('[data-live-sum]').textContent()
    await opts.getByRole('button', { name: /Option B/ }).click(); await page.waitForTimeout(400)
    ok(await st(page, () => window.__store.getState().shownDesign) === 'B' && (await page.locator('[data-live-sum]').textContent()) !== sumA, 'Option B shows Design B and its sum')
    await opts.getByRole('button', { name: /Option A/ }).click(); await page.waitForTimeout(400)
  } else ok(true, 'one design only: no option buttons')
  const why = page.locator('.rcd-why summary'); await why.click().catch(() => {})
  ok(/12\.0 m road/.test(await page.locator('.rcd-why p').textContent().catch(() => '') ?? ''), '"Why are neighbours taller" answers with this plot\'s road')
  // The i on the height line moves the camera, replays that rule and explains it.
  await page.evaluate(() => window.__map.jumpTo({ bearing: window.__map.getBearing() + 120 })); await page.waitForTimeout(200)
  const bearing0 = await st(page, () => window.__map.getBearing())
  await page.locator('li[data-rule="R-55-cl44"] .rcd-i').first().click(); await page.waitForTimeout(200)
  ok(await st(page, () => window.__store.getState().stepMesh !== null && window.__store.getState().designsHidden === 'replay'), 'the height-line i replays that rule on the map')
  ok(await page.locator('[data-explain]').isVisible().catch(() => false), 'and explains it')
  await page.waitForTimeout(1600)
  ok(Math.abs((await st(page, () => window.__map.getBearing())) - bearing0) > 1, 'and moves the camera to look from the road')
  await page.waitForTimeout(2500)
  ok(await sane(page), 'the replay ends with the design back')
  // Four i buttons 300 ms apart end in a sane state.
  const is = page.locator('.rcd-i')
  for (const i of [0, 1, 2, 3]) { await is.nth(i).click().catch(() => {}); await page.waitForTimeout(300) }
  ok(await page.locator('[data-explain]').count() === 1, 'four i buttons 300 ms apart: one explanation open')
  await page.waitForTimeout(3800)
  ok(await sane(page), 'four i buttons 300 ms apart: the map ends sane')
  // Toolbar.
  const tb = (id) => page.locator(`[data-tb="${id}"]`)
  ok(await tb('view').getAttribute('data-tip') !== null && await tb('road').getAttribute('data-tip') === 'Change the road', 'toolbar buttons carry tooltips')
  const wasTop = await st(page, () => window.__map.getPitch() < 5)
  await tb('view').click(); await page.waitForTimeout(900)
  ok((await st(page, () => window.__map.getPitch() < 5)) !== wasTop, '2D / 3D switches the view')
  if (await st(page, () => window.__map.getPitch() < 5)) { await tb('view').click(); await page.waitForTimeout(900) } // the rotate tools show in 3D
  const b1 = await st(page, () => window.__map.getBearing())
  await tb('right').click(); await page.waitForTimeout(800)
  const b2 = await st(page, () => window.__map.getBearing())
  ok(Math.abs(((b2 - b1 + 540) % 360) - 180) > 40, 'rotate right turns the view 45°', `${b1.toFixed(0)} -> ${b2.toFixed(0)}`)
  await tb('orbit').click(); await page.waitForTimeout(800)
  const o1 = await st(page, () => window.__map.getBearing()); await page.waitForTimeout(500); const o2 = await st(page, () => window.__map.getBearing())
  ok(o1 !== o2, 'orbit turns the view')
  const mb = await page.locator('.map .maplibregl-canvas').first().boundingBox()
  await page.mouse.click(mb.x + 120, mb.y + mb.height - 80); await page.waitForTimeout(300)
  const o3 = await st(page, () => window.__map.getBearing()); await page.waitForTimeout(400)
  ok(o3 === await st(page, () => window.__map.getBearing()), 'a press on the map stops the orbit')
  // Floor markers: a click on the building.
  await tb('view').click(); await page.waitForTimeout(900) // top view: the building is under the plot's centre
  const ring = await st(page, () => window.__store.getState().output.designs[0].floors[0].ring)
  const ctr = await st(page, () => { const s = window.__store.getState(); const d = s.output.designs.find((x) => x.id === s.shownDesign) ?? s.output.designs[0]; const o = s.output.origin; const r = d.floors[d.floors.length - 1].ring; const cx = r.reduce((a, p) => a + p[0], 0) / r.length, cy = r.reduce((a, p) => a + p[1], 0) / r.length; const k = Math.cos(o[1] * Math.PI / 180); const ll = [o[0] + cx / (111320 * k), o[1] + cy / 110574]; const q = window.__map.project(ll); const b = window.__map.getCanvas().getBoundingClientRect(); return [q.x + b.left, q.y + b.top] })
  await page.mouse.click(ctr[0], ctr[1]); await page.waitForTimeout(500)
  ok(await st(page, () => window.__store.getState().floorMarks) === true, 'a click on the building shows floor markers', `${ring.length} corners`)
  ok(errors.length === 0, 'no page errors', errors.join(' | ').slice(0, 200))
  await page.close()

  const p2 = await fresh('reduce')
  await p2.page.locator('li[data-rule="R-55-cl44"] .rcd-i').first().click(); await p2.page.waitForTimeout(100)
  const mA = await st(p2.page, () => { const m = window.__store.getState().stepMesh; return m ? m.positions.length : 0 }); await p2.page.waitForTimeout(900)
  const mB = await st(p2.page, () => { const m = window.__store.getState().stepMesh; return m ? m.positions.length : 0 })
  ok(mA > 0 && mA === mB, 'reduced motion: the rule is shown in its final state at once')
  ok(await p2.page.locator('[data-tb="orbit"]').count() === 0, 'reduced motion: no orbit')
  await p2.page.close()
} catch (e) { ok(false, 'ran to the end', String(e).slice(0, 300)) }
await browser.close()
console.log(fails ? `RESULT FAILED: ${fails}` : 'RESULT PASSED')
process.exit(fails ? 1 : 0)
