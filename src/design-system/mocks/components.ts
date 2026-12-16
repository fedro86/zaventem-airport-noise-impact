/**
 * Mock data for the Components tab: the Nuxt UI components the app uses, with our colors.
 * Every <U*> component used in src/ must be shown in ComponentsTab.vue (board-sync.test.ts),
 * and so must every component of our own in src/components/.
 */
import type { BadgeProps, ButtonProps, DropdownMenuItem, NavigationMenuItem } from '@nuxt/ui'
import type { MapAircraft } from '@/components/NoiseMap.vue'
import type { Aircraft } from '@/domain/aircraft'
import type { RunwayId } from '@/domain/windRunway'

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

/** A few aircraft around EBBR for the board's NoiseMap (static: no services on the board). */
export const mockAircraft: Aircraft[] = [
  {
    id: 'a1',
    callsign: 'BEL7AB',
    lat: 50.89,
    lon: 4.44,
    altitudeM: 400,
    onGround: false,
    speedMs: 80,
    headingDeg: 245,
    verticalRateMs: 10,
    category: 4,
    typeCode: 'A320',
    trail: [],
  },
  {
    id: 'a2',
    callsign: 'DLH4UA',
    lat: 50.925,
    lon: 4.56,
    altitudeM: 350,
    onGround: false,
    speedMs: 72,
    headingDeg: 245,
    verticalRateMs: -3.5,
    category: 4,
    typeCode: 'A20N',
    trail: [],
  },
  {
    id: 'a3',
    callsign: 'CLX7PL',
    lat: 50.87,
    lon: 4.36,
    altitudeM: 1400,
    onGround: false,
    speedMs: 110,
    headingDeg: 250,
    verticalRateMs: 8,
    category: 6,
    typeCode: 'B744',
    trail: [],
  },
  {
    id: 'a4',
    callsign: 'BEL9EF',
    lat: 50.897,
    lon: 4.5,
    altitudeM: 0,
    onGround: true,
    speedMs: 8,
    headingDeg: null,
    verticalRateMs: 0,
    category: 4,
    typeCode: 'A320',
    trail: [],
  },
]

export const mockMapAircraft: MapAircraft[] = mockAircraft.map((a) => ({
  id: a.id,
  lat: a.lat,
  lon: a.lon,
  headingDeg: a.headingDeg,
  onGround: a.onGround,
  label: `${a.callsign} ${a.typeCode}`,
}))

/** Wind directions for WindCompass: from the west-south-west, the north, and none (calm). */
export const mockCompass: { directionDeg: number | null; label: string }[] = [
  { directionDeg: 245, label: 'Wind from WSW 245°' },
  { directionDeg: 10, label: 'Wind from N 010°' },
  { directionDeg: null, label: 'Calm or not reported' },
]

/** Each runway RunwayDiagram can hint, and none. */
export const mockRunways: (RunwayId | null)[] = ['25', '07', '01', '19', null]
