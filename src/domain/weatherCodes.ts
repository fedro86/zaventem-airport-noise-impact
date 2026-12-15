/**
 * WMO weather code descriptions and whole Lucide icon names.
 * Every icon name is written whole so Vite bundles it at build time (AGENTS.md > Icons).
 */
import type { SkyCondition } from './types'

const WMO_SKY: Record<number, { label: string; icon: string }> = {
  0: { label: 'Clear sky', icon: 'i-lucide-sun' },
  1: { label: 'Mainly clear', icon: 'i-lucide-sun' },
  2: { label: 'Partly cloudy', icon: 'i-lucide-cloud-sun' },
  3: { label: 'Overcast', icon: 'i-lucide-cloud' },
  45: { label: 'Fog', icon: 'i-lucide-cloud-fog' },
  48: { label: 'Rime fog', icon: 'i-lucide-cloud-fog' },
  51: { label: 'Light drizzle', icon: 'i-lucide-cloud-drizzle' },
  53: { label: 'Drizzle', icon: 'i-lucide-cloud-drizzle' },
  55: { label: 'Dense drizzle', icon: 'i-lucide-cloud-drizzle' },
  56: { label: 'Freezing drizzle', icon: 'i-lucide-cloud-drizzle' },
  57: { label: 'Dense freezing drizzle', icon: 'i-lucide-cloud-drizzle' },
  61: { label: 'Slight rain', icon: 'i-lucide-cloud-rain' },
  63: { label: 'Moderate rain', icon: 'i-lucide-cloud-rain' },
  65: { label: 'Heavy rain', icon: 'i-lucide-cloud-rain' },
  66: { label: 'Freezing rain', icon: 'i-lucide-cloud-rain' },
  67: { label: 'Heavy freezing rain', icon: 'i-lucide-cloud-rain' },
  71: { label: 'Slight snow', icon: 'i-lucide-snowflake' },
  73: { label: 'Moderate snow', icon: 'i-lucide-snowflake' },
  75: { label: 'Heavy snow', icon: 'i-lucide-snowflake' },
  77: { label: 'Snow grains', icon: 'i-lucide-snowflake' },
  80: { label: 'Rain showers', icon: 'i-lucide-cloud-rain' },
  81: { label: 'Moderate showers', icon: 'i-lucide-cloud-rain' },
  82: { label: 'Violent showers', icon: 'i-lucide-cloud-rain' },
  85: { label: 'Snow showers', icon: 'i-lucide-snowflake' },
  86: { label: 'Heavy snow showers', icon: 'i-lucide-snowflake' },
  95: { label: 'Thunderstorm', icon: 'i-lucide-cloud-lightning' },
  96: { label: 'Thunderstorm & hail', icon: 'i-lucide-cloud-lightning' },
  99: { label: 'Severe thunderstorm', icon: 'i-lucide-cloud-lightning' },
}

export function describeWeatherCode(code: number | null | undefined): SkyCondition {
  if (typeof code === 'number' && Number.isFinite(code) && code in WMO_SKY) {
    const entry = WMO_SKY[code]!
    return { code, label: entry.label, icon: entry.icon }
  }
  return { code: -1, label: 'Unknown sky', icon: 'i-lucide-cloud' }
}
