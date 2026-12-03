const { chromium } = require('playwright-core')
const OUT = process.argv[2], BASE = process.argv[3], TAG = process.argv[4] || 'soi39-8'
const exe = require('os').homedir() + '/Library/Caches/ms-playwright/chromium-1255/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'
;(async () => {
  const b = await chromium.launch({ executablePath: exe, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const p = await b.newPage({ viewport: { width: 1366, height: 768 } })
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message))
  await p.goto(BASE, { waitUntil: 'load' })
  await p.waitForSelector('[aria-label="How the rules cut the space"]', { timeout: 60000 })
  if (TAG !== 'soi39-8') { await p.waitForTimeout(12000); await p.getByRole('button', { name: 'Soi 39, 12 m road' }).click(); await p.waitForSelector('[aria-label="How the rules cut the space"]'); await p.waitForTimeout(300) }
  await p.evaluate(() => document.querySelector('[aria-label="How the rules cut the space"]').scrollIntoView({ block: 'start' }))
  let last = ''
  for (let i = 0; i < 40; i++) {
    const cap = await p.locator('[aria-label="How the rules cut the space"] [role=status]').innerText()
    if (cap !== last) {
      last = cap
      await p.waitForTimeout(700) // let the map draw the step
      const k = (await p.evaluate(() => [...document.querySelectorAll('[aria-label="How the rules cut the space"] input')].filter((x) => x.checked).length))
      await p.screenshot({ path: `${OUT}/${TAG}-step-${i}.png` })
      console.log(`[${k} on] ${cap}`)
    }
    await p.waitForTimeout(250)
    if (/^All four applied/.test(cap) && i > 3) break
  }
  console.log('--- switches:\n' + (await p.locator('[aria-label="How the rules cut the space"] ol').innerText()))
  await b.close()
})()
