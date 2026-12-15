/**
 * Mock data for the Patterns tab (static, no services).
 */
import type { ThemeChoice } from '@/patterns/ThemePicker.vue'
import type { NavItem } from '@/patterns/AppNav.vue'
import { SAMPLE_AIRCRAFT } from '@/domain/sampleAircraft'
import { computeRunwayHint } from '@/domain/runwayHint'
import { describeWeatherCode } from '@/domain/weatherCodes'
import type { WeatherPayload } from '@/domain/types'

export const mockSearchCorpus = [
  'Homepage hero',
  'Pricing table',
  'About us',
  'Team grid',
  'Contact form',
  'Blog index',
]

export const mockNavItems: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', href: '#dashboard' },
  { id: 'settings', label: 'Settings', href: '#settings' },
  { id: 'billing', label: 'Billing', href: '#billing' },
]

export const mockThemeChoices: ThemeChoice[] = ['light', 'dark']

export const mockWindPanel: WeatherPayload = {
  fetchedAt: '2026-12-16T10:00:00Z',
  current: {
    observedAt: '2026-12-16T11:00',
    speedKt: 13.4,
    directionDeg: 248,
    gustKt: 21.2,
    sky: describeWeatherCode(2),
    runwayHint: computeRunwayHint(248, 13.4),
  },
  daily: [
    {
      date: '2026-12-17',
      sky: describeWeatherCode(61),
      windSpeedMaxKt: 17.5,
      windGustMaxKt: 28.0,
      windDirectionDominantDeg: 240,
      precipitationSumMm: 4.2,
      precipitationProbabilityMaxPct: 75,
      runwayHint: computeRunwayHint(240, 17.5),
    },
    {
      date: '2026-12-18',
      sky: describeWeatherCode(3),
      windSpeedMaxKt: 11.2,
      windGustMaxKt: 18.4,
      windDirectionDominantDeg: 68,
      precipitationSumMm: 0.2,
      precipitationProbabilityMaxPct: 20,
      runwayHint: computeRunwayHint(68, 11.2),
    },
    {
      date: '2026-12-19',
      sky: describeWeatherCode(1),
      windSpeedMaxKt: 9.8,
      windGustMaxKt: 15.1,
      windDirectionDominantDeg: 14,
      precipitationSumMm: 0,
      precipitationProbabilityMaxPct: 10,
      runwayHint: computeRunwayHint(14, 9.8),
    },
  ],
}

export const mockTrafficPanel = {
  aircraft: SAMPLE_AIRCRAFT.slice(0, 4),
  lastUpdated: '11:02 CET',
}
