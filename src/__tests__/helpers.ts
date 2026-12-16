import { vi } from 'vitest'

export function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  return new Response(typeof body === 'string' ? body : JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
    ...init
  })
}

/** A fetch mock routed by URL substring. Unknown URLs reject. */
export function routeFetch(routes: Record<string, () => Promise<Response> | Response>) {
  const mock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input)
    for (const [needle, handler] of Object.entries(routes)) {
      if (url.includes(needle)) return handler()
    }
    throw new Error(`Unexpected network call in test: ${url}`)
  })
  vi.stubGlobal('fetch', mock)
  return mock
}

/** A fetch that never answers but honours AbortSignal, to exercise timeouts. */
export function hangingFetch() {
  return vi.fn((_input: RequestInfo | URL, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
  }))
}

export const WEATHER_OK = {
  latitude: 50.9,
  longitude: 4.48,
  timezone: 'Europe/Brussels',
  current_units: { time: 'iso8601', wind_speed_10m: 'kn', wind_gusts_10m: 'kn', wind_direction_10m: '°' },
  current: {
    time: '2026-12-16T14:15',
    wind_speed_10m: 12,
    wind_direction_10m: 240,
    wind_gusts_10m: 22,
    weather_code: 3,
    cloud_cover: 90
  },
  daily_units: { wind_speed_10m_max: 'kn', wind_gusts_10m_max: 'kn' },
  daily: {
    time: ['2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19'],
    weather_code: [3, 61, 0, 2],
    wind_speed_10m_max: [12, 14, 9, 2],
    wind_gusts_10m_max: [22, 25, 18, 6],
    wind_direction_10m_dominant: [240, 60, 190, 100],
    precipitation_sum: [0, 4.2, 0, 0.1],
    precipitation_probability_max: [10, 80, 5, 20]
  }
}
