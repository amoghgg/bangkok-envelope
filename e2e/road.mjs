// Design step 3: the road card. Usage: node e2e/road.mjs <base url>
import { chromium } from 'playwright'
import { openApp, newPlot } from './open.mjs'
const BASE = (process.argv[2] || 'http://localhost:4173').replace(/\/$/, '')
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
const errors = []; page.on('pageerror', (e) => errors.push(e.message))
let fails = 0
const ok = (cond, name, extra = '') => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? `  (${extra})` : ''}`); if (!cond) fails++ }
const st = (f) => page.evaluate(f)
try {
  await openApp(page, BASE)
  const draw = async (center = [100.57014, 13.73570]) => {
    await newPlot(page)
    await page.evaluate((c) => window.__map.jumpTo({ center: c, zoom: 18.3, pitch: 0, bearing: 0 }), center); await page.waitForTimeout(600)
  const b = await page.locator('.map .maplibregl-canvas').first().boundingBox(); const c = { x: b.x + b.width / 2, y: b.y + b.height / 2 }
    for (const [x, y] of [[-120, -80], [120, -80], [120, 80], [-120, 80]]) { await page.mouse.click(c.x + x, c.y + y); await page.waitForTimeout(250) }
    await page.keyboard.press('Enter'); await page.waitForTimeout(1500)
    return c
  }
  const c = await draw()
  const card = page.locator('[data-road-card]')
  ok(await card.isVisible().catch(() => false), 'the road card opens when the plot closes')
  ok(await st(() => window.__store.getState().output === null), 'nothing is computed before the road is confirmed')
  if (await st(() => window.__store.getState().frontEdge === null)) { await page.mouse.click(c.x, c.y + 80); await page.waitForTimeout(400) }
  ok(await st(() => window.__store.getState().frontEdge !== null), 'a road side is chosen (the map road by default, or a click)')
  ok(await page.getByRole('button', { name: 'Use this road' }).isDisabled().catch(() => false), '"Use this road" waits for a width')
  await page.getByRole('group', { name: 'Quick picks' }).getByRole('button', { name: '10', exact: true }).click().catch(() => {})
  ok((await page.locator('#rc-width').inputValue().catch(() => '')) === '10.00', 'a quick pick fills the width', await page.locator('#rc-width').inputValue().catch(() => ''))
  await page.getByRole('button', { name: 'Wider by half a metre' }).click().catch(() => {})
  ok((await page.locator('#rc-width').inputValue().catch(() => '')) === '10.50', 'the stepper adds 0.5 m')
  await page.getByRole('button', { name: 'Narrower by half a metre' }).click().catch(() => {}); await page.getByRole('button', { name: 'Narrower by half a metre' }).click().catch(() => {})
  ok((await page.locator('#rc-width').inputValue().catch(() => '')) === '9.50', 'the stepper takes off 0.5 m')
  ok(/A road of 10 m or more allows/.test(await page.locator('[data-cap]').textContent().catch(() => '') ?? ''), 'one line says what 10 m unlocks (the caption card)')
  ok(await st(() => window.__store.getState().frontWidth === null), 'stepping does not compute')
  const box = await card.boundingBox().catch(() => null)
  ok(!!box && box.x >= 16 && box.y >= 16 && box.x + box.width <= 1366 - 16 && box.y + box.height <= 768 - 16, 'the card stays 16 px inside the window (the prototype margin)', box ? `${Math.round(box.x)},${Math.round(box.y)} ${Math.round(box.width)}x${Math.round(box.height)}` : 'none')
  await page.getByRole('button', { name: 'Use this road' }).click().catch(() => {}); await page.waitForTimeout(400)
  ok(!(await card.isVisible().catch(() => false)) && await st(() => window.__store.getState().frontWidth === 9.5), '"Use this road" confirms the width and closes the card')
  await page.waitForFunction(() => window.__store.getState().output !== null, null, { timeout: 15000 }).catch(() => {})
  ok(await st(() => window.__store.getState().output !== null), 'then the plot is computed')
  const chip = page.locator('[data-change-road]:visible').first()
  ok(await chip.isVisible().catch(() => false), '"Change the road" is on the map afterwards (the build card, then the toolbar)')
  await chip.click().catch(() => {}); await page.waitForTimeout(300)
  ok(await card.isVisible().catch(() => false) && (await page.locator('#rc-width').inputValue().catch(() => '')) === '9.50', '"Change the road" reopens the card with the width in force')
  await page.getByRole('button', { name: 'Cancel' }).click().catch(() => {}); await page.waitForTimeout(300)
  ok(!(await card.isVisible().catch(() => false)) && await st(() => window.__store.getState().frontWidth === 9.5), 'Cancel leaves the road as it was')
  await chip.click().catch(() => {}); await page.waitForTimeout(300)
  await page.getByRole('button', { name: 'Redraw the plot' }).click().catch(() => {})
  // The drawing guide shows every time drawing starts (4 Dec, 16:10): Got it starts the drawing.
  await page.getByRole('button', { name: 'Got it' }).click({ timeout: 4000 }).catch(() => {})
  // From the 3D view the camera flattens first (0.9 s), then the drawing starts (4 Dec).
  await page.waitForFunction(() => window.__drawing.active(), null, { timeout: 4000 }).catch(() => {})
  ok(await st(() => window.__drawing.active()), '"Redraw the plot" starts a new drawing')
  await page.keyboard.press('Escape'); await page.waitForTimeout(300)
  // Outside ย.10 (Silom): a fixed amber notice and the approximate outline; no road card.
  await draw([100.5300, 13.7280])
  ok(await page.locator('[data-zone-notice]').isVisible().catch(() => false), 'outside ย.10: a fixed amber notice')
  ok(/approximate/.test(await page.locator('[data-zone-notice]').textContent().catch(() => '') ?? ''), 'the outline is labelled approximate')
  ok(await st(() => window.__map.getLayoutProperty('zone-y10', 'visibility') === 'visible'), 'the ย.10 outline is drawn')
  ok(!(await card.isVisible().catch(() => false)), 'no road card outside the zone')
} catch (e) { ok(false, 'ran to the end', String(e).slice(0, 200)) }
ok(errors.length === 0, 'no page errors', errors.join(' | ').slice(0, 200))
await browser.close()
console.log(fails ? `ROAD FAILED: ${fails}` : 'ROAD PASSED')
process.exit(fails ? 1 : 0)
