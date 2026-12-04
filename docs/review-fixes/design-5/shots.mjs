// Design step 5 screenshots at 1366x768. Usage: node shots.mjs <base url> <out dir>
import { chromium } from '/Users/amoghbajpai/Projects/gm-assignment/node_modules/playwright-core/index.mjs'
const [base, out] = [process.argv[2].replace(/\/$/, ''), process.argv[3]]
const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage({ viewport: { width: 1366, height: 768 } })
await p.goto(base + '/?debug'); await p.waitForFunction(() => window.__map?.loaded() && window.__store)
await p.getByRole('button', { name: 'Skip', exact: true }).click(); await p.waitForTimeout(1500)
await p.getByRole('button', { name: /Draw your own plot/ }).click(); await p.waitForTimeout(500)
const got = p.getByRole('button', { name: 'Got it' }); if (await got.count()) await got.click()
await p.waitForTimeout(1200)
await p.evaluate(() => window.__map.jumpTo({ center: [100.57014, 13.73570], zoom: 18.3, pitch: 0, bearing: 0 })); await p.waitForTimeout(600)
  const bx = await p.locator('.map .maplibregl-canvas').first().boundingBox(); const c = { x: bx.x + bx.width / 2, y: bx.y + bx.height / 2 }
for (const [x, y] of [[-128, -110], [40, -110], [40, 110], [-128, 110]]) { await p.mouse.click(c.x + x, c.y + y); await p.waitForTimeout(250) }
await p.keyboard.press('Enter'); await p.waitForTimeout(3000)
await p.getByRole('group', { name: 'Quick picks' }).getByRole('button', { name: '12 m' }).click()
await p.getByRole('button', { name: 'Use this road' }).click(); await p.waitForTimeout(3000)
await p.getByRole('button', { name: 'Skip to the result' }).click(); await p.waitForTimeout(2500)
await p.screenshot({ path: `${out}/1-result-card-toolbar.png` })
await p.locator('[data-tb="right"]').hover(); await p.waitForTimeout(300)
await p.screenshot({ path: `${out}/2-toolbar-tooltip.png` })
await p.locator('li[data-rule="R-55-cl44"] .rcd-i').first().click(); await p.waitForTimeout(1900)
await p.screenshot({ path: `${out}/3-height-line-i-replay.png` }); await p.waitForTimeout(3500)
await p.locator('.rcd-why summary').click(); await p.waitForTimeout(300)
await p.screenshot({ path: `${out}/4-why-neighbours-taller.png` })
await p.getByRole('group', { name: 'Options' }).getByRole('button', { name: /Option B/ }).click().catch(() => {}); await p.waitForTimeout(1200)
await p.evaluate(() => window.__store.getState().setFloorMarks(true)); await p.waitForTimeout(800)
await p.screenshot({ path: `${out}/5-option-b-floor-markers.png` })
await b.close()
