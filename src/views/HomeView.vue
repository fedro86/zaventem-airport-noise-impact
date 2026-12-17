<script setup lang="ts">
/**
 * VIEW (layer 5) — the start page, empty until the product arrives.
 * Replace it (or route `/` elsewhere): `/design-ui` plans and builds a screen inside the system.
 * Previewed in src/design-system/tabs/ViewsTab.vue.
 */
import { useRouter } from 'vue-router'
import { BOARD_PATH } from '@/boardPath'

const router = useRouter()
/** The board's links, in the router's history mode; undefined in production (dev-only board). */
const boardHref = BOARD_PATH && router.resolve(BOARD_PATH).href
const setupHref = BOARD_PATH && router.resolve({ path: BOARD_PATH, query: { tab: 'setup' } }).href
</script>

<template>
  <div class="home">
    <h1 class="home__title">zaventem-airport-noise-impact</h1>
    <p class="home__lead">Nothing here yet.</p>
    <div v-if="boardHref" class="home__actions">
      <UButton icon="i-lucide-palette" :href="setupHref">Choose the look</UButton>
      <UButton color="neutral" variant="outline" icon="i-lucide-layout-grid" :href="boardHref">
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
