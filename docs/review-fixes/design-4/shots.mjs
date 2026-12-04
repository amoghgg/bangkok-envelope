// Design step 4: screenshots and frame times at 1366x768. Usage: node shots.mjs <base url> <out dir>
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
await p.getByRole('button', { name: 'Use this road' }).click(); await p.waitForTimeout(4000)
await p.screenshot({ path: `${out}/1-offer.png` })
const frames = () => p.evaluate(() => { window.__ft = []; let last = performance.now(); const f = (t) => { window.__ft.push(t - last); last = t; if (window.__ft.length < 400) requestAnimationFrame(f) }; requestAnimationFrame(f) })
const stats = async (label) => { const ft = (await p.evaluate(() => window.__ft)).slice(1).sort((a, b) => a - b); const q = (x) => ft[Math.floor(x * (ft.length - 1))]; console.log(`${label}: frames ${ft.length}, median ${q(.5).toFixed(1)} ms, p95 ${q(.95).toFixed(1)} ms, worst ${ft[ft.length - 1].toFixed(1)} ms, over 50 ms: ${ft.filter((x) => x > 50).length}`) }
await frames()
await p.getByRole('button', { name: 'Begin' }).click(); await p.waitForTimeout(450)
await p.screenshot({ path: `${out}/2-step1-rising.png` }); await p.waitForTimeout(1300)
await stats('rise (step 1)')
await p.screenshot({ path: `${out}/3-step1-plot.png` })
for (let i = 0; i < 3; i++) { await p.getByRole('button', { name: 'Next' }).click(); await p.waitForTimeout(700) }
await p.screenshot({ path: `${out}/4-step4-height-line.png` })
await p.getByRole('button', { name: 'Next' }).click(); await p.waitForTimeout(700)
await p.screenshot({ path: `${out}/5-step5-class.png` })
await frames()
await p.getByRole('button', { name: 'Next' }).click(); await p.waitForTimeout(900)
await p.screenshot({ path: `${out}/6-step6-floors-stacking.png` }); await p.waitForTimeout(3500)
await stats('floors stacking (step 6)')
await p.screenshot({ path: `${out}/7-step6-design-a.png` })
const box = await p.locator('[data-build-card]').boundingBox(); console.log('card box', JSON.stringify(box))
await b.close()
