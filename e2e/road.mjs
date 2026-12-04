// Design step 3: the road card. Usage: node e2e/road.mjs <base url>
import { chromium } from 'playwright'
const BASE = (process.argv[2] || 'http://localhost:4173').replace(/\/$/, '')
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
const errors = []; page.on('pageerror', (e) => errors.push(e.message))
let fails = 0
const ok = (cond, name, extra = '') => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? `  (${extra})` : ''}`); if (!cond) fails++ }
const st = (f) => page.evaluate(f)
try {
  await page.goto(`${BASE}/?debug`)
  await page.waitForFunction(() => window.__map?.loaded() && window.__drawing && window.__store, null, { timeout: 30000 })
  const skip = page.getByRole('button', { name: 'Skip', exact: true }); if (await skip.count()) await skip.click()
  await page.waitForTimeout(1200)
  const draw = async (center = [100.57014, 13.73570]) => {
    await page.getByRole('button', { name: /Draw your own plot|Draw plot|New plot/ }).first().click()
    const got = page.getByRole('button', { name: 'Got it' }); await page.waitForTimeout(400); if (await got.count()) await got.click()
    await page.waitForTimeout(900)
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
  await page.getByRole('group', { name: 'Quick picks' }).getByRole('button', { name: '10 m' }).click().catch(() => {})
  ok((await page.locator('#rc-width').inputValue().catch(() => '')) === '10', 'a quick pick fills the width', await page.locator('#rc-width').inputValue().catch(() => ''))
  await page.getByRole('button', { name: '0.5 m wider' }).click().catch(() => {})
  ok((await page.locator('#rc-width').inputValue().catch(() => '')) === '10.5', 'the stepper adds 0.5 m')
  await page.getByRole('button', { name: '0.5 m narrower' }).click().catch(() => {}); await page.getByRole('button', { name: '0.5 m narrower' }).click().catch(() => {})
  ok((await page.locator('#rc-width').inputValue().catch(() => '')) === '9.5', 'the stepper takes off 0.5 m')
  ok(/A road of 10 m or more allows/.test(await card.textContent().catch(() => '') ?? ''), 'one line says what 10 m unlocks')
  ok(await st(() => window.__store.getState().frontWidth === null), 'stepping does not compute')
  const box = await card.boundingBox().catch(() => null)
  ok(!!box && box.x >= 24 && box.y >= 24 && box.x + box.width <= 1366 - 24 && box.y + box.height <= 768 - 24, 'the card stays 24 px inside the window', box ? `${Math.round(box.x)},${Math.round(box.y)} ${Math.round(box.width)}x${Math.round(box.height)}` : 'none')
  await page.getByRole('button', { name: 'Use this road' }).click().catch(() => {}); await page.waitForTimeout(400)
  ok(!(await card.isVisible().catch(() => false)) && await st(() => window.__store.getState().frontWidth === 9.5), '"Use this road" confirms the width and closes the card')
  await page.waitForFunction(() => window.__store.getState().output !== null, null, { timeout: 15000 }).catch(() => {})
  ok(await st(() => window.__store.getState().output !== null), 'then the plot is computed')
  const chip = page.locator('[data-change-road]')
  ok(await chip.isVisible().catch(() => false), '"Change the road" is on the map afterwards')
  await chip.click().catch(() => {}); await page.waitForTimeout(300)
  ok(await card.isVisible().catch(() => false) && (await page.locator('#rc-width').inputValue().catch(() => '')) === '9.5', '"Change the road" reopens the card with the width in force')
  await page.getByRole('button', { name: 'Cancel' }).click().catch(() => {}); await page.waitForTimeout(300)
  ok(!(await card.isVisible().catch(() => false)) && await st(() => window.__store.getState().frontWidth === 9.5), 'Cancel leaves the road as it was')
  await chip.click().catch(() => {}); await page.waitForTimeout(300)
  await page.getByRole('button', { name: 'Redraw the plot' }).click().catch(() => {}); await page.waitForTimeout(800)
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
