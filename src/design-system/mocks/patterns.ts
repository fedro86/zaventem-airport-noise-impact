/**
 * Mock data for the Patterns tab (static, no services).
 */
import type { MosaicItem } from '@/patterns/ContentMosaic.vue'
import type { ThemeChoice } from '@/patterns/ThemePicker.vue'
import type { MenuUser, UserMenuAction } from '@/patterns/UserMenu.vue'
import type { NavItem } from '@/patterns/AppNav.vue'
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

export const mockUser: MenuUser = { name: 'Ada Lovelace', email: 'ada@example.com' }

export const mockUserActions: UserMenuAction[][] = [
  [
    { id: 'profile', label: 'Profile', icon: 'i-lucide-user' },
    { id: 'settings', label: 'Settings', icon: 'i-lucide-settings' },
  ],
  [{ id: 'sign-out', label: 'Sign out', icon: 'i-lucide-log-out', danger: true }],
]

export const mockMosaicItems: MosaicItem[] = [
  { id: '1', title: 'Homepage hero', status: 'published' },
  { id: '2', title: 'Pricing table', status: 'draft' },
  { id: '3', title: 'About us', status: 'published' },
  { id: '4', title: 'Legacy landing page', status: 'archived' },
  { id: '5', title: 'Contact', status: 'published' },
  { id: '6', title: 'Careers', status: 'draft' },
  { id: '7', title: 'Changelog', status: 'published' },
  { id: '8', title: 'Privacy policy', status: 'published' },
]

export const mockThemeChoices: ThemeChoice[] = ['light', 'dark']

// ---------------------------------------------------------------------------------------------
// Noise dashboard patterns

import type { CurrentWind, DayForecast } from '@/domain/weather'
import { runwayHint } from '@/domain/runway'
import type { TrafficRow } from '@/patterns/TrafficPanel.vue'
import type { LevelEntry } from '@/patterns/NoiseLevelTable.vue'

/** South-west wind: runway 25, departures toward Brussels. */
export const mockWind: CurrentWind = {
  time: '2026-12-15T23:00',
  directionDeg: 210,
  speedKt: 11.7,
  gustKt: 22,
  sky: { label: 'Overcast', icon: 'i-lucide-cloud' },
  runway: runwayHint(210, 11.7),
}

/** East wind with a strong tailwind on 25: runway 07, departures over the Flemish belt. */
export const mockEastWind: CurrentWind = {
  time: '2026-12-16T09:00',
  directionDeg: 70,
  speedKt: 14,
  gustKt: 25,
  sky: { label: 'Clear', icon: 'i-lucide-sun' },
  runway: runwayHint(70, 14),
}

/** Partial payload: speed missing, so no hint and no needle. */
export const mockPartialWind: CurrentWind = {
  time: '2026-12-16T09:00',
  directionDeg: null,
  speedKt: null,
  gustKt: 18,
  sky: null,
  runway: null,
}

const day = (
  date: string,
  dir: number | null,
  speed: number | null,
  gust: number | null,
  rain: number | null,
  sky: DayForecast['sky'],
): DayForecast => ({
  date,
  dominantDirectionDeg: dir,
  maxSpeedKt: speed,
  maxGustKt: gust,
  sky,
  precipitationMm: rain,
  runway: runwayHint(dir, speed),
})

export const mockDays: DayForecast[] = [
  day('2026-12-16', 205, 13, 23.3, 0, { label: 'Overcast', icon: 'i-lucide-cloud' }),
  day('2026-12-17', 60, 12, 20, 4.8, { label: 'Drizzle', icon: 'i-lucide-cloud-drizzle' }),
  day('2026-12-18', null, null, null, null, null),
]

export const mockTrafficRows: TrafficRow[] = [
  { id: 'a1', callsign: 'BEL3TR', altitude: '442 m', db: 84, basis: 'A320' },
  { id: 'a2', callsign: 'GTI8023', altitude: '698 m', db: 95, basis: 'B744' },
  { id: 'a3', callsign: 'OOHDN', altitude: '330 m', db: 80, basis: 'Rotorcraft' },
]

export const mockLevelCategories: LevelEntry[] = [
  { code: '2', label: 'Light (< 7 t)', db: 68 },
  { code: '4', label: 'Large (34–136 t)', db: 84 },
  { code: '6', label: 'Heavy (> 136 t)', db: 90 },
  { code: '11', label: 'Parachutist / skydiver', db: null },
]
export const mockLevelTypes: LevelEntry[] = [
  { code: 'A320', label: 'Airbus A320', db: 84 },
  { code: 'B77W', label: 'Boeing 777-300ER', db: 91 },
]
