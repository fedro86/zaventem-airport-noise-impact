<script setup lang="ts">
/**
 * VIEW (layer 5) — parent route of every app screen.
 * Wires the router and the theme composable into AppShellLayout + AppNav once, so child views
 * render only their own content inside <RouterView />.
 * Previewed in src/design-system/tabs/ViewsTab.vue.
 */
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppShellLayout from '@/layouts/AppShellLayout.vue'
import AppNav, { type NavItem } from '@/patterns/AppNav.vue'
import UserMenu, { type UserMenuAction } from '@/patterns/UserMenu.vue'
import AppLogo from '@/components/AppLogo.vue'
import { useSettingsStore } from '@/stores/settings'
import { useTheme } from '@/composables/useTheme'

const route = useRoute()
const router = useRouter()
const { theme, toggleTheme } = useTheme()
const settings = useSettingsStore()
const toast = useToast()

// Demo account: the template has no authentication; wire your own session here.
const user = computed(() => ({ name: settings.displayName, email: settings.email }))
const userActions: UserMenuAction[][] = [
  [
    { id: 'settings', label: 'Settings', icon: 'i-lucide-settings' },
    // The board is dev-only: no menu entry in production.
    ...(import.meta.env.DEV
      ? [{ id: 'board', label: 'Design board', icon: 'i-lucide-layout-grid' }]
      : []),
  ],
  [{ id: 'sign-out', label: 'Sign out', icon: 'i-lucide-log-out', danger: true }],
]

function onUserAction(id: string) {
  if (id === 'settings') void router.push({ name: 'settings' })
  else if (id === 'board') void router.push('/design-system')
  else if (id === 'sign-out') {
    toast.add({
      title: 'No sign-in in this demo',
      description: 'Connect your authentication in ShellView to make Sign out work.',
      icon: 'i-lucide-info',
    })
  }
}

/** Sidebar entries: `id` is the route name. */
const sections = [
  { id: 'home', label: 'Home', icon: 'i-lucide-house' },
  { id: 'dashboard', label: 'Dashboard', icon: 'i-lucide-layout-dashboard' },
  { id: 'settings', label: 'Settings', icon: 'i-lucide-settings' },
  // @scaffold:nav (keep this marker: `npm run new -- view` adds entries above it)
]

const navItems = computed<NavItem[]>(() =>
  sections.map((section) => ({
    ...section,
    href: router.resolve({ name: section.id }).href,
    active: route.name === section.id,
  })),
)

const title = computed(() => sections.find((s) => s.id === route.name)?.label ?? '')

function navigate(id: string) {
  void router.push({ name: id })
}
</script>

<template>
  <AppShellLayout>
    <template #brand><AppLogo /></template>
    <template #sidebar>
      <AppNav :items="navItems" @navigate="navigate" />
    </template>

    <template #title>{{ title }}</template>
    <template #actions>
      <UButton
        color="neutral"
        variant="ghost"
        :icon="theme === 'dark' ? 'i-lucide-moon' : 'i-lucide-sun'"
        :aria-label="`Theme: ${theme}`"
        @click="toggleTheme"
      />
      <UserMenu :user="user" :actions="userActions" @select="onUserAction" />
    </template>

    <RouterView />
  </AppShellLayout>
</template>
