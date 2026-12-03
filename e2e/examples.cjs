// Screenshot every example at the given viewport (pillar 2/3): node e2e/examples.cjs URL OUTDIR WxH
const { chromium } = require('playwright-core')
const exe = require('os').homedir() + '/Library/Caches/ms-playwright/chromium-1255/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'
const [url, out, size = '1366x768'] = process.argv.slice(2)
const [w, h] = size.split('x').map(Number)
;(async () => {
  const b = await chromium.launch({ executablePath: exe, headless: false })
  const p = await b.newPage({ viewport: { width: w, height: h } })
  const errs = []
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()) })
  p.on('dialog', (d) => d.accept())
  await p.goto(url, { waitUntil: 'load' })
  await p.waitForFunction(() => document.querySelector('aside')?.textContent?.includes('Design A'), null, { timeout: 40000 })
  const titles = await p.locator('[aria-label=Examples] button').allInnerTexts()
  for (const [i, t] of titles.entries()) {
    await p.locator('[aria-label=Examples] button').nth(i).click()
    await p.waitForTimeout(11000) // the replay (4 steps x 1.6 s) and the camera ease
    const slug = t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '')
    await p.screenshot({ path: `${out}/${size}-${i + 1}-${slug}.png` })
    console.log(`${size} ${t}: ${(await p.locator('.sentence').innerText()).slice(0, 120)}`)
  }
  console.log('errors:', errs.length ? errs.join(' | ') : 'none')
  await b.close()
})()
