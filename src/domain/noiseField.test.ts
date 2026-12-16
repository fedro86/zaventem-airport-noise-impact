/**
 * The noise field's rules, as properties: the weight rises with the level and falls with
 * altitude, the spread widens with altitude, the density only grows as aircraft are added, and
 * the colour runs from faint to strong. Then the named edges as examples.
 */
import { describe, expect, it } from 'vitest'
import { fc, test } from '@fast-check/vitest'
import type { Aircraft } from '@/domain/aircraft'
import { STUDY_WINDOW } from '@/domain/airport'
import {
  HALF_WEIGHT_ALTITUDE_M,
  REFERENCE_DB,
  TRAIL_POINTS,
  aircraftSamples,
  densityField,
  fieldIntensity,
  kernelSigmaKm,
  kernelWeight,
  offset,
  parseHex,
  rampColor,
  type Rgb,
} from '@/domain/noiseField'

/** Two ordered values in a real range: [low, high]. */
const ordered = (min: number, max: number) =>
  fc
    .tuple(fc.integer({ min, max }), fc.integer({ min, max }))
    .map(([a, b]): [number, number] => (a <= b ? [a, b] : [b, a]))

const db = fc.integer({ min: 40, max: 110 })
const altitude = fc.integer({ min: 0, max: 13_000 })

const plane = (over: Partial<Aircraft> = {}): Aircraft => ({
  icao24: 'abc123',
  callsign: 'TEST1',
  lat: 50.9,
  lon: 4.48,
  altitudeM: 500,
  onGround: false,
  velocityMs: 80,
  trackDeg: 245,
  verticalRateMs: 8,
  category: 4,
  typeCode: null,
  ...over,
})

const sample = fc.record({
  lat: fc.integer({ min: 5070, max: 5110 }).map((v) => v / 100),
  lon: fc.integer({ min: 415, max: 485 }).map((v) => v / 100),
  weight: fc.integer({ min: 1, max: 400 }).map((v) => v / 100),
  sigmaKm: fc.integer({ min: 5, max: 60 }).map((v) => v / 10),
})

describe('kernelWeight', () => {
  test.prop([ordered(40, 110), altitude])('rises with the level', ([low, high], alt) => {
    expect(kernelWeight(high, alt)).toBeGreaterThanOrEqual(kernelWeight(low, alt))
  })

  test.prop([db, ordered(0, 13_000)])('falls with altitude', (level, [low, high]) => {
    expect(kernelWeight(level, high)).toBeLessThanOrEqual(kernelWeight(level, low))
  })

  test.prop([db, altitude])('is positive and finite', (level, alt) => {
    const w = kernelWeight(level, alt)
    expect(w).toBeGreaterThan(0)
    expect(Number.isFinite(w)).toBe(true)
  })

  it('is 1 for the reference level on the ground, and halves at the half-weight altitude', () => {
    expect(kernelWeight(REFERENCE_DB, 0)).toBe(1)
    expect(kernelWeight(REFERENCE_DB, HALF_WEIGHT_ALTITUDE_M)).toBeCloseTo(0.5)
  })

  it('doubles every 10 dB(A), and treats negative altitudes as the ground', () => {
    expect(kernelWeight(REFERENCE_DB + 10, 0)).toBeCloseTo(2)
    expect(kernelWeight(85, -30)).toBe(kernelWeight(85, 0))
  })
})

describe('kernelSigmaKm', () => {
  test.prop([ordered(0, 13_000)])('widens with altitude', ([low, high]) => {
    expect(kernelSigmaKm(high)).toBeGreaterThanOrEqual(kernelSigmaKm(low))
  })
})

describe('aircraftSamples', () => {
  test.prop([fc.integer({ min: 0, max: 359 }), fc.integer({ min: 2, max: 300 })])(
    'puts the trail behind the aircraft, each point lighter than the last',
    (trackDeg, velocityMs) => {
      const points = aircraftSamples(plane({ trackDeg, velocityMs, verticalRateMs: 0 }))
      expect(points).toHaveLength(TRAIL_POINTS + 1)
      for (let i = 1; i < points.length; i++)
        expect(points[i]!.weight).toBeLessThan(points[i - 1]!.weight)
      const ahead = offset(50.9, 4.48, trackDeg, 1)
      const dist = (p: { lat: number; lon: number }) =>
        Math.hypot(p.lat - ahead.lat, (p.lon - ahead.lon) * 0.63)
      expect(dist(points[TRAIL_POINTS]!)).toBeGreaterThan(dist(points[0]!))
    },
  )

  it('gives only the position when the aircraft is not moving or its track is unknown', () => {
    expect(aircraftSamples(plane({ velocityMs: null }))).toHaveLength(1)
    expect(aircraftSamples(plane({ trackDeg: null }))).toHaveLength(1)
    expect(aircraftSamples(plane({ velocityMs: 0 }))).toHaveLength(1)
  })

  it('weighs a climbing departure heavier along its lower, earlier track', () => {
    const climbing = aircraftSamples(plane({ verticalRateMs: 10 }))
    const level = aircraftSamples(plane({ verticalRateMs: 0 }))
    expect(climbing[TRAIL_POINTS]!.weight).toBeGreaterThan(level[TRAIL_POINTS]!.weight)
  })

  it('counts an aircraft on the ground at altitude 0, and ignores ground vehicles', () => {
    const [ground] = aircraftSamples(plane({ onGround: true, altitudeM: 300 }))
    expect(ground!.weight).toBe(kernelWeight(84, 0))
    expect(aircraftSamples(plane({ category: 17 }))).toEqual([])
  })
})

describe('densityField', () => {
  test.prop([fc.array(sample, { maxLength: 6 }), sample])(
    'never falls anywhere when an aircraft is added',
    (samples, extra) => {
      const before = densityField(samples, STUDY_WINDOW, 24, 16).values
      const after = densityField([...samples, extra], STUDY_WINDOW, 24, 16).values
      for (let i = 0; i < before.length; i++) expect(after[i]!).toBeGreaterThanOrEqual(before[i]!)
    },
  )

  it('is zero everywhere without aircraft', () => {
    const field = densityField([], STUDY_WINDOW, 10, 8)
    expect(field.values).toHaveLength(80)
    expect([...field.values].every((v) => v === 0)).toBe(true)
  })

  it('peaks in the cell under the aircraft', () => {
    const field = densityField(
      [{ lat: 50.905, lon: 4.505, weight: 1, sigmaKm: 1 }],
      STUDY_WINDOW,
      70,
      40,
    )
    const peak = field.values.indexOf(Math.max(...field.values))
    const row = Math.floor(peak / 70)
    const col = peak % 70
    expect(row).toBe(19)
    expect(col).toBe(35)
  })
})

describe('colour ramp', () => {
  const faint: Rgb = [252, 195, 152]
  const strong: Rgb = [125, 0, 7]

  test.prop([ordered(0, 1000)])('intensity grows with the density, up to 1', ([low, high]) => {
    expect(fieldIntensity(high)).toBeGreaterThanOrEqual(fieldIntensity(low))
    expect(fieldIntensity(high)).toBeLessThanOrEqual(1)
  })

  test.prop([ordered(5, 100)])('gets darker and more opaque as it grows', ([low, high]) => {
    const a = rampColor(low / 100, faint, strong)
    const b = rampColor(high / 100, faint, strong)
    expect(b[0]).toBeLessThanOrEqual(a[0])
    expect(b[3]).toBeGreaterThanOrEqual(a[3])
  })

  it('is transparent where there is almost nothing', () => {
    expect(rampColor(0, faint, strong)[3]).toBe(0)
    expect(rampColor(0.01, faint, strong)[3]).toBe(0)
    expect(rampColor(0.03, faint, strong)[3]).toBeLessThan(10)
  })

  it('reads the hex forms of the tokens', () => {
    expect(parseHex('#7d0007')).toEqual([125, 0, 7])
    expect(parseHex(' #fff')).toEqual([255, 255, 255])
    expect(parseHex('rgb(1, 2, 3)')).toBeNull()
  })
})
