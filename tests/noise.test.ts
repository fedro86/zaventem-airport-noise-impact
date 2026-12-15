import { describe, expect, it } from 'vitest'
import { CATEGORY_NOISE, DEFAULT_DB, TYPE_NOISE, estimateNoise } from '../src/lib/noiseTable'
import {
  MAX_ALTITUDE_M,
  aircraftToSources,
  densityGrid,
  gridToRgba,
  kernelSigma,
  kernelWeight,
  normalise,
  rampColor,
  recentPath,
  rowLatitude
} from '../src/lib/kernel'
import type { Aircraft } from '../src/lib/aircraft'
import { EBBR, STUDY_BBOX, distanceMeters } from '../src/lib/geo'
import { SAMPLE_AIRCRAFT } from '../src/data/sampleAircraft'

function plane(overrides: Partial<Aircraft> = {}): Aircraft {
  return {
    icao24: 'abc123',
    callsign: 'TEST1',
    originCountry: 'Belgium',
    lat: EBBR.lat,
    lon: EBBR.lon,
    altitudeM: 500,
    onGround: false,
    velocityMs: 80,
    trackDeg: 245,
    verticalRateMs: 8,
    category: 4,
    typeCode: null,
    ...overrides
  }
}

describe('noise table', () => {
  it('prefers the ICAO type over the category', () => {
    expect(estimateNoise({ typeCode: 'b744', category: 2 })).toEqual({ db: TYPE_NOISE.B744, source: 'type' })
  })

  it('falls back to the emitter category, then the default', () => {
    expect(estimateNoise({ typeCode: 'ZZZZ', category: 6 })).toEqual({ db: 87, source: 'category' })
    expect(estimateNoise({ typeCode: null, category: null })).toEqual({ db: DEFAULT_DB, source: 'default' })
    expect(estimateNoise({ typeCode: null, category: 0 })).toEqual({ db: DEFAULT_DB, source: 'default' })
    expect(estimateNoise({ typeCode: null, category: 99 })).toEqual({ db: DEFAULT_DB, source: 'default' })
  })

  it('excludes surface vehicles and obstacles', () => {
    expect(estimateNoise({ typeCode: null, category: 17 })).toEqual({ db: null, source: 'excluded' })
    expect(estimateNoise({ typeCode: null, category: 19 }).db).toBeNull()
  })

  it('ranks heavier categories louder', () => {
    const db = (c: number) => CATEGORY_NOISE.find(e => e.category === c)!.db!
    expect(db(2)).toBeLessThan(db(3))
    expect(db(3)).toBeLessThan(db(4))
    expect(db(4)).toBeLessThan(db(6))
    expect(TYPE_NOISE.A20N).toBeLessThan(TYPE_NOISE.A320!)
    expect(TYPE_NOISE.B77W).toBeGreaterThan(TYPE_NOISE.A320!)
  })

  it('keeps placeholder levels in a plausible band', () => {
    for (const db of Object.values(TYPE_NOISE)) {
      expect(db).toBeGreaterThanOrEqual(60)
      expect(db).toBeLessThanOrEqual(95)
    }
  })
})

describe('kernel weights', () => {
  it('rises with dB: +10 dB is ten times the weight', () => {
    expect(kernelWeight(90, 300) / kernelWeight(80, 300)).toBeCloseTo(10)
    expect(kernelWeight(80, 300)).toBeCloseTo(1)
  })

  it('falls with altitude by spherical spreading', () => {
    expect(kernelWeight(80, 3000)).toBeCloseTo(0.01)
    expect(kernelWeight(80, 600)).toBeLessThan(kernelWeight(80, 300))
    // Below the reference height the weight is capped.
    expect(kernelWeight(80, 0)).toBe(kernelWeight(80, 300))
  })

  it('ignores high-altitude traffic and bad input', () => {
    expect(kernelWeight(90, MAX_ALTITUDE_M + 1)).toBe(0)
    expect(kernelWeight(Number.NaN, 100)).toBe(0)
    expect(kernelWeight(80, Number.POSITIVE_INFINITY)).toBe(0)
  })

  it('damps aircraft on the ground', () => {
    expect(kernelWeight(80, 0, true)).toBeLessThan(kernelWeight(80, 0, false))
  })

  it('widens the kernel with altitude', () => {
    expect(kernelSigma(3000)).toBeGreaterThan(kernelSigma(300))
    expect(kernelSigma(-5)).toBe(kernelSigma(0))
  })
})

describe('noise sources', () => {
  it('dead-reckons a short trail behind a moving aircraft without a track', () => {
    const path = recentPath(plane())
    expect(path.length).toBeGreaterThan(1)
    const first = path[0]!
    const last = path[path.length - 1]!
    expect(last).toMatchObject({ lat: EBBR.lat, lon: EBBR.lon })
    // Heading 245° means the trail lies to the north-east.
    expect(first.lat).toBeGreaterThan(last.lat)
    expect(first.lon).toBeGreaterThan(last.lon)
    // Climbing aircraft were lower in the past.
    expect(first.altitudeM).toBeLessThan(last.altitudeM)
    expect(distanceMeters(first.lat, first.lon, last.lat, last.lon)).toBeCloseTo(80 * 90, -2)
  })

  it('uses a recorded track when present (sample and live share the path)', () => {
    const track = [{ lat: 50.95, lon: 4.6, altitudeM: 900 }, { lat: 50.92, lon: 4.55, altitudeM: 600 }]
    const path = recentPath(plane({ track }))
    expect(path).toHaveLength(3)
    expect(path[0]).toEqual(track[0])
  })

  it('keeps a single point for parked or slow aircraft', () => {
    expect(recentPath(plane({ onGround: true, altitudeM: 0 }))).toHaveLength(1)
    expect(recentPath(plane({ velocityMs: null }))).toHaveLength(1)
  })

  it('weights the newest point most and skips excluded categories', () => {
    const sources = aircraftToSources([plane({ altitudeM: 300, verticalRateMs: 0 })])
    expect(sources.length).toBeGreaterThan(1)
    expect(sources[sources.length - 1]!.weight).toBeGreaterThan(sources[0]!.weight)
    expect(aircraftToSources([plane({ category: 17 })])).toEqual([])
  })

  it('makes a louder, lower aircraft weigh more', () => {
    const total = (a: Aircraft) => aircraftToSources([a]).reduce((s, x) => s + x.weight, 0)
    expect(total(plane({ typeCode: 'B744' }))).toBeGreaterThan(total(plane({ typeCode: 'A20N' })))
    expect(total(plane({ altitudeM: 400 }))).toBeGreaterThan(total(plane({ altitudeM: 2500 })))
  })
})

describe('density grid', () => {
  it('peaks at the source and decays away from it', () => {
    const grid = densityGrid([{ lat: EBBR.lat, lon: EBBR.lon, weight: 1, sigmaM: 1000 }], STUDY_BBOX, 60, 60)
    let maxIndex = 0
    grid.values.forEach((v, i) => {
      if (v > grid.values[maxIndex]!) maxIndex = i
    })
    const row = Math.floor(maxIndex / 60)
    const col = maxIndex % 60
    expect(Math.abs(rowLatitude(row, 60, STUDY_BBOX) - EBBR.lat)).toBeLessThan(0.01)
    expect(grid.max).toBeGreaterThan(0.5)
    expect(grid.values[row * 60 + Math.min(59, col + 5)]!).toBeLessThan(grid.max / 10)
    expect(grid.values[0]).toBe(0)
  })

  it('ignores sources far outside the box and handles no sources', () => {
    expect(densityGrid([{ lat: 10, lon: 10, weight: 5, sigmaM: 1000 }], STUDY_BBOX, 20, 20).max).toBe(0)
    const empty = densityGrid([], STUDY_BBOX, 10, 10)
    expect(empty.max).toBe(0)
    expect(gridToRgba(empty).every(v => v === 0)).toBe(true)
  })

  it('colours from pale amber (faint) to dark red (strong)', () => {
    const faint = rampColor(0.1)
    const strong = rampColor(1)
    expect(strong).toEqual([127, 29, 29, 0.8])
    expect(faint[0]).toBeGreaterThan(240)
    expect(faint[1]).toBeGreaterThan(200)
    expect(faint[3]).toBeLessThan(strong[3])
    expect(rampColor(-1)[3]).toBe(0)
  })

  it('normalises with a floor so one faint source does not saturate', () => {
    expect(normalise(0.01, 0.01)).toBeLessThan(0.2)
    expect(normalise(10, 10)).toBe(1)
    expect(normalise(0, 10)).toBe(0)
  })

  it('produces the darkest colour near the airport for the bundled sample', () => {
    const grid = densityGrid(aircraftToSources(SAMPLE_AIRCRAFT), STUDY_BBOX, 120, 100)
    let maxIndex = 0
    grid.values.forEach((v, i) => {
      if (v > grid.values[maxIndex]!) maxIndex = i
    })
    const lat = rowLatitude(Math.floor(maxIndex / 120), 100, STUDY_BBOX)
    const lon = STUDY_BBOX.lomin + ((maxIndex % 120) + 0.5) / 120 * (STUDY_BBOX.lomax - STUDY_BBOX.lomin)
    expect(distanceMeters(lat, lon, EBBR.lat, EBBR.lon)).toBeLessThan(8000)
  })
})
