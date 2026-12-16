import { describe, expect, it } from 'vitest'
import { fc, test } from '@fast-check/vitest'
import { EBBR, STUDY_WINDOW } from '@/domain/airport'
import {
  TRACK_SECONDS,
  TRACK_STEP_S,
  densityGrid,
  emitters,
  tone,
  trackOf,
  type FieldAircraft,
} from '@/domain/field'
import { kernelWeight } from '@/domain/noise'

const ordered = (min: number, max: number) =>
  fc
    .tuple(fc.integer({ min, max }), fc.integer({ min, max }))
    .map(([a, b]): [number, number] => (a <= b ? [a, b] : [b, a]))

const aircraft = fc.record({
  lat: fc.integer({ min: 50700, max: 51100 }).map((v) => v / 1000),
  lon: fc.integer({ min: 4100, max: 4900 }).map((v) => v / 1000),
  altitudeM: fc.option(fc.integer({ min: -100, max: 12000 })),
  onGround: fc.boolean(),
  speedMps: fc.option(fc.integer({ min: 0, max: 280 })),
  headingDeg: fc.option(fc.integer({ min: 0, max: 359 })),
  verticalRateMps: fc.option(fc.integer({ min: -20, max: 20 })),
  db: fc.integer({ min: 50, max: 100 }),
}) satisfies fc.Arbitrary<FieldAircraft>

const departure: FieldAircraft = {
  ...EBBR,
  altitudeM: 600,
  onGround: false,
  speedMps: 90,
  headingDeg: 245,
  verticalRateMps: 10,
  db: 85,
}

describe('trackOf', () => {
  test.prop([aircraft])('starts where the aircraft is, and ends no older than the track', (a) => {
    const track = trackOf(a)
    expect(track[0]).toMatchObject({ lat: a.lat, lon: a.lon, ageS: 0 })
    expect(track.length).toBeLessThanOrEqual(TRACK_SECONDS / TRACK_STEP_S + 1)
    for (const p of track) expect(p.altitudeM).toBeGreaterThanOrEqual(0)
  })

  it('draws the track behind a westbound climb: east of it, and lower', () => {
    const track = trackOf(departure)
    expect(track).toHaveLength(TRACK_SECONDS / TRACK_STEP_S + 1)
    const last = track.at(-1)!
    expect(last.lon).toBeGreaterThan(departure.lon)
    expect(last.altitudeM).toBeLessThan(600)
  })

  it('keeps an aircraft on the ground, or without heading, to its position', () => {
    expect(trackOf({ ...departure, onGround: true })).toHaveLength(1)
    expect(trackOf({ ...departure, headingDeg: null })).toHaveLength(1)
  })
})

describe('emitters', () => {
  test.prop([aircraft])('weigh, together, at most what the aircraft weighs on the ground', (a) => {
    const total = emitters(a).reduce((sum, e) => sum + e.weight, 0)
    expect(total).toBeGreaterThan(0)
    expect(total).toBeLessThanOrEqual(kernelWeight(a.db, 0) + 1e-9)
  })

  test.prop([aircraft, ordered(50, 100)])('weigh more for a louder aircraft', (a, [low, high]) => {
    const sum = (db: number) => emitters({ ...a, db }).reduce((s, e) => s + e.weight, 0)
    expect(sum(high)).toBeGreaterThanOrEqual(sum(low))
  })

  test.prop([aircraft, ordered(0, 12000)])('weigh less higher up', (a, [low, high]) => {
    const sum = (altitudeM: number) =>
      emitters({ ...a, altitudeM, onGround: false, verticalRateMps: 0 }).reduce(
        (s, e) => s + e.weight,
        0,
      )
    expect(sum(high)).toBeLessThanOrEqual(sum(low) + 1e-12)
  })
})

describe('densityGrid', () => {
  test.prop([fc.array(aircraft, { maxLength: 6 })])(
    'is never negative, and empty without aircraft',
    (fleet) => {
      const grid = densityGrid(fleet.flatMap(emitters), STUDY_WINDOW, 24, 18)
      expect(grid.values).toHaveLength(24 * 18)
      for (const v of grid.values) expect(v).toBeGreaterThanOrEqual(0)
      if (fleet.length === 0) expect(grid.max).toBe(0)
    },
  )

  it('peaks at the cell of a lone aircraft', () => {
    const grid = densityGrid([{ ...EBBR, weight: 1, sigmaM: 1500 }], STUDY_WINDOW, 48, 36)
    const peak = grid.values.indexOf(grid.max)
    const row = Math.floor(peak / 48)
    const col = peak % 48
    const lat = STUDY_WINDOW.north - ((row + 0.5) * (STUDY_WINDOW.north - STUDY_WINDOW.south)) / 36
    const lon = STUDY_WINDOW.west + ((col + 0.5) * (STUDY_WINDOW.east - STUDY_WINDOW.west)) / 48
    expect(Math.abs(lat - EBBR.lat)).toBeLessThan(0.02)
    expect(Math.abs(lon - EBBR.lon)).toBeLessThan(0.02)
  })

  it('skips kernels with no weight or no position', () => {
    const grid = densityGrid(
      [
        { lat: Number.NaN, lon: 4.4, weight: 1, sigmaM: 1000 },
        { ...EBBR, weight: 0, sigmaM: 1000 },
      ],
      STUDY_WINDOW,
      10,
      10,
    )
    expect(grid.max).toBe(0)
  })
})

describe('tone', () => {
  test.prop([ordered(0, 100000)])('grows with the value and never passes 1', ([low, high]) => {
    const scaled = (v: number) => tone(v / 1000)
    expect(scaled(high)).toBeGreaterThanOrEqual(scaled(low))
    expect(scaled(high)).toBeLessThanOrEqual(1)
  })

  it('is 0 for nothing', () => {
    expect(tone(0)).toBe(0)
    expect(tone(-1)).toBe(0)
    expect(tone(Number.NaN)).toBe(0)
  })
})
