<script setup lang="ts">
/**
 * One entry of the Catalogue: the component's tag, whether the project already uses it (with
 * the files in a tooltip), a short note, then the live example in the default slot.
 */
import { computed } from 'vue'
import { projectUsage } from './projectUsage'
import { shortPath } from './usage'

const props = defineProps<{
  /** One tag (`UButton`), a family shown together (`['UAvatar', 'UAvatarGroup']`), or `useToast`. */
  name: string | string[]
  note?: string
  /** Keep the example to a reading width (lists, sliders, palettes); tables and grids stay wide. */
  narrow?: boolean
}>()

const entries = computed(() =>
  (Array.isArray(props.name) ? props.name : [props.name]).map((tag) => {
    const files = projectUsage[tag] ?? []
    const label = tag.startsWith('use') ? `${tag}()` : `<${tag}>`
    return { tag, label, files, tooltip: files.map(shortPath).join(', ') }
  }),
)
</script>

<template>
  <article class="catalogue-item">
    <header class="catalogue-item__head">
      <template v-for="entry in entries" :key="entry.tag">
        <code class="catalogue-item__tag">{{ entry.label }}</code>
        <UTooltip v-if="entry.files.length" :text="entry.tooltip">
          <UBadge color="success" variant="soft" size="sm" icon="i-lucide-check" tabindex="0">
            In use · {{ entry.files.length }}
          </UBadge>
        </UTooltip>
        <UBadge v-else color="neutral" variant="outline" size="sm">Not used yet</UBadge>
      </template>
    </header>
    <p v-if="note" class="ds-muted">{{ note }}</p>
    <div class="catalogue-item__demo" :class="{ 'catalogue-item__demo--narrow': narrow }">
      <slot />
    </div>
  </article>
</template>

<style scoped>
.catalogue-item {
  padding: var(--space-4) 0;
  border-top: 1px solid var(--color-border);
}
.catalogue-item__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}
.catalogue-item__tag {
  font-family: var(--font-mono);
  font-size: var(--text-sm);
  font-weight: var(--weight-bold);
  color: var(--color-text);
}
.catalogue-item__tag:not(:first-child) {
  margin-left: var(--space-3);
}
.catalogue-item__demo {
  margin-top: var(--space-3);
}
.catalogue-item__demo--narrow {
  max-width: var(--size-content-narrow);
}
</style>
