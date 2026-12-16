/**
 * Guard: AGENTS.md is the only agent rules file. Claude Code reads AGENTS.md only when no
 * CLAUDE.md exists in the project, and Cursor and Codex read AGENTS.md too, so a CLAUDE.md (or
 * a copy of the rules elsewhere) would hide or fork the rules.
 */
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ROOT, read } from '@/__tests__/helpers'

describe('agent rules', () => {
  it('AGENTS.md has a numbered "Design System rules" section', () => {
    expect(read('AGENTS.md')).toMatch(/\n## Design System rules\n\n1\. /)
  })

  it.each(['CLAUDE.md', '.claude/CLAUDE.md'])('there is no %s', (file) => {
    expect(
      existsSync(join(ROOT, file)),
      `${file} exists: Claude Code would read it instead of AGENTS.md. Move its content into ` +
        'AGENTS.md and delete it (personal notes go in ~/.claude/CLAUDE.md).',
    ).toBe(false)
  })
})
