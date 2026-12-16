/**
 * Guard: every icon the app shows is in the bundle (AGENTS.md > Nuxt UI).
 *
 * Nuxt UI bundles the icons whose whole name (`i-lucide-cloud-rain`) appears in a file of
 * src/ (vite.config.ts > icon.clientBundle.scan). A name assembled at runtime
 * (`i-lucide-${kind}`, `'i-lucide-' + kind`) is invisible to that scan: the browser then
 * downloads it from the Iconify API, which breaks offline, leaks requests and flashes.
 * Write every name in full, for example in a lookup table.
 */
import { readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ROOT, read } from '@/__tests__/helpers'

/** Source files the icon scan reads: src/**, without tests and the dev-only board. */
function scannedFiles(dir = join(ROOT, 'src')): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry)
    const rel = relative(ROOT, path)
    if (statSync(path).isDirectory()) {
      return rel === join('src', 'design-system') || rel === join('src', '__tests__')
        ? []
        : scannedFiles(path)
    }
    return /\.(vue|ts|tsx)$/.test(entry) && !entry.endsWith('.test.ts') ? [rel] : []
  })
}

/** `i-<collection>-${...}` in a template literal, or `'i-<collection>-' + ...`. */
const ASSEMBLED = /`i-[a-z0-9]+-[a-z0-9-]*\$\{|['"]i-[a-z0-9]+-[a-z0-9-]*['"]\s*\+/

describe('icons', () => {
  it('the scan reads .ts files too', () => {
    expect(read('vite.config.ts')).toMatch(/globInclude:\s*\[[^\]]*src\/\*\*\/\*\.\{vue,ts/)
  })

  it.each(scannedFiles())('%s writes icon names whole', (file) => {
    const line = read(file)
      .split('\n')
      .findIndex((text) => ASSEMBLED.test(text))
    expect(
      line,
      `${file}:${line + 1} builds an icon name from pieces, so the build cannot bundle it and ` +
        'the browser fetches it from the Iconify API. Write each name whole (a lookup table ' +
        "such as { rain: 'i-lucide-cloud-rain' }). See AGENTS.md > Nuxt UI.",
    ).toBe(-1)
  })
})
