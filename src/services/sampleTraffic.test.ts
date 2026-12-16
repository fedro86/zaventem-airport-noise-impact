import { describe, expect, it } from 'vitest'
import { noiseSources } from '@/domain/noiseField'
import { STUDY_WINDOW } from '@/services/opensky'
import { sampleTraffic } from '@/services/sampleTraffic'

describe('sampleTraffic', () => {
  const sample = sampleTraffic()

  it('holds aircraft with unique addresses inside the study window', () => {
    expect(sample.length).toBeGreaterThan(5)
    expect(new Set(sample.map((a) => a.id)).size).toBe(sample.length)
    for (const a of sample) {
      expect(a.lat).toBeGreaterThan(STUDY_WINDOW.south)
      expect(a.lat).toBeLessThan(STUDY_WINDOW.north)
      expect(a.lon).toBeGreaterThan(STUDY_WINDOW.west)
      expect(a.lon).toBeLessThan(STUDY_WINDOW.east)
    }
  })

  it('gives airborne aircraft a trail and runs through the same noise path as live data', () => {
    for (const a of sample) expect(a.trail.length > 0).toBe(!a.onGround)
    expect(noiseSources(sample).length).toBeGreaterThan(sample.length)
  })

  it('returns a fresh copy each time', () => {
    expect(sampleTraffic()).not.toBe(sample)
    expect(sampleTraffic()).toEqual(sample)
  })
})
