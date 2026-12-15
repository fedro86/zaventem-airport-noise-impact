import { describe, expect, it } from 'vitest'
import { compassPoint, skyFromCode, toKnots } from '@/domain/weather'

describe('toKnots', () => {
  it('converts Open-Meteo units to knots, rounded to 0.1', () => {
    expect(toKnots(10, 'kn')).toBe(10)
    expect(toKnots(18.52, 'km/h')).toBe(10)
    expect(toKnots(10, 'm/s')).toBe(19.4)
    expect(toKnots(11.5078, 'mph')).toBe(10)
    expect(toKnots(12, undefined)).toBe(12)
  })

  it('returns null for unknown units and non-numbers', () => {
    expect(toKnots(10, 'furlongs/fortnight')).toBeNull()
    expect(toKnots('10', 'kn')).toBeNull()
    expect(toKnots(null, 'kn')).toBeNull()
    expect(toKnots(Number.POSITIVE_INFINITY, 'kn')).toBeNull()
  })
})

describe('skyFromCode', () => {
  it('groups WMO codes', () => {
    expect(skyFromCode(0)?.label).toBe('Clear')
    expect(skyFromCode(2)?.label).toBe('Partly cloudy')
    expect(skyFromCode(3)?.label).toBe('Overcast')
    expect(skyFromCode(45)?.label).toBe('Fog')
    expect(skyFromCode(53)?.label).toBe('Drizzle')
    expect(skyFromCode(63)?.label).toBe('Rain')
    expect(skyFromCode(81)?.label).toBe('Rain')
    expect(skyFromCode(73)?.label).toBe('Snow')
    expect(skyFromCode(95)?.label).toBe('Thunderstorm')
    expect(skyFromCode(42)).toBeNull()
    expect(skyFromCode(undefined)).toBeNull()
  })
})

describe('compassPoint', () => {
  it('names eight points', () => {
    expect(compassPoint(0)).toBe('N')
    expect(compassPoint(210)).toBe('SW')
    expect(compassPoint(359)).toBe('N')
    expect(compassPoint(-90)).toBe('W')
    expect(compassPoint(null)).toBe('—')
  })
})
