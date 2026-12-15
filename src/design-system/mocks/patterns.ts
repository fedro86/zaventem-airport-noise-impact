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
