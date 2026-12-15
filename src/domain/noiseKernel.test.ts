import { describe, expect, it } from 'vitest'
import {
  buildNoiseKernelSamples,
  buildShortTrackSamples,
  computeKernelWeight,
  evaluateGaussianField,
  sampleNoiseRamp,
} from '@/domain/noiseKernel'
import { SAMPLE_AIRCRAFT } from '@/domain/sampleAircraft'
import type { AircraftState } from '@/domain/types'

describe('noiseKernel', () => {
  it('increases kernel weight monotonically with placeholder dB(A)', () => {
    const low = computeKernelWeight(72, 400)
    const mid = computeKernelWeight(84, 400)
    const high = computeKernelWeight(96, 400)
    expect(mid).toBeGreaterThan(low)
    expect(high).toBeGreaterThan(mid)
  })

  it('decreases kernel weight monotonically as altitude increases', () => {
    const nearGround = computeKernelWeight(86, 200)
    const climb = computeKernelWeight(86, 1000)
    const midAir = computeKernelWeight(86, 3500)
    const cruise = computeKernelWeight(86, 11500)
    expect(nearGround).toBeGreaterThan(climb)
    expect(climb).toBeGreaterThan(midAir)
    expect(midAir).toBeGreaterThan(cruise)
  })

  it('applies recency weighting and reduced weight for grounded aircraft', () => {
    const currentAir = computeKernelWeight(86, 300, { recency: 1 })
    const olderAir = computeKernelWeight(86, 300, { recency: 0.4 })
    const grounded = computeKernelWeight(86, 0, { onGround: true, recency: 1 })
    expect(currentAir).toBeGreaterThan(olderAir)
    expect(currentAir).toBeGreaterThan(grounded)
  })

  it('projects a short trailing track for single-point live OpenSky snapshots', () => {
    const liveAircraft: AircraftState = {
      icao24: '44abcd',
      callsign: 'BEL100',
      originCountry: 'Belgium',
      lat: 50.9,
      lon: 4.46,
      altitudeM: 450,
      onGround: false,
      velocityMs: 95,
      trueTrackDeg: 250,
      verticalRateMs: 8,
      category: 4,
      typeCode: null,
      lastContact: 1_765_840_800,
      track: [{ lat: 50.9, lon: 4.46, altitudeM: 450, timestamp: 1_765_840_800 }],
    }

    const samples = buildShortTrackSamples(liveAircraft, 5, 10)
    expect(samples).toHaveLength(5)
    // Heading is WSW (250°), so trailing points extend back toward ENE (higher lon/lat)
    expect(samples[0]!.lon).toBeGreaterThan(samples[4]!.lon)
    expect(samples[4]!.recency).toBe(1)
    expect(samples[0]!.recency).toBeLessThan(samples[4]!.recency)
  })

  it('uses the same kernel pipeline on bundled sample tracks', () => {
    const samples = buildNoiseKernelSamples(SAMPLE_AIRCRAFT)
    expect(samples.length).toBeGreaterThan(SAMPLE_AIRCRAFT.length)
    expect(samples.every((s) => Number.isFinite(s.weight) && s.weight > 0)).toBe(true)
  })

  it('evaluates a smooth Gaussian field peaking at the sample center', () => {
    const field = evaluateGaussianField([{ x: 10, y: 10, weight: 3.5 }], 21, 21, 3)
    const center = field[10 * 21 + 10]!
    const nearby = field[10 * 21 + 13]!
    const far = field[0]!
    expect(center).toBeGreaterThan(nearby)
    expect(nearby).toBeGreaterThan(far)
    expect(center).toBeLessThanOrEqual(1)
    expect(far).toBeGreaterThanOrEqual(0)
  })

  it('maps low intensity to pale amber and peak intensity to dark red', () => {
    const zero = sampleNoiseRamp(0)
    expect(zero[3]).toBe(0)

    const low = sampleNoiseRamp(0.18)
    const peak = sampleNoiseRamp(0.98)
    // Pale amber has high green/red and moderate alpha; dark red has much lower green and higher alpha
    expect(low[1]).toBeGreaterThan(peak[1])
    expect(peak[0]).toBeGreaterThan(peak[1] * 4)
    expect(peak[3]).toBeGreaterThan(low[3])
  })
})
