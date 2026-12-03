const { chromium } = require('playwright-core')
const OUT = process.argv[2], BASE = process.argv[3]
const exe = require('os').homedir() + '/Library/Caches/ms-playwright/chromium-1255/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'
;(async () => {
  const b = await chromium.launch({ executablePath: exe, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const p = await b.newPage({ viewport: { width: 1366, height: 768 } })
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message))
  await p.goto(BASE, { waitUntil: 'load' })
  await p.waitForFunction(() => document.querySelector('aside')?.textContent?.includes('Design A') || document.querySelector('aside')?.textContent?.includes('nothing buildable'), null, { timeout: 60000 })
  await p.waitForTimeout(4000)
  const grab = async () => (await p.locator('aside').innerText()).split('\n').filter((l) => /^Examples|^Road frontage|^Zone|^Design A:|^Capacity|nothing buildable|The map shows|^A plot|^The same|^A 6 m/.test(l)).join('\n')
  console.log('== on open\n' + await grab())
  await p.screenshot({ path: `${OUT}/preset-on-open.png` })
  for (const [label, name] of [['soi39-12', 'Soi 39, 12 m road'], ['narrow-lot', 'Blocked: 6 m lot'], ['soi39-8', 'Soi 39, 8 m road']]) {
    await p.getByRole('button', { name }).click()
    await p.waitForTimeout(6000)
    console.log(`== ${label}\n` + await grab())
    await p.screenshot({ path: `${OUT}/preset-${label}.png` })
  }
  await b.close()
})()
