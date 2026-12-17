<script setup lang="ts">
/**
 * DESIGN SYSTEM BOARD — DEV ONLY.
 * Registered by src/router.ts only when import.meta.env.DEV is true; never imported by production code.
 * It is a viewer: it may import every layer, but it renders them with static mocks from ./mocks.
 */
import { computed, type Component } from 'vue'
import { addCollection } from '@iconify/vue'
import lucide from '@iconify-json/lucide/icons.json'
import { useRoute, useRouter } from 'vue-router'
import { useTheme } from '@/composables/useTheme'
import FoundationsTab from './tabs/FoundationsTab.vue'
import ComponentsTab from './tabs/ComponentsTab.vue'
import PatternsTab from './tabs/PatternsTab.vue'
import LayoutsTab from './tabs/LayoutsTab.vue'
import ViewsTab from './tabs/ViewsTab.vue'
import SetupTab from './tabs/SetupTab.vue'
import CatalogueTab from './tabs/CatalogueTab.vue'

// The build bundles only the icons written in the app (vite.config.ts > icon.clientBundle.scan
// skips the board). Register the whole local Lucide set here, as src/__tests__/setup.ts does, so
// the board's own icons (Catalogue, mocks) never come from the Iconify API either. Dev-only.
addCollection(lucide)

const tabs: { id: string; label: string; component: Component }[] = [
  { id: 'foundations', label: 'Foundations', component: FoundationsTab },
  { id: 'components', label: 'Components', component: ComponentsTab },
  { id: 'patterns', label: 'Patterns', component: PatternsTab },
  { id: 'layouts', label: 'Layouts', component: LayoutsTab },
  { id: 'views', label: 'Views', component: ViewsTab },
  { id: 'setup', label: 'Setup', component: SetupTab },
  { id: 'catalogue', label: 'Catalogue', component: CatalogueTab },
]

const route = useRoute()
const router = useRouter()
const { theme, toggleTheme } = useTheme()

const activeId = computed(() => {
  const q = route.query.tab
  return tabs.some((t) => t.id === q) ? (q as string) : 'foundations'
})
const activeTab = computed(() => tabs.find((t) => t.id === activeId.value) ?? tabs[0]!)

const tabItems = tabs.map((tab, index) => ({ label: `${index + 1}. ${tab.label}`, value: tab.id }))

function select(id: string | number) {
  void router.replace({ query: { ...route.query, tab: String(id) } })
}
</script>

<template>
  <div class="ds-board">
    <header class="ds-board__header">
      <div>
        <h1 class="ds-board__title">Design System Board</h1>
        <p class="ds-muted">Dev-only living catalogue of every layer, rendered from real code.</p>
      </div>
      <UButton
        color="neutral"
        variant="outline"
        :icon="theme === 'dark' ? 'i-lucide-moon' : 'i-lucide-sun'"
        @click="toggleTheme"
      >
        Theme: {{ theme }}
      </UButton>
    </header>

    <UTabs
      :items="tabItems"
      :model-value="activeId"
      :content="false"
      variant="link"
      class="ds-board__tabs"
      aria-label="Design system layers"
      @update:model-value="select"
    />

    <section class="ds-board__panel" role="tabpanel">
      <component :is="activeTab.component" />
    </section>
  </div>
</template>

<style>
/* Board-only helpers (prefixed .ds-) shared by the tabs. */
.ds-board {
  max-width: 1200px;
  margin: 0 auto;
  padding: var(--space-6) var(--space-4) var(--space-12);
}
.ds-board__header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--space-4);
  flex-wrap: wrap;
}
.ds-board__title {
  margin: 0;
  font-size: var(--text-2xl);
}
.ds-board__tabs {
  margin: var(--space-6) 0;
}
.ds-section {
  margin-bottom: var(--space-8);
}
.ds-section > h2 {
  font-size: var(--text-xl);
  margin: 0 0 var(--space-2);
}
.ds-section > h3 {
  font-size: var(--text-md);
  margin: var(--space-4) 0 var(--space-2);
}
.ds-muted {
  color: var(--color-text-muted);
  margin: var(--space-1) 0 0;
  font-size: var(--text-sm);
}
.ds-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: var(--space-3);
}
.ds-stack {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}
.ds-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}
.ds-card {
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-bg);
}
.ds-label {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}
.ds-placeholder {
  display: grid;
  place-items: center;
  min-height: 48px;
  padding: var(--space-2);
  border: 2px dashed var(--color-primary);
  border-radius: var(--radius-sm);
  color: var(--color-primary);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  background: color-mix(in srgb, var(--color-primary) 6%, transparent);
}
.ds-frame {
  height: 360px;
  overflow: auto;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  resize: both;
  min-width: 280px;
  max-width: 100%;
}
.ds-event-log {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}
</style>
