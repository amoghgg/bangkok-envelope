// Review pass 4, read-only: the wording pass as a client sees it, at 1366 x 768. Records the build commit.
import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
const [BASE, OUT, SHOTS] = process.argv.slice(2)
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const res = { base: BASE, when: new Date().toISOString(), commit: null, examples: [] }
const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } })
const page = await ctx.newPage()
await page.goto(BASE, { waitUntil: 'load', timeout: 60000 })
res.commit = await page.$eval('meta[name="build-commit"]', (m) => m.content).catch(() => null)
await page.waitForTimeout(6000)
const names = await page.getByRole('button').allInnerTexts()
res.buttons = names.filter((n) => /Soi|example/i.test(n))
for (const name of res.buttons) {
  await page.getByRole('button', { name, exact: true }).first().click().catch(() => {})
  await page.waitForTimeout(12000)
  await page.locator('details').evaluateAll((ds) => ds.forEach((d) => { d.open = true }))
  await page.waitForTimeout(500)
  const text = await page.locator('body').innerText()
  res.examples.push({ name, text })
  await page.screenshot({ path: `${SHOTS}/${name.replace(/\W+/g, '_')}.png` })
  writeFileSync(OUT, JSON.stringify(res, null, 1))
}
await browser.close()
