<script setup lang="ts">
/**
 * VIEW (layer 5) — parent route of every app screen.
 * Wires the router and the theme composable into AppShellLayout + AppNav once, so child views
 * render only their own content inside <RouterView />. The dashboard is dark-only: the base map
 * is the Esri dark gray canvas.
 * Previewed in src/design-system/tabs/ViewsTab.vue.
 */
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppShellLayout from '@/layouts/AppShellLayout.vue'
import AppNav, { type NavItem } from '@/patterns/AppNav.vue'
import { useTheme } from '@/composables/useTheme'

const route = useRoute()
const router = useRouter()
const { setTheme } = useTheme()
setTheme('dark')

/** Sidebar entries: `id` is the route name. */
const sections = [
  { id: 'home', label: 'Noise map', icon: 'i-lucide-map' },
  { id: 'method', label: 'Method', icon: 'i-lucide-book-open' },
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
    <template #brand>
      <span class="brand">
        <UIcon name="i-lucide-plane-landing" class="brand__icon" />
        <span>
          <strong class="brand__name">Zaventem noise</strong>
          <small class="brand__sub">EBBR · Brussels Airport</small>
        </span>
      </span>
    </template>
    <template #sidebar>
      <AppNav :items="navItems" @navigate="navigate" />
    </template>

    <template #title>{{ title }}</template>

    <RouterView />
  </AppShellLayout>
</template>

<style scoped>
.brand {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  line-height: var(--leading-tight);
}
.brand__icon {
  width: var(--space-6);
  height: var(--space-6);
  color: var(--color-noise-mid);
}
.brand__name {
  display: block;
  font-family: var(--font-heading);
}
.brand__sub {
  display: block;
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}
</style>
