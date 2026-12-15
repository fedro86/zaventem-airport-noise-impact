/** A realistic Open-Meteo forecast payload for EBBR (speeds in knots). */
export function forecastPayload(overrides: Record<string, unknown> = {}) {
  return {
    latitude: 50.9,
    longitude: 4.48,
    timezone: 'Europe/Brussels',
    current_units: { time: 'iso8601', wind_speed_10m: 'kn', wind_gusts_10m: 'kn', wind_direction_10m: '°' },
    current: {
      time: '2026-12-15T14:00',
      wind_speed_10m: 12.3,
      wind_direction_10m: 230,
      wind_gusts_10m: 21.4,
      weather_code: 3,
      cloud_cover: 100,
      is_day: 1
    },
    daily_units: { wind_speed_10m_max: 'kn', wind_gusts_10m_max: 'kn' },
    daily: {
      time: ['2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18'],
      weather_code: [3, 61, 0, 2],
      wind_speed_10m_max: [14, 9, 15, 2],
      wind_gusts_10m_max: [25, 18, 28, 6],
      wind_direction_10m_dominant: [230, 70, 180, 300],
      precipitation_sum: [0.2, 4.5, 0, 0],
      precipitation_probability_max: [30, 90, 5, 0]
    },
    ...overrides
  }
}
