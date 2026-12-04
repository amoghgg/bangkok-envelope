// Design step 3 screenshots at 1366x768. Usage: node shots.mjs <base url> <out dir>
import { chromium } from '/Users/amoghbajpai/Projects/gm-assignment/node_modules/playwright-core/index.mjs'
const [base, out] = [process.argv[2].replace(/\/$/, ''), process.argv[3]]
const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage({ viewport: { width: 1366, height: 768 } })
await p.goto(base + '/?debug'); await p.waitForFunction(() => window.__map?.loaded() && window.__store)
await p.getByRole('button', { name: 'Skip', exact: true }).click(); await p.waitForTimeout(1500)
const draw = async (pts, center = [100.57014, 13.73570]) => {
  await p.getByRole('button', { name: /Draw your own plot/ }).click(); await p.waitForTimeout(500)
  const got = p.getByRole('button', { name: 'Got it' }); if (await got.count()) await got.click()
  await p.waitForTimeout(1200)
  await p.evaluate((c) => window.__map.jumpTo({ center: c, zoom: 18.3, pitch: 0, bearing: 0 }), center); await p.waitForTimeout(600)
  const bx = await p.locator('.map .maplibregl-canvas').first().boundingBox(); const c = { x: bx.x + bx.width / 2, y: bx.y + bx.height / 2 }
  for (const [x, y] of pts) { await p.mouse.click(c.x + x, c.y + y); await p.waitForTimeout(250) }
  await p.keyboard.press('Enter'); await p.waitForTimeout(3500)
}
// A plot beside Soi 35 (east of it), so the map road is picked by default.
await draw([[-128, -110], [40, -110], [40, 110], [-128, 110]])
console.log('front edge picked by default:', await p.evaluate(() => window.__store.getState().frontEdge))
await p.screenshot({ path: `${out}/1-road-card-default-side.png` })
await p.getByRole('group', { name: 'Quick picks' }).getByRole('button', { name: '12 m' }).click(); await p.waitForTimeout(300)
await p.screenshot({ path: `${out}/2-width-picked.png` })
await p.getByRole('button', { name: 'Use this road' }).click(); await p.waitForTimeout(4000)
await p.screenshot({ path: `${out}/3-computed-change-road-chip.png` })
await p.locator('[data-change-road]').click(); await p.waitForTimeout(500)
await p.screenshot({ path: `${out}/4-change-the-road.png` })
await p.getByRole('button', { name: 'Cancel' }).click()
await draw([[-100, -80], [100, -80], [100, 80], [-100, 80]], [100.5300, 13.7280])
await p.evaluate(() => window.__map.easeTo({ zoom: 13.2, duration: 0 })); await p.waitForTimeout(2500)
await p.screenshot({ path: `${out}/5-outside-zone-notice.png` })
await b.close()
