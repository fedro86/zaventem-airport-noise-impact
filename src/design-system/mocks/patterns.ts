/**
 * Mock data for the Patterns tab (static, no services).
 */
import type { ThemeChoice } from '@/patterns/ThemePicker.vue'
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

export const mockThemeChoices: ThemeChoice[] = ['light', 'dark']
