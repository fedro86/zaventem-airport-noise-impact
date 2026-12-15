/**
 * Mock data for the Components tab: the Nuxt UI components the app uses, with our colors.
 * Every <U*> component used in src/ must be shown in ComponentsTab.vue (board-sync.test.ts),
 * and so must every component of our own in src/components/.
 */
import type { BadgeProps, ButtonProps, DropdownMenuItem, NavigationMenuItem } from '@nuxt/ui'
import type { WindCompassSize } from '@/components/WindCompass.vue'
import type { NoiseLegendVariant } from '@/components/NoiseLegend.vue'
import type { NoiseMapVariant } from '@/components/NoiseMap.vue'
import { SAMPLE_AIRCRAFT } from '@/domain/sampleAircraft'
import type { RunwayGroup } from '@/domain/types'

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

export const mockWindCompassSamples: Array<{
  label: string
  directionDeg: number
  speedKt: number
  activeRunwayGroup: RunwayGroup
  size: WindCompassSize
}> = [
  { label: 'WSW · RWY 25', directionDeg: 250, speedKt: 14, activeRunwayGroup: '25', size: 'md' },
  { label: 'ENE · RWY 07', directionDeg: 70, speedKt: 12, activeRunwayGroup: '07', size: 'md' },
  { label: 'N · RWY 01/19', directionDeg: 10, speedKt: 16, activeRunwayGroup: '01/19', size: 'sm' },
  { label: 'Calm (< 1 kt)', directionDeg: 250, speedKt: 0.4, activeRunwayGroup: '25', size: 'sm' },
]

export const noiseLegendVariants: NoiseLegendVariant[] = ['floating', 'inline']

export const noiseMapVariants: NoiseMapVariant[] = ['preview']

export const mockMapAircraft = SAMPLE_AIRCRAFT.slice(0, 5)
