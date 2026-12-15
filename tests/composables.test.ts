import { afterEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { POLL_INTERVAL_MS, sampleForced, useAircraft } from '../src/composables/useAircraft'
import { useWeather } from '../src/composables/useWeather'
import { SAMPLE_AIRCRAFT } from '../src/data/sampleAircraft'
import { forecastPayload } from './fixtures/forecast'
import { jsonResponse, mockFetch } from './helpers'

const row = (lon: number) => ['abc123', 'X1', 'BE', 0, 0, lon, 50.9, 500, false, 80, 245, 5, null, 520, null, false, 0, 4]

function inScope<T>(fn: () => T): { value: T, stop: () => void } {
  const scope = effectScope()
  const value = scope.run(fn)!
  return { value, stop: () => scope.stop() }
}

afterEach(() => {
  vi.useRealTimers()
})

describe('sampleForced', () => {
  it('reads ?sample=1 from the search or the hash query', () => {
    expect(sampleForced({ search: '?sample=1', hash: '' })).toBe(true)
    expect(sampleForced({ search: '', hash: '#/?sample=1' })).toBe(true)
    expect(sampleForced({ search: '?sample=0', hash: '' })).toBe(false)
    expect(sampleForced({ search: '', hash: '#/' })).toBe(false)
  })
})

describe('useAircraft', () => {
  it('uses the sample without touching the network when forced', async () => {
    const { value: a, stop } = inScope(() => useAircraft({ forceSample: true }))
    await a.load()
    expect(fetch).not.toHaveBeenCalled()
    expect(a.status.value).toBe('ready')
    expect(a.source.value).toBe('sample')
    expect(a.aircraft.value).toBe(SAMPLE_AIRCRAFT)
    expect(a.canPoll.value).toBe(false)
    stop()
  })

  it('falls back to the sample and says why when OpenSky fails', async () => {
    mockFetch(() => jsonResponse('nope', 502))
    const { value: a, stop } = inScope(() => useAircraft({ forceSample: false }))
    await a.load()
    expect(a.status.value).toBe('fallback')
    expect(a.source.value).toBe('sample')
    expect(a.error.value).toMatch(/OpenSky could not be reached.*HTTP 502/)
    stop()
  })

  it('reports an empty sky as empty, not as an error', async () => {
    mockFetch(() => jsonResponse({ time: 1, states: null }))
    const { value: a, stop } = inScope(() => useAircraft({ forceSample: false }))
    await a.load()
    expect(a.status.value).toBe('empty')
    expect(a.source.value).toBe('live')
    stop()
  })

  it('polls only when enabled, every 30 s, and builds tracks from successive positions', async () => {
    vi.useFakeTimers()
    let lon = 4.40
    const fetch = mockFetch(() => jsonResponse({ time: Math.round(lon * 1000), states: [row(lon)] }))
    const { value: a, stop } = inScope(() => useAircraft({ forceSample: false }))
    await a.load()
    expect(fetch).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 2)
    expect(fetch).toHaveBeenCalledTimes(1)

    a.polling.value = true
    lon = 4.41
    await vi.advanceTimersByTimeAsync(0)
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(a.aircraft.value[0]!.track).toHaveLength(2)
    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS)
    expect(fetch).toHaveBeenCalledTimes(3)

    a.polling.value = false
    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 3)
    expect(fetch).toHaveBeenCalledTimes(3)
    stop()
  })

  it('keeps the last live snapshot when a later poll fails', async () => {
    let fail = false
    mockFetch(() => (fail ? jsonResponse('', 500) : jsonResponse({ time: 1, states: [row(4.4)] })))
    const { value: a, stop } = inScope(() => useAircraft({ forceSample: false }))
    await a.load()
    fail = true
    await a.load()
    expect(a.source.value).toBe('live')
    expect(a.status.value).toBe('ready')
    expect(a.error.value).toMatch(/Last update failed/)
    stop()
  })
})

describe('useWeather', () => {
  it('goes loading → ready, then error on a failed refresh', async () => {
    mockFetch(() => jsonResponse(forecastPayload()))
    const { value: w, stop } = inScope(() => useWeather())
    expect(w.status.value).toBe('loading')
    await w.refresh()
    expect(w.status.value).toBe('ready')
    expect(w.report.value!.days).toHaveLength(3)

    mockFetch(() => jsonResponse('{bad json'))
    await w.refresh()
    expect(w.status.value).toBe('error')
    expect(w.error.value).toMatch(/malformed JSON/)
    stop()
  })

  it('maps an unusable payload to the empty state', async () => {
    mockFetch(() => jsonResponse({ current: {}, daily: {} }))
    const { value: w, stop } = inScope(() => useWeather())
    await w.refresh()
    expect(w.status.value).toBe('empty')
    stop()
  })
})
