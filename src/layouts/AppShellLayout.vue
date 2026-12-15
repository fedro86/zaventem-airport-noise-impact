<script setup lang="ts">
/**
 * LAYOUT (layer 4) — spatial skeleton built with slots only. No business data.
 * Built on Nuxt UI's dashboard components: a sidebar (a slide-over on small screens, opened from
 * the navbar toggle) and a panel with a navbar, a scrolling body and a footer.
 * Slots: brand (sidebar top), sidebar, title (navbar), actions (navbar right), default, footer.
 * Showcased in src/design-system/tabs/LayoutsTab.vue.
 */
defineSlots<{
  brand?: () => unknown
  sidebar?: () => unknown
  title?: () => unknown
  actions?: () => unknown
  default?: () => unknown
  footer?: () => unknown
}>()
</script>

<template>
  <!-- relative h-full: fill the parent (the page, or a board frame) instead of the viewport.
       persistent=false: no sidebar size saved in cookies or storage (pure layer). -->
  <UDashboardGroup :persistent="false" class="relative h-full">
    <!-- app-shell-nav on the docked sidebar and on its small-screen slide-over alike. -->
    <UDashboardSidebar
      v-if="$slots.sidebar"
      class="app-shell-nav"
      :ui="{ content: 'app-shell-nav' }"
    >
      <template v-if="$slots.brand" #header><slot name="brand" /></template>
      <slot name="sidebar" />
    </UDashboardSidebar>

    <UDashboardPanel>
      <template #header>
        <UDashboardNavbar>
          <template #title><slot name="title" /></template>
          <template #right><slot name="actions" /></template>
        </UDashboardNavbar>
      </template>
      <template #body><slot /></template>
      <template v-if="$slots.footer" #footer>
        <div class="app-shell__footer"><slot name="footer" /></div>
      </template>
    </UDashboardPanel>
  </UDashboardGroup>
</template>

<style scoped>
.app-shell__footer {
  padding: var(--space-3) var(--space-6);
  border-top: 1px solid var(--color-border);
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}
</style>

<style>
/* Not scoped: the slide-over is teleported out of this component. Inside the navigation, Nuxt
   UI's "elevated" background (active and hovered items) becomes the nav active color. */
.app-shell-nav {
  --ui-bg-elevated: var(--color-nav-active-bg);
  background: var(--color-nav-bg);
}
</style>
