<script setup lang="ts">
/**
 * VIEW (layer 5) — parent route of every app screen.
 * Wires the router and the theme composable into AppShellLayout + AppNav once, so child views
 * render only their own content inside <RouterView />.
 * Frame "shell" (AGENTS.md > Pick the frame first). For a product that is one working surface,
 * `npm run frame -- canvas` rewrites this file onto CanvasLayout; `npm run frame -- shell` brings
 * this one back. Both keep the brand and the `sections` entries.
 * `data-shell` marks the app chrome for the Bombadil spec (bombadil/spec.ts).
 * Previewed in src/design-system/tabs/ViewsTab.vue.
 */
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppShellLayout from '@/layouts/AppShellLayout.vue'
import AppNav, { type NavItem } from '@/patterns/AppNav.vue'
import { useTheme } from '@/composables/useTheme'
import { BOARD_PATH } from '@/boardPath'

const route = useRoute()
const router = useRouter()
const { theme, toggleTheme } = useTheme()
/** The design board is dev-only: BOARD_PATH is undefined in production, and so is the button. */
function openBoard() {
  if (BOARD_PATH) void router.push(BOARD_PATH)
}

/** Sidebar entries: `id` is the route name. */
const sections = [
  { id: 'home', label: 'Home', icon: 'i-lucide-house' },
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
  <AppShellLayout data-shell>
    <template #brand><span class="shell__brand">zaventem-airport-noise-impact</span></template>
    <template #sidebar>
      <AppNav :items="navItems" @navigate="navigate" />
    </template>

    <template #title>{{ title }}</template>
    <template #actions>
      <UButton
        v-if="BOARD_PATH"
        color="neutral"
        variant="ghost"
        icon="i-lucide-layout-grid"
        aria-label="Open the design board"
        @click="openBoard"
      />
      <UButton
        color="neutral"
        variant="ghost"
        :icon="theme === 'dark' ? 'i-lucide-moon' : 'i-lucide-sun'"
        :aria-label="`Theme: ${theme}`"
        @click="toggleTheme"
      />
    </template>

    <RouterView />
  </AppShellLayout>
</template>

<style scoped>
.shell__brand {
  font-family: var(--font-heading);
  font-weight: var(--weight-heading);
}
</style>
