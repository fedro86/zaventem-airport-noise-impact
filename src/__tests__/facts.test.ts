/**
 * Guard: one fact of the product's world, one place (AGENTS.md > Supporting folders).
 *
 * A precise number (a coordinate, a calibrated factor, a frequency: three decimals or more)
 * written in two app files is one fact kept twice, and the copies drift apart. It belongs in
 * src/domain/ (a constant next to the rules that use it), imported by services, views and the
 * rest. Tests and the board's mocks may repeat it: they describe, they don't decide.
 */
import { existsSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ROOT, read } from '@/__tests__/helpers'

const SKIP = /(^|\/)(design-system|__tests__)\/|\.(test|spec|d)\.ts$/

function sources(dir = join(ROOT, 'src')): string[] {
  if (!existsSync(dir)) return []
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) return sources(path)
    const file = relative(ROOT, path).split('\\').join('/')
    return /\.(ts|vue)$/.test(entry) && !SKIP.test(file) ? [file] : []
  })
}

/** Code only: the script blocks of an SFC (its CSS speaks in tokens), comments removed. */
function code(file: string, text: string): string {
  const scripts = file.endsWith('.vue')
    ? [...text.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(([, body]) => body).join('\n')
    : text
  return scripts.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
}

/** Every precise number (3+ decimals) and the files that write it, from [file, text] pairs. */
function preciseNumbers(files: [string, string][]): Map<string, Set<string>> {
  const seen = new Map<string, Set<string>>()
  for (const [file, text] of files) {
    for (const [literal] of code(file, text).matchAll(/(?<![\w.])\d+\.\d{3,}(?![\w.])/g)) {
      const value = String(Number(literal))
      seen.set(value, (seen.get(value) ?? new Set()).add(file))
    }
  }
  return seen
}

describe('one fact, one place', () => {
  const repeated = [...preciseNumbers(sources().map((file) => [file, read(file)]))].filter(
    ([, files]) => files.size > 1,
  )

  it('finds no precise number written in two app files', () => {
    expect(
      repeated.map(([value, files]) => `${value} in ${[...files].join(', ')}`),
      'The same precise number is written in several files: one fact kept twice drifts apart. ' +
        'Move it to a named constant in src/domain/ and import it everywhere.',
    ).toEqual([])
  })

  it('spots a coordinate written twice, ignoring comments and CSS', () => {
    const seen = preciseNumbers([
      ['src/domain/airport.ts', 'export const EBBR = { lat: 50.9014, lon: 4.4844 }'],
      ['src/services/weather.ts', 'fetch(at(50.90140, lon)) // 4.4844 in a comment is fine'],
      ['src/views/MapView.vue', '<script setup>/* 4.4844 */</script><style>a{b:4.4844}</style>'],
    ])
    expect([...seen].filter(([, files]) => files.size > 1).map(([value]) => value)).toEqual([
      '50.9014',
    ])
  })
})
