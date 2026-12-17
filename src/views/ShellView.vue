<script setup lang="ts">
/**
 * VIEW (layer 5) — parent route of every app screen.
 * Frame "canvas" (AGENTS.md > Pick the frame first), for a product that is one working surface:
 * this view owns the slim header once (brand, links to the other screens when there are any,
 * the dev-only board button, the theme), and each child screen renders its own CanvasLayout
 * (canvas, overlay, panel; no header) inside <RouterView />.
 * `npm run frame -- shell` rewrites this file onto AppShellLayout (sidebar + navbar); both keep
 * the brand and the `sections` entries.
 * `data-shell` marks the app chrome for the Bombadil spec (bombadil/spec.ts).
 * Previewed in src/design-system/tabs/ViewsTab.vue.
 */
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import CanvasLayout from '@/layouts/CanvasLayout.vue'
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

/** Header links (shown from two screens up): `id` is the route name. */
const sections = [
  { id: 'home', label: 'Noise map', icon: 'i-lucide-map' },
  // @scaffold:nav (keep this marker: `npm run new -- view` adds entries above it)
]

const navItems = computed<NavItem[]>(() =>
  sections.map((section) => ({
    ...section,
    href: router.resolve({ name: section.id }).href,
    active: route.name === section.id,
  })),
)

function navigate(id: string) {
  void router.push({ name: id })
}
</script>

<template>
  <CanvasLayout data-shell>
    <template #header>
      <span class="shell__brand">Zaventem noise</span>
      <span class="shell__sub">Aircraft noise around Brussels Airport (EBBR)</span>
      <!-- Takes the free width and scrolls sideways when the links don't fit, so the buttons
           stay on screen on a phone. -->
      <div class="shell__nav">
        <AppNav
          v-if="navItems.length > 1"
          :items="navItems"
          orientation="horizontal"
          @navigate="navigate"
        />
      </div>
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
  </CanvasLayout>
</template>

<style scoped>
.shell__brand {
  flex: none;
  font-family: var(--font-heading);
  font-weight: var(--weight-heading);
}
.shell__sub {
  overflow: hidden;
  color: var(--color-text-muted);
  font-size: var(--text-sm);
  text-overflow: ellipsis;
  white-space: nowrap;
}
@media (max-width: 640px) {
  .shell__sub {
    display: none;
  }
}
.shell__nav {
  flex: 1;
  min-width: 0;
  overflow-x: auto;
}
</style>
