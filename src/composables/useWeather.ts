import { shallowRef, ref } from 'vue'
import { describeError } from '../lib/http'
import { fetchWeather, type WeatherData } from '../lib/weather'

export type LoadStatus = 'idle' | 'loading' | 'ready' | 'error'

export function useWeather() {
  const status = ref<LoadStatus>('idle')
  const data = shallowRef<WeatherData | null>(null)
  const error = ref<string | null>(null)
  const fetchedAt = ref<Date | null>(null)
  let request = 0

  async function refresh() {
    const id = ++request
    status.value = 'loading'
    error.value = null
    try {
      const result = await fetchWeather()
      if (id !== request) return
      data.value = result
      fetchedAt.value = new Date()
      status.value = 'ready'
    } catch (e) {
      if (id !== request) return
      data.value = null
      error.value = describeError(e)
      status.value = 'error'
    }
  }

  return { status, data, error, fetchedAt, refresh }
}
