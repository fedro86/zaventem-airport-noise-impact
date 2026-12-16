import { describe, expect, it } from 'vitest'
import {
  altitudeFactor, buildEmitters, CATEGORY_NOISE, computeDensityGrid, DEFAULT_DB, densityToLevel, energyFactor,
  kernelSigmaM, kernelWeight, noiseLevel, rampColor, trackBehind, TRACK_STEPS, TYPE_NOISE
} from '../lib/noise'
import type { Aircraft } from '../lib/opensky'

function plane(over: Partial<Aircraft> = {}): Aircraft {
  return {
    icao24: 'abc123', callsign: 'TEST1', originCountry: 'Belgium', lat: 50.9, lon: 4.48, altitude: 1000,
    onGround: false, velocity: 100, track: 90, verticalRate: 5, category: 4, typeCode: null, lastContact: 0, history: [],
    ...over
  }
}

describe('noise table', () => {
  it('has placeholder levels for the main ADS-B categories', () => {
    expect(CATEGORY_NOISE[2]!.db).toBeLessThan(CATEGORY_NOISE[4]!.db!)
    expect(CATEGORY_NOISE[4]!.db).toBeLessThan(CATEGORY_NOISE[6]!.db!)
    expect(CATEGORY_NOISE[9]!.db).toBeNull()
  })

  it('prefers the ICAO type code over the category', () => {
    expect(noiseLevel({ typeCode: 'b744', category: 2 })).toEqual({ db: TYPE_NOISE.B744, source: 'type' })
  })

  it('falls back to category, then to the default', () => {
    expect(noiseLevel({ typeCode: 'ZZZZ', category: 6 })).toEqual({ db: 92, source: 'category' })
    expect(noiseLevel({ typeCode: null, category: null })).toEqual({ db: DEFAULT_DB, source: 'default' })
    expect(noiseLevel({ typeCode: null, category: 99 })).toEqual({ db: DEFAULT_DB, source: 'default' })
  })

  it('excludes gliders, balloons and surface vehicles', () => {
    for (const cat of [9, 10, 16, 17]) expect(noiseLevel({ typeCode: null, category: cat })).toBeNull()
  })
})

describe('kernel weights', () => {
  it('adds ten times the energy per +10 dB', () => {
    expect(energyFactor(80)).toBeCloseTo(1)
    expect(energyFactor(90) / energyFactor(80)).toBeCloseTo(10)
  })

  it('rises with dB and falls with altitude', () => {
    expect(kernelWeight(90, 1000)).toBeGreaterThan(kernelWeight(80, 1000))
    expect(kernelWeight(85, 500)).toBeGreaterThan(kernelWeight(85, 2000))
    expect(kernelWeight(85, 2000)).toBeGreaterThan(kernelWeight(85, 8000))
  })

  it('does not boost aircraft below the reference height', () => {
    expect(altitudeFactor(0)).toBe(1)
    expect(altitudeFactor(300)).toBe(1)
    expect(altitudeFactor(600)).toBeCloseTo(0.25)
    expect(altitudeFactor(Number.NaN)).toBe(1)
  })

  it('spreads kernels wider with altitude, within limits', () => {
    expect(kernelSigmaM(3000)).toBeGreaterThan(kernelSigmaM(0))
    expect(kernelSigmaM(20000)).toBe(3000)
  })
})

describe('emitters', () => {
  it('adds the position plus a short stretch of track, decaying backwards', () => {
    const emitters = buildEmitters([plane()])
    expect(emitters).toHaveLength(1 + TRACK_STEPS)
    expect(emitters[0]!.weight).toBeGreaterThan(emitters[1]!.weight)
    // Track runs behind the aircraft: heading east, so earlier points lie west.
    expect(emitters[1]!.lon).toBeLessThan(emitters[0]!.lon)
  })

  it('uses recorded history before dead reckoning', () => {
    const history = [{ lat: 50.8, lon: 4.3, altitude: 500 }, { lat: 50.85, lon: 4.4, altitude: 800 }]
    const track = trackBehind(plane({ history }))
    expect(track[0]).toEqual(history[1])
    expect(track[1]).toEqual(history[0])
    expect(track).toHaveLength(TRACK_STEPS)
  })

  it('skips parked aircraft and excluded categories, keeps taxiing ones quieter', () => {
    expect(buildEmitters([plane({ onGround: true, velocity: 0, altitude: 0 })])).toHaveLength(0)
    expect(buildEmitters([plane({ category: 9 })])).toHaveLength(0)
    const taxi = buildEmitters([plane({ onGround: true, velocity: 10, altitude: 0 })])
    const air = buildEmitters([plane({ altitude: 0 })])
    expect(taxi[0]!.weight).toBeLessThan(air[0]!.weight)
  })

  it('works without heading or speed (position only)', () => {
    expect(buildEmitters([plane({ velocity: null, track: null })])).toHaveLength(1)
  })
})

describe('density grid', () => {
  const spec = {
    width: 100, height: 100, cell: 10, metersPerPixel: 100,
    project: (lat: number, lon: number) => ({ x: lon, y: lat })
  }

  it('peaks at the emitter and fades away from it', () => {
    const grid = computeDensityGrid([{ lat: 55, lon: 55, weight: 2, sigmaM: 1000 }], spec)
    expect(grid.cols).toBe(10)
    const at = (c: number, r: number) => grid.values[r * grid.cols + c]!
    expect(at(5, 5)).toBeCloseTo(2, 5)
    expect(at(6, 5)).toBeLessThan(at(5, 5))
    expect(at(0, 0)).toBe(0)
    expect(grid.max).toBeCloseTo(2, 5)
  })

  it('sums overlapping kernels and ignores zero weights', () => {
    const one = computeDensityGrid([{ lat: 55, lon: 55, weight: 1, sigmaM: 1000 }], spec)
    const two = computeDensityGrid([
      { lat: 55, lon: 55, weight: 1, sigmaM: 1000 },
      { lat: 55, lon: 55, weight: 1, sigmaM: 1000 },
      { lat: 55, lon: 55, weight: 0, sigmaM: 1000 }
    ], spec)
    expect(two.max).toBeCloseTo(one.max * 2, 5)
  })

  it('maps density onto a dark-red-to-pale-amber ramp', () => {
    expect(densityToLevel(0)).toBe(0)
    expect(densityToLevel(1e6)).toBe(1)
    const strong = rampColor(1)
    const faint = rampColor(0.1)
    expect(strong[0]).toBeLessThan(faint[0]) // dark red is darker than pale amber
    expect(strong[3]).toBeGreaterThan(faint[3])
  })
})
