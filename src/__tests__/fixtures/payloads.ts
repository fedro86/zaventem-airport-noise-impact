/**
 * Recorded API payloads for the tests (trimmed). Tests mock fetch with these: never the network.
 */

/** Open-Meteo, 15 Dec 2026 23:00 local, wind_speed_unit=kn. */
export const openMeteoPayload = {
  latitude: 50.908,
  longitude: 4.495,
  utc_offset_seconds: 3600,
  timezone: 'Europe/Brussels',
  current_units: {
    time: 'iso8601',
    wind_speed_10m: 'kn',
    wind_direction_10m: '°',
    wind_gusts_10m: 'kn',
    weather_code: 'wmo code',
  },
  current: {
    time: '2026-12-15T23:00',
    interval: 900,
    wind_speed_10m: 11.7,
    wind_direction_10m: 210,
    wind_gusts_10m: 22.0,
    weather_code: 3,
  },
  daily_units: {
    time: 'iso8601',
    weather_code: 'wmo code',
    wind_speed_10m_max: 'kn',
    wind_gusts_10m_max: 'kn',
    wind_direction_10m_dominant: '°',
    precipitation_sum: 'mm',
  },
  daily: {
    time: ['2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18'],
    weather_code: [3, 3, 53, 51],
    wind_speed_10m_max: [12.6, 13.0, 13.4, 10.4],
    wind_gusts_10m_max: [22.0, 23.3, 23.1, 22.0],
    wind_direction_10m_dominant: [217, 205, 204, 70],
    precipitation_sum: [0.0, 0.0, 4.8, 0.2],
  },
}

/** OpenSky states/all with extended=1: airborne, on ground, no position, malformed. */
export const openSkyPayload = {
  time: 1797372643,
  states: [
    [
      '44ce77',
      'BEL56L  ',
      'Belgium',
      1797372643,
      1797372643,
      4.479,
      50.9039,
      null,
      true,
      7.72,
      64.69,
      null,
      null,
      null,
      '1000',
      false,
      0,
      1,
    ],
    [
      '34664e',
      'BCS5AY  ',
      'Spain',
      1797372643,
      1797372643,
      4.1679,
      50.8768,
      3185.16,
      false,
      168.85,
      53.55,
      -7.8,
      null,
      3322.32,
      '1000',
      false,
      0,
      6,
    ],
    [
      '4951d7',
      '',
      'Portugal',
      1797372643,
      1797372643,
      null,
      null,
      2522.22,
      false,
      166.7,
      57.73,
      -5.85,
      null,
      2667,
      '1000',
      false,
      0,
      0,
    ],
    'not a state vector',
    [
      '40768B',
      'EZY34UQ ',
      'United Kingdom',
      1797372642,
      1797372642,
      4.4905,
      50.95,
      900,
      false,
      80,
      245,
      6,
      null,
      null,
      null,
      false,
      0,
    ],
  ],
}

/** A Response-like object for a mocked fetch. */
export function jsonResponse(body: unknown, init: { status?: number; statusText?: string } = {}) {
  const status = init.status ?? 200
  return new Response(typeof body === 'string' ? body : JSON.stringify(body), {
    status,
    statusText: init.statusText ?? '',
    headers: { 'Content-Type': 'application/json' },
  })
}
