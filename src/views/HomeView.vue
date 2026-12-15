<script setup lang="ts">
/**
 * VIEW (layer 5) — the start page, empty until the product arrives.
 * Replace it (or route `/` elsewhere): `/design-ui` plans and builds a screen inside the system.
 * Previewed in src/design-system/tabs/ViewsTab.vue.
 */
const isDev = import.meta.env.DEV
</script>

<template>
  <div class="home">
    <h1 class="home__title">zaventem-airport-noise-impact</h1>
    <p class="home__lead">Nothing here yet.</p>
    <div v-if="isDev" class="home__actions">
      <UButton icon="i-lucide-palette" href="/design-system?tab=setup">Choose the look</UButton>
      <UButton color="neutral" variant="outline" icon="i-lucide-layout-grid" href="/design-system">
        Open the design board
      </UButton>
    </div>
  </div>
</template>

<style scoped>
.home {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  padding: var(--space-8) var(--space-4);
}
.home__title {
  font-size: var(--text-2xl);
}
.home__lead {
  color: var(--color-text-muted);
}
.home__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
</style>
