<script setup lang="ts">
/**
 * LAYOUT (layer 4) — map-first skeleton: the map fills the main area with an overlay corner
 * (legend), the panels sit in a scrolling column on the right. Under 1024 px the map comes first
 * at 60 % of the viewport height and the panels stack below it. Slots only, no data.
 * Showcased in src/design-system/tabs/LayoutsTab.vue.
 */
defineSlots<{
  map?: () => unknown
  overlay?: () => unknown
  status?: () => unknown
  default?: () => unknown
}>()
</script>

<template>
  <div class="map-dashboard">
    <div class="map-dashboard__map">
      <slot name="map" />
      <div v-if="$slots.status" class="map-dashboard__status"><slot name="status" /></div>
      <div v-if="$slots.overlay" class="map-dashboard__overlay"><slot name="overlay" /></div>
    </div>
    <aside class="map-dashboard__panels" aria-label="Wind, forecast and aircraft">
      <slot />
    </aside>
  </div>
</template>

<style scoped>
.map-dashboard {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 380px;
  gap: var(--space-4);
  height: 100%;
  min-height: 0;
}
.map-dashboard__map {
  position: relative;
  min-height: 0;
  min-width: 0;
}
.map-dashboard__status {
  position: absolute;
  top: var(--space-3);
  left: 50%;
  transform: translateX(-50%);
  z-index: var(--z-overlay);
  width: max-content;
  max-width: calc(100% - var(--space-12) * 2);
}
.map-dashboard__overlay {
  position: absolute;
  left: var(--space-3);
  bottom: var(--space-3);
  z-index: var(--z-overlay);
  width: min(300px, calc(100% - var(--space-6)));
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: color-mix(in oklab, var(--color-bg) 88%, transparent);
  box-shadow: var(--shadow-md);
}
.map-dashboard__panels {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-height: 0;
  overflow-y: auto;
  padding-right: var(--space-1);
}

@media (width < 1024px) {
  .map-dashboard {
    grid-template-columns: minmax(0, 1fr);
    height: auto;
  }
  .map-dashboard__map {
    height: 60vh;
    min-height: 320px;
  }
  .map-dashboard__overlay {
    /* Clear of the attribution, which wraps on narrow maps. */
    bottom: var(--space-8);
    width: min(220px, calc(100% - var(--space-6)));
    padding: var(--space-2);
  }
  .map-dashboard__panels {
    overflow: visible;
    padding-right: 0;
  }
}
</style>
