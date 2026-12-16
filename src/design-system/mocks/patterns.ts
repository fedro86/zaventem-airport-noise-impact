/**
 * Mock data for the Patterns tab (static, no services).
 */
import type { ThemeChoice } from '@/patterns/ThemePicker.vue'
import type { NavItem } from '@/patterns/AppNav.vue'
import type { WindNowData } from '@/patterns/WindNow.vue'
import type { ForecastDayRow } from '@/patterns/ForecastDays.vue'
import type { SampleReason, TrafficSource } from '@/patterns/TrafficStatus.vue'
import { skyFromCode } from '@/domain/weather'
import { runwayHint, type RunwayHint } from '@/domain/windRunway'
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

/** PanelState's words for a list of pages (the board's sample of a loading panel). */
export const mockPanelState = {
  loadingTitle: 'Loading pages',
  emptyTitle: 'No pages yet',
  emptyDescription: 'Pages you create show up here.',
  emptyActionLabel: 'Create a page',
  errorTitle: 'Can’t reach the server',
  errorDescription: 'Check your connection and try again.',
}

/** WindNow: a westerly (25 holds), an easterly (07), and a calm without gust. */
export const mockWinds: { name: string; wind: WindNowData; hint: RunwayHint }[] = [
  {
    name: 'westerly, runway 25',
    wind: {
      directionDeg: 238,
      speedKt: 14,
      gustKt: 26,
      sky: skyFromCode(3),
      time: '2026-12-16T14:15',
    },
    hint: runwayHint(238, 14),
  },
  {
    name: 'easterly, runway 07',
    wind: {
      directionDeg: 75,
      speedKt: 9,
      gustKt: 15,
      sky: skyFromCode(0),
      time: '2026-12-16T09:00',
    },
    hint: runwayHint(75, 9),
  },
  {
    name: 'calm, no gust reported',
    wind: {
      directionDeg: 120,
      speedKt: 2,
      gustKt: null,
      sky: skyFromCode(45),
      time: '2026-12-16T06:45',
    },
    hint: runwayHint(120, 2),
  },
]

/** ForecastDays: three days, the last one with gaps in the answer. */
export const mockForecastDays: ForecastDayRow[] = [
  {
    date: '2026-12-17',
    directionDeg: 225,
    speedKt: 18,
    gustKt: 33,
    sky: skyFromCode(61),
    precipitationMm: 6.2,
    runwayTag: runwayHint(225, 18).runway.tag,
  },
  {
    date: '2026-12-18',
    directionDeg: 20,
    speedKt: 12,
    gustKt: 19,
    sky: skyFromCode(2),
    precipitationMm: 0,
    runwayTag: runwayHint(20, 12).runway.tag,
  },
  {
    date: '2026-12-19',
    directionDeg: null,
    speedKt: null,
    gustKt: null,
    sky: skyFromCode(null),
    precipitationMm: null,
    runwayTag: null,
  },
]

/** TrafficStatus in its three situations. */
export const mockTraffic: {
  name: string
  source: TrafficSource
  sampleReason: SampleReason | null
  failure: string | null
  count: number
  takenAt: string | null
}[] = [
  {
    name: 'live',
    source: 'live',
    sampleReason: null,
    failure: null,
    count: 23,
    takenAt: '15:42:10',
  },
  {
    name: 'OpenSky unreachable',
    source: 'sample',
    sampleReason: 'unreachable',
    failure: 'Can’t reach the server. Check your connection and try again.',
    count: 14,
    takenAt: null,
  },
  {
    name: 'forced with ?sample=1',
    source: 'sample',
    sampleReason: 'forced',
    failure: null,
    count: 14,
    takenAt: null,
  },
]

/** NoiseTable: types and categories seen on the map. */
export const mockSeen = ['A320', 'B744', '4', '6']
