/**
 * Guard: one fact of the product's world, one place (AGENTS.md > Supporting folders).
 *
 * A precise number (a coordinate, a calibrated factor, a frequency: three decimals or more)
 * written in two app files is one fact kept twice, and the copies drift apart. It belongs in
 * src/domain/ (a constant next to the rules that use it), imported by services, views and the
 * rest. Tests and the board's mocks may repeat it: they describe, they don't decide. Nor do
 * sample and fixture data (a file or folder named `*sample*` or `*fixture*`): a made-up position
 * may land on a real vertex by chance, and the data must not be bent to please this guard.
 *
 * The same goes for words: a domain constant whose name ends in its unit (`CALM_KT = 3`,
 * `UNKNOWN_AIRCRAFT_DB = 82`, `FORECAST_DAYS = 3`) must not be restated as "3 kt" in a view's
 * text, or the page goes on saying 3 kt after the rule moves to 4. Interpolate the constant.
 */
import { existsSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ROOT, read } from '@/__tests__/helpers'

const SKIP = /(^|\/)(design-system|__tests__)\/|\.(test|spec|d)\.ts$/
/** Made-up data: exempt from the precise-number check (not from the words one). */
const SAMPLE = /(sample|fixture)[^/]*$|(samples?|fixtures?)\//i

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
    if (SAMPLE.test(file)) continue
    for (const [literal] of code(file, text).matchAll(/(?<![\w.])\d+\.\d{3,}(?![\w.])/g)) {
      const value = String(Number(literal))
      seen.set(value, (seen.get(value) ?? new Set()).add(file))
    }
  }
  return seen
}

/** A constant's unit, from the last part of its name, and how that unit is written in text. */
const UNITS: [RegExp, string][] = [
  [/_(KT|KN|KNOTS)$/, 'kt|kn|knots?'],
  [/_(DB|DBA)$/, 'dB(?:\\(A\\))?|dBA'],
  [/_(KMH|KPH)$/, 'km/h'],
  [/_(MPS)$/, 'm/s'],
  [/_(KM)$/, 'km(?!/)'],
  [/_(M|METRES|METERS)$/, 'm(?![\\w/])|metres?|meters?'],
  [/_(FT|FEET)$/, 'ft|feet'],
  [/_(DAYS?)$/, 'days?'],
  [/_(HOURS?|H)$/, 'h(?!\\w)|hours?'],
  [/_(MIN|MINUTES?)$/, 'min(?:utes?)?'],
  [/_(S|SEC|SECONDS?)$/, 's(?!\\w)|sec(?:onds?)?'],
  [/_(MS)$/, 'ms'],
  [/_(PCT|PERCENT)$/, '%|percent'],
  [/_(DEG|DEGREES)$/, '°|deg(?:rees)?'],
]

interface UnitConstant {
  name: string
  value: string
  file: string
  written: RegExp
}

/** `export const CALM_KT = 3` in src/domain/: a number with its unit in its name. */
function unitConstants(files: [string, string][]): UnitConstant[] {
  return files.flatMap(([file, text]) =>
    [
      ...text.matchAll(/^export const ([A-Z][A-Z0-9_]*)(?::[^=]+)?\s*=\s*(\d+(?:\.\d+)?)\s*$/gm),
    ].flatMap(([, name, value]) => {
      const unit = UNITS.find(([suffix]) => suffix.test(name!))
      if (!unit || Number(value) < 2) return []
      const number = value!.replace('.', '\\.')
      const written = new RegExp(`(?<![\\w.])${number}\\s?(?:${unit[1]})`, 'g')
      return [{ name: name!, value: value!, file, written }]
    }),
  )
}

/** What a reader sees: an SFC's template and strings, a module's strings; no comments, no CSS. */
function prose(text: string): string {
  return text
    .replace(/<style\b[\s\S]*?<\/style>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1')
}

/** "5 kt" in a view while MAX_TAILWIND_KT = 5 sits in domain/: each restatement found. */
function restatedConstants(domain: [string, string][], app: [string, string][]): string[] {
  const constants = unitConstants(domain)
  return app.flatMap(([file, text]) =>
    constants.flatMap(({ name, value, file: home, written }) =>
      [...prose(text).matchAll(written)].map(
        ([match]) => `"${match}" in ${file} restates ${name} = ${value} (${home})`,
      ),
    ),
  )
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

  it('spots a coordinate written twice, ignoring comments, CSS and sample data', () => {
    const seen = preciseNumbers([
      ['src/domain/airport.ts', 'export const EBBR = { lat: 50.9014, lon: 4.4844 }'],
      ['src/services/weather.ts', 'fetch(at(50.90140, lon)) // 4.4844 in a comment is fine'],
      ['src/views/MapView.vue', '<script setup>/* 4.4844 */</script><style>a{b:4.4844}</style>'],
      ['src/services/trafficSample.ts', 'export const SAMPLE = [{ lat: 50.9014, lon: 4.4844 }]'],
      ['src/services/fixtures/flights.ts', 'export default [{ lon: 4.4844 }]'],
    ])
    expect([...seen].filter(([, files]) => files.size > 1).map(([value]) => value)).toEqual([
      '50.9014',
    ])
  })

  it('finds no domain constant restated in words', () => {
    const files = sources().map((file): [string, string] => [file, read(file)])
    const inDomain = (file: string) => file.startsWith('src/domain/')
    expect(
      restatedConstants(
        files.filter(([file]) => inDomain(file)),
        files.filter(([file]) => !inDomain(file)),
      ),
      'A domain constant is written out in words: the text would stay behind when the rule ' +
        'changes. Interpolate it ({{ CALM_KT }} kt, `${UNKNOWN_AIRCRAFT_DB} dB(A)`).',
    ).toEqual([])
  })

  it('spots "5 kt" and "82 dB(A)" restated in a view, not other numbers or units', () => {
    const domain: [string, string][] = [
      [
        'src/domain/runway.ts',
        'export const CALM_KT = 3\nexport const MAX_TAILWIND_KT = 5\nexport const UNKNOWN_DB = 82\nexport const ZOOM = 11',
      ],
    ]
    const app: [string, string][] = [
      [
        'src/views/HomeView.vue',
        '<template><p>Kept up to 5 kt of tailwind; unknown aircraft count as 82 dB(A).</p>' +
          '<p>3 days ahead, 35 kt gusts, zoom 11, {{ CALM_KT }} kt.</p><!-- 3 kt --></template>' +
          '<style>.a { margin: 3kt; }</style>',
      ],
    ]
    expect(restatedConstants(domain, app)).toEqual([
      '"5 kt" in src/views/HomeView.vue restates MAX_TAILWIND_KT = 5 (src/domain/runway.ts)',
      '"82 dB(A)" in src/views/HomeView.vue restates UNKNOWN_DB = 82 (src/domain/runway.ts)',
    ])
  })
})
