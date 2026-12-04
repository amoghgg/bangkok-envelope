// Amogh (4 Dec, 14:59): "m" on every length, in the panel and the captions.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
describe('every length carries m', () => {
  const p = readFileSync(new URL('../Proto.tsx', import.meta.url), 'utf8')
  it('result caption height, floor caption level, floor labels', () => {
    expect(p).toMatch(/floors · \$\{f2\(d\.height\)\} m`/)
    expect(p).toMatch(/level \+\$\{f2\(f\.z0\)\} m ·/)
    expect(p).toMatch(/`L\$\{i \+ 1\}  \+\$\{f2\(f\.z0\)\} m`/)
  })
})
