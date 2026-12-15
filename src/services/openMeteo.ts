import {
  buildOpenMeteoUrl,
  parseOpenMeteoPayload,
  type OpenMeteoUrlOptions,
  type WeatherData
} from '../domain/weather'
import { fetchJsonWithTimeout, ServiceFetchError, type FetchJsonOptions } from './fetchUtils'

export interface FetchWeatherOptions extends FetchJsonOptions, OpenMeteoUrlOptions {
  referenceTodayDate?: string
}

export async function fetchEbbrWeather(options: FetchWeatherOptions = {}): Promise<WeatherData> {
  const url = buildOpenMeteoUrl({
    latitude: options.latitude,
    longitude: options.longitude,
    timezone: options.timezone,
    forecastDays: options.forecastDays
  })
  const raw = await fetchJsonWithTimeout(url, options)
  try {
    return parseOpenMeteoPayload(raw, {
      referenceTodayDate: options.referenceTodayDate
    })
  } catch (err) {
    if (err instanceof ServiceFetchError) throw err
    throw new ServiceFetchError(
      'parse',
      err instanceof Error ? err.message : 'Unable to parse Open-Meteo response.'
    )
  }
}
