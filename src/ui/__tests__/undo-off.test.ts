// Amogh (4 Dec, 14:44): undo and redo are switched off in this version (the reviewer's U1 and U2 are open). The
// buttons were already hidden; the Ctrl/Cmd+Z and Ctrl/Cmd+Y keys now do nothing. Not a fix: the reviewer decides.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { UNDO_KEYS } from '../UndoRedo'
describe('undo and redo are switched off', () => {
  it('the keys are off', () => {
    expect(UNDO_KEYS).toBe(false)
    expect(readFileSync(new URL('../UndoRedo.tsx', import.meta.url), 'utf8')).toMatch(/const onKey = \(e: KeyboardEvent\) => \{\n\s+if \(!UNDO_KEYS\) return/)
  })
})
