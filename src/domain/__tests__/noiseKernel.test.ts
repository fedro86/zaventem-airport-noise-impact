import { describe, expect, it } from 'vitest'
import {
  buildAircraftKernelSamples,
  buildFieldSamples,
  computeAltitudeAttenuation,
  computeDbWeight,
  computeKernelWeight,
  evaluateGaussianKernel,
  intensityToColor,
  NOISE_FIELD_DISCLAIMER,
  type AircraftRecord
} from '../noiseKernel'
import { SAMPLE_AIRCRAFT } from '../../data/sampleAircraft'

describe('Gaussian noise kernel weights and track pipeline', () => {
  it('increases kernel weight strictly monotonically with placeholder dB(A)', () => {
    const w65 = computeDbWeight(65)
    const w75 = computeDbWeight(75)
    const w85 = computeDbWeight(85)
    const w93 = computeDbWeight(93)

    expect(w75).toBeGreaterThan(w65)
    expect(w85).toBeGreaterThan(w75)
    expect(w93).toBeGreaterThan(w85)

    const kLow = computeKernelWeight({ dbA: 68, altitudeM: 300 })
    const kHigh = computeKernelWeight({ dbA: 90, altitudeM: 300 })
    expect(kHigh).toBeGreaterThan(kLow)
  })

  it('decreases kernel weight strictly monotonically with altitude', () => {
    const a100 = computeAltitudeAttenuation(100)
    const a500 = computeAltitudeAttenuation(500)
    const a2000 = computeAltitudeAttenuation(2000)
    const a10000 = computeAltitudeAttenuation(10000)

    expect(a100).toBeGreaterThan(a500)
    expect(a500).toBeGreaterThan(a2000)
    expect(a2000).toBeGreaterThan(a10000)
    expect(a10000).toBeLessThan(0.01)

    const lowAltWeight = computeKernelWeight({ dbA: 82, altitudeM: 200 })
    const cruiseWeight = computeKernelWeight({ dbA: 82, altitudeM: 9500 })
    expect(lowAltWeight).toBeGreaterThan(cruiseWeight * 50)
  })

  it('decays weight along trailing track recency and applies grounded factor', () => {
    const head = computeKernelWeight({ dbA: 82, altitudeM: 300, recency: 1 })
    const tail = computeKernelWeight({ dbA: 82, altitudeM: 300, recency: 0 })
    expect(head).toBeGreaterThan(tail)

    const groundWeight = computeKernelWeight({ dbA: 82, altitudeM: 0, onGround: true })
    const takeoffWeight = computeKernelWeight({ dbA: 82, altitudeM: 120, onGround: false })
    expect(takeoffWeight).toBeGreaterThan(groundWeight)
  })

  it('runs the same kernel pipeline on sample multi-point tracks and single-fix live airborne positions', () => {
    const sampleWithTrack = SAMPLE_AIRCRAFT[0]!
    const sampleKernelPoints = buildAircraftKernelSamples(sampleWithTrack)
    expect(sampleKernelPoints.length).toBeGreaterThan(2)
    expect(sampleKernelPoints[sampleKernelPoints.length - 1]!.recency).toBe(1)

    const liveSingleFix: AircraftRecord = {
      icao24: '44aa01',
      callsign: 'BEL999',
      originCountry: 'Belgium',
      lat: 50.892,
      lon: 4.442,
      altitudeM: 360,
      onGround: false,
      velocityMs: 85,
      headingDeg: 248,
      verticalRateMs: 10,
      emitterCategory: 4,
      icaoType: null
    }

    const liveKernelPoints = buildAircraftKernelSamples(liveSingleFix)
    // Back-projects a short trailing track stretch behind the heading (248° -> tail lies ENE toward EBBR)
    expect(liveKernelPoints.length).toBeGreaterThan(2)
    const oldest = liveKernelPoints[0]!
    const newest = liveKernelPoints[liveKernelPoints.length - 1]!
    expect(newest.lat).toBeCloseTo(liveSingleFix.lat, 5)
    expect(newest.lon).toBeCloseTo(liveSingleFix.lon, 5)
    expect(oldest.lon).toBeGreaterThan(newest.lon)
    expect(oldest.lat).toBeGreaterThan(newest.lat)

    const allSamples = buildFieldSamples(SAMPLE_AIRCRAFT)
    expect(allSamples.length).toBeGreaterThan(SAMPLE_AIRCRAFT.length)
  })

  it('evaluates Gaussian spatial falloff and maps intensity from pale amber to dark red', () => {
    expect(evaluateGaussianKernel(0, 1)).toBe(1)
    expect(evaluateGaussianKernel(1, 1)).toBeCloseTo(Math.exp(-0.5), 6)
    expect(evaluateGaussianKernel(4, 1)).toBeLessThan(evaluateGaussianKernel(1, 1))

    const transparent = intensityToColor(0)
    expect(transparent.a).toBe(0)

    const paleAmber = intensityToColor(0.18)
    const darkRed = intensityToColor(1.0)

    // Pale amber is bright/warm (high R & G, moderate B); dark red is deep crimson (low G & B, darker R)
    expect(paleAmber.g).toBeGreaterThan(180)
    expect(paleAmber.a).toBeGreaterThan(0)
    expect(darkRed.r).toBeGreaterThan(80)
    expect(darkRed.r).toBeLessThan(150)
    expect(darkRed.g).toBeLessThan(35)
    expect(darkRed.b).toBeLessThan(35)
    expect(darkRed.a).toBeGreaterThan(paleAmber.a)

    expect(NOISE_FIELD_DISCLAIMER.toLowerCase()).toContain('not a regulatory')
  })
})
