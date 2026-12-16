/**
 * Guard: every rule in src/domain/ is tested for all its inputs (AGENTS.md > Tests).
 *
 * A domain module that exports a function needs a sibling `<module>.test.ts` that uses
 * fast-check (`@fast-check/vitest` or `fast-check`): the rules a product states in words
 * ("falls with altitude", "under 3 kt it stays on 25") break between hand-picked samples.
 * Modules of types, constants and lookup tables need no test. `npm run new -- domain <name>`
 * creates both files.
 */
import { existsSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ROOT, read } from '@/__tests__/helpers'

const DOMAIN = join(ROOT, 'src', 'domain')

function modules(dir = DOMAIN): string[] {
  if (!existsSync(dir)) return []
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) return modules(path)
    return /\.ts$/.test(entry) && !/\.(test|spec|d)\.ts$/.test(entry)
      ? [relative(ROOT, path).split('\\').join('/')]
      : []
  })
}

/** `export function f`, `export const f = (...) =>`, `export const f = function`. */
const EXPORTS_A_FUNCTION =
  /export\s+(?:default\s+)?(?:async\s+)?function\b|export\s+const\s+\w+\s*(?::[^=]+)?=\s*(?:async\s+)?(?:\([^)]*\)|\w+)\s*(?::[^=]+)?=>|export\s+const\s+\w+\s*=\s*(?:async\s+)?function\b/

const USES_FAST_CHECK = /from\s+['"](?:@fast-check\/vitest|fast-check)['"]/

const withLogic = modules().filter((file) => EXPORTS_A_FUNCTION.test(read(file)))

describe('domain rules are property-tested', () => {
  it('finds the domain modules (sanity)', () => {
    expect(Array.isArray(withLogic)).toBe(true)
  })

  it.each(withLogic)('%s has a property test', (file) => {
    const test = file.replace(/\.ts$/, '.test.ts')
    expect(
      existsSync(join(ROOT, test)),
      `${file} exports a function but has no ${test}. Run \`npm run new -- domain <name>\` for a ` +
        'starting point (AGENTS.md > Tests).',
    ).toBe(true)
    expect(
      USES_FAST_CHECK.test(read(test)),
      `${test} does not use fast-check. Test each rule of ${file} as a property over its whole ` +
        'input range with @fast-check/vitest (AGENTS.md > Tests).',
    ).toBe(true)
  })
})
