/**
 * Mock data for the Components tab: the Nuxt UI components the app uses, with our colors.
 * Every <U*> component used in src/ must be shown in ComponentsTab.vue (board-sync.test.ts),
 * and so must every component of our own in src/components/.
 */
import type { BadgeProps, ButtonProps, DropdownMenuItem, NavigationMenuItem } from '@nuxt/ui'
import type { AppLogoSize } from '@/components/AppLogo.vue'
import type { Layer } from '@/components/LayerStack.vue'
import type { ContentTileSize, ContentTileState } from '@/components/ContentTile.vue'

/** Our brand colors first, then neutral and the status colors. */
export const colors = [
  'primary',
  'secondary',
  'accent',
  'neutral',
  'success',
  'warning',
  'error',
] as const satisfies ButtonProps['color'][]

export const buttonVariants = [
  'solid',
  'outline',
  'soft',
  'subtle',
  'ghost',
  'link',
] as const satisfies ButtonProps['variant'][]

export const buttonSizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const satisfies ButtonProps['size'][]

export const badgeVariants = [
  'solid',
  'outline',
  'soft',
  'subtle',
] as const satisfies BadgeProps['variant'][]

export const mockMenu: NavigationMenuItem[] = [
  { label: 'Dashboard', icon: 'i-lucide-layout-dashboard', to: '#dashboard', active: true },
  { label: 'Settings', icon: 'i-lucide-settings', to: '#settings' },
  { label: 'Disabled', icon: 'i-lucide-lock', to: '#disabled', disabled: true },
]

export const mockTableColumns = [
  { accessorKey: 'title', header: 'Title' },
  { accessorKey: 'status', header: 'Status' },
]

export const mockTableRows: { title: string; status: string; color: BadgeProps['color'] }[] = [
  { title: 'Welcome post', status: 'published', color: 'success' },
  { title: 'Pricing page', status: 'draft', color: 'warning' },
  { title: 'Old launch notes', status: 'archived', color: 'neutral' },
]

export const appLogoSizes: AppLogoSize[] = ['sm', 'md', 'lg']

/** Bottom to top, one slab per tone. */
export const mockLayers: Layer[] = [
  { id: 'base', name: 'Base', role: 'Neutral, from the surface tokens', tone: 'base' },
  { id: 'primary', name: 'Primary', role: 'The primary color', tone: 'primary' },
  { id: 'secondary', name: 'Secondary', role: 'The secondary color', tone: 'secondary' },
  { id: 'accent', name: 'Accent', role: 'The accent color', tone: 'accent' },
  { id: 'ink', name: 'Ink', role: 'The text color, on top', tone: 'ink' },
]

export const mockAvatars = [
  { alt: 'Ada Lovelace', size: 'sm' as const },
  { alt: 'Grace Hopper', size: 'md' as const },
  { alt: 'Alan Turing', size: 'lg' as const, icon: undefined },
]

export const mockDropdownItems: DropdownMenuItem[][] = [
  [
    { label: 'Edit', icon: 'i-lucide-pencil' },
    { label: 'Duplicate', icon: 'i-lucide-copy', disabled: true },
  ],
  [{ label: 'Delete', icon: 'i-lucide-trash', color: 'error' }],
]

export const contentTileStates: { state: ContentTileState; meaning: string }[] = [
  { state: 'placed', meaning: 'placed (live)' },
  { state: 'almost', meaning: 'almost (draft)' },
  { state: 'faded', meaning: 'faded (archived)' },
]
export const contentTileSizes: ContentTileSize[] = ['sm', 'md', 'lg']

// ---------------------------------------------------------------------------------------------
// Noise dashboard components (PanelFrame, WindCompass, NoiseMap)

import type { PanelStatus } from '@/components/PanelFrame.vue'
import type { WindCompassSize } from '@/components/WindCompass.vue'
import type { MapMarker } from '@/components/NoiseMap.vue'
import type { Aircraft } from '@/domain/aircraft'
import { EBBR } from '@/domain/geo'
import { noiseSources } from '@/domain/noise'

export const panelStatuses: PanelStatus[] = ['loading', 'error', 'empty', 'ready']

export const windCompassSizes: WindCompassSize[] = ['lg', 'sm']
/** From the north, the south-west (the usual Brussels wind), the east, and unknown. */
export const windDirections: (number | null)[] = [0, 225, 90, null]

const plane = (
  icao24: string,
  callsign: string,
  lat: number,
  lon: number,
  altitudeM: number,
  typeCode: string,
  trackDeg = 245,
): Aircraft => ({
  icao24,
  callsign,
  originCountry: 'Belgium',
  lat,
  lon,
  altitudeM,
  onGround: altitudeM === 0,
  velocityMs: 80,
  trackDeg,
  verticalRateMs: 8,
  category: 4,
  typeCode,
  positionTime: 1_797_372_643,
})

/** A departure toward Brussels, an arrival from the east and a taxiing aircraft. */
export const mockMapAircraft: Aircraft[] = [
  plane('a1', 'DEP1', 50.882, 4.43, 450, 'A320'),
  plane('a2', 'ARR1', 50.915, 4.6, 520, 'B77W'),
  plane('a3', 'TAXI', 50.904, 4.479, 0, 'A319', 65),
]
export const mockMapSources = noiseSources(mockMapAircraft)
export const mockMapMarkers: MapMarker[] = mockMapAircraft.map((a) => ({
  id: a.icao24,
  lat: a.lat,
  lon: a.lon,
  headingDeg: a.trackDeg,
  onGround: a.onGround,
  label: `${a.callsign} · ${a.altitudeM} m`,
}))
export const mockMapCenter = EBBR
