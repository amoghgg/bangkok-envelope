#!/usr/bin/env node
// Link check for README.md and every Markdown file under docs/.
// Usage: node docs/check-links.mjs [--offline]
// - Relative links: the target file or folder must exist (anchors are not checked).
// - External links (markdown links and bare https URLs): a GET with a 2 KB range and a
//   20 s timeout. 2xx/3xx is OK. 401/403 are reported as "refused" (the server blocks
//   scripted requests; open it in a browser), not as broken. --offline skips them.
// Exit code 1 if any relative link is missing or any external link is broken (4xx other
// than 401/403, 5xx, or no answer).
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const offline = process.argv.includes('--offline')

function mdFiles(dir) {
  const out = []
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) out.push(...mdFiles(p))
    else if (name.endsWith('.md')) out.push(p)
  }
  return out
}

const files = [join(root, 'README.md'), ...mdFiles(join(root, 'docs'))]
const local = []
const external = new Map() // url -> [files]

for (const f of files) {
  const text = readFileSync(f, 'utf8').replace(/```[\s\S]*?```/g, '') // skip code blocks
  const seen = new Set()
  for (const m of text.matchAll(/\]\(([^)\s]+)\)/g)) seen.add(m[1])
  for (const m of text.matchAll(/(?<![(\w])(https?:\/\/[^\s)<>|`"]+)/g)) seen.add(m[1].replace(/[.,;:]+$/, ''))
  for (const href of seen) {
    if (/^https?:/.test(href)) external.set(href, [...(external.get(href) ?? []), f.slice(root.length + 1)])
    else if (!href.startsWith('#') && !href.startsWith('mailto:')) local.push({ file: f, href })
  }
}

let bad = 0
console.log(`Files scanned: ${files.length}`)
console.log(`\nRelative links: ${local.length}`)
for (const { file, href } of local) {
  const target = resolve(dirname(file), decodeURI(href.split('#')[0]))
  if (!existsSync(target)) { bad++; console.log(`  MISSING  ${file.slice(root.length + 1)} -> ${href}`) }
}
if (!bad) console.log('  all present')

if (offline) { console.log('\nExternal links: skipped (--offline)'); process.exit(bad ? 1 : 0) }

console.log(`\nExternal links: ${external.size}`)
const results = await Promise.all([...external.keys()].map(async (url) => {
  try {
    const r = await fetch(url, { headers: { Range: 'bytes=0-2047' }, redirect: 'follow', signal: AbortSignal.timeout(20000) })
    return { url, status: r.status }
  } catch (e) {
    return { url, status: 0, error: e.cause?.code ?? e.name }
  }
}))
const counts = { ok: 0, refused: 0, broken: 0 }
for (const { url, status, error } of results.sort((a, b) => a.url.localeCompare(b.url))) {
  const kind = status >= 200 && status < 400 ? 'ok' : status === 401 || status === 403 ? 'refused' : 'broken'
  counts[kind]++
  if (kind === 'broken') bad++
  if (kind !== 'ok') console.log(`  ${kind.toUpperCase().padEnd(8)} ${status || error}  ${url}  (in ${external.get(url).join(', ')})`)
}
console.log(`  ok ${counts.ok}, refused ${counts.refused}, broken ${counts.broken}`)
process.exit(bad ? 1 : 0)
