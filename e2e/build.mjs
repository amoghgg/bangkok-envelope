// Design step 4: the build plays itself. Usage: node e2e/build.mjs <base url>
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
  await page.getByRole('group', { name: 'Quick picks' }).getByRole('button', { name: '8 m' }).click()
  await page.getByRole('button', { name: 'Use this road' }).click()
  await page.waitForFunction(() => window.__store.getState().output !== null, null, { timeout: 15000 }).catch(() => {})
  await page.waitForTimeout(500)
  return { page, errors }
}
const maxZ = (page) => page.evaluate(() => { const m = window.__store.getState().stepMesh; if (!m) return null; let z = 0; for (let i = 2; i < m.positions.length; i += 3) z = Math.max(z, m.positions[i]); return z })
const floorFilter = (page) => page.evaluate(() => JSON.stringify(window.__map.getFilter('design-floors') ?? null))
const sane = (page) => page.evaluate(() => { const s = window.__store.getState(); return s.stepMesh === null && s.designsHidden === null && window.__map.getFilter('design-floors') == null })

try {
  const { page, errors } = await fresh('no-preference')
  const card = page.locator('[data-build-card]')
  ok(await card.isVisible().catch(() => false), 'confirming the road offers the build')
  ok(await page.getByRole('button', { name: 'Begin' }).isVisible().catch(() => false) && await page.getByRole('button', { name: 'Play all' }).isVisible().catch(() => false), 'Begin and Play all')
  await page.getByRole('button', { name: 'Begin' }).click(); await page.waitForTimeout(250)
  const zEarly = await maxZ(page); await page.waitForTimeout(1400); const zLate = await maxZ(page)
  ok(zEarly !== null && zLate !== null && zEarly < zLate - 1, 'step 1: the allowed space rises', `${zEarly?.toFixed(1)} -> ${zLate?.toFixed(1)} m`)
  ok(/Step 1 of 6/.test(await card.textContent() ?? ''), 'the card numbers the step')
  ok(/× FAR 8 =/.test(await page.locator('[data-build-sum]').textContent().catch(() => '') ?? ''), 'step 1 sum: plot area × FAR')
  ok(await page.evaluate(() => window.__store.getState().designsHidden === 'replay'), 'designs are hidden while the space is shown')
  await page.getByRole('button', { name: 'Next' }).click(); await page.waitForTimeout(300)
  const sumRoad = await page.locator('[data-build-sum]').textContent().catch(() => '')
  ok(/8\.0 m road/.test(sumRoad ?? ''), 'step 2 sum uses the confirmed 8 m road', sumRoad)
  const z2 = await maxZ(page)
  for (let i = 0; i < 3; i++) { await page.getByRole('button', { name: 'Next' }).click(); await page.waitForTimeout(300) }
  const sumHeight = await page.evaluate(() => document.querySelector('[data-build-card]')?.getAttribute('data-step'))
  ok(sumHeight === '5', 'Next walks the steps', `at step ${sumHeight}`)
  ok(z2 !== null, 'each rule step shows a real space')
  await page.getByRole('button', { name: 'Next' }).click(); await page.waitForTimeout(60)
  const f0 = await floorFilter(page)
  const st0 = await page.evaluate(() => window.__store.getState().stacking)
  await page.waitForTimeout(4000)
  const f1 = await floorFilter(page)
  ok(st0 === true && await page.evaluate(() => window.__store.getState().stacking) === false, 'the overrun and labels wait until the floors are all up')
  ok(f0 !== 'null' && f1 === 'null', 'step 6: Design A\'s floors stack, then all show', `${f0} -> ${f1}`)
  ok(/floors ×/.test(await page.locator('[data-build-sum]').textContent().catch(() => '') ?? ''), 'step 6 sum: floors × floor height + overrun')
  await page.getByRole('button', { name: 'Done' }).click(); await page.waitForTimeout(300)
  ok(!(await card.isVisible().catch(() => false)) && await sane(page), 'Done closes the card and shows the result')

  // Play all reaches the end on its own.
  await page.locator('[data-change-road]').click(); await page.waitForTimeout(300)
  ok(!(await card.isVisible().catch(() => false)), '"Change the road" does not replay the build')
  await page.getByRole('button', { name: 'Cancel' }).click().catch(() => {})
  ok(errors.length === 0, 'no page errors', errors.join(' | ').slice(0, 200))
  await page.close()

  const p2 = await fresh('no-preference')
  await p2.page.getByRole('button', { name: 'Play all' }).click()
  await p2.page.waitForTimeout(6 * 2600 + 1500)
  ok(await p2.page.evaluate(() => document.querySelector('[data-build-card]')?.getAttribute('data-step')) === '6', 'Play all reaches step 6 on its own')
  // Any new action cancels cleanly: Begin, Next, Play all, Skip 300 ms apart.
  await p2.page.getByRole('button', { name: 'Done' }).click()
  await p2.page.close()
  const p3 = await fresh('no-preference')
  for (const name of ['Begin', 'Next', 'Play all', 'Skip to the result']) { await p3.page.getByRole('button', { name }).click().catch(() => {}); await p3.page.waitForTimeout(300) }
  await p3.page.waitForTimeout(3000)
  ok(!(await p3.page.locator('[data-build-card]').isVisible().catch(() => false)) && await sane(p3.page), 'Begin, Next, Play all, Skip 300 ms apart: a sane end state')
  // An edit never replays: drag a corner after the build is skipped.
  const ring = await p3.page.evaluate(() => window.__store.getState().plotRing)
  const [cx, cy] = await p3.page.evaluate((q) => { const s = window.__map.project(q); const r = window.__map.getCanvas().getBoundingClientRect(); return [s.x + r.left, s.y + r.top] }, ring[1])
  await p3.page.mouse.move(cx + 2, cy + 2); await p3.page.mouse.down(); await p3.page.mouse.move(cx + 30, cy + 10, { steps: 10 }); await p3.page.mouse.up(); await p3.page.waitForTimeout(2500)
  ok(!(await p3.page.locator('[data-build-card]').isVisible().catch(() => false)), 'an edit does not replay the build')
  ok(p3.errors.length === 0 && p2.errors.length === 0, 'no page errors (play all, cancel)')
  await p3.page.close()

  const p4 = await fresh('reduce')
  await p4.page.getByRole('button', { name: 'Begin' }).click(); await p4.page.waitForTimeout(80)
  const zr = await maxZ(p4.page); await p4.page.waitForTimeout(1200); const zr2 = await maxZ(p4.page)
  ok(zr !== null && zr === zr2, 'reduced motion: the space is shown at its final height at once')
  for (let i = 0; i < 5; i++) { await p4.page.getByRole('button', { name: 'Next' }).click(); await p4.page.waitForTimeout(100) }
  ok(await floorFilter(p4.page) === 'null', 'reduced motion: all floors at once')
  await p4.page.close()
} catch (e) { ok(false, 'ran to the end', String(e).slice(0, 300)) }
await browser.close()
console.log(fails ? `BUILD FAILED: ${fails}` : 'BUILD PASSED')
process.exit(fails ? 1 : 0)
