<script setup lang="ts">
/**
 * PATTERN (layer 3) — every piece of content as one tile of the mark, live ones first, then the
 * almost-done, then the put-away. The legend counts each state and filters by it (v-model:filter);
 * pointing at a tile names it; choosing one emits `open`. Pure: items in, events out.
 * Showcased in src/design-system/tabs/PatternsTab.vue.
 */
import { computed, ref } from 'vue'
import ContentTile, { type ContentTileState } from '@/components/ContentTile.vue'

export type MosaicStatus = 'published' | 'draft' | 'archived'

export interface MosaicItem {
  id: string
  title: string
  status: MosaicStatus
}

const props = defineProps<{ items: MosaicItem[] }>()
const filter = defineModel<MosaicStatus | null>('filter', { default: null })
const emit = defineEmits<{ open: [id: string] }>()

const STATES: { status: MosaicStatus; tile: ContentTileState; label: string }[] = [
  { status: 'published', tile: 'placed', label: 'Published' },
  { status: 'draft', tile: 'almost', label: 'Draft' },
  { status: 'archived', tile: 'faded', label: 'Archived' },
]
const byStatus = Object.fromEntries(STATES.map((s) => [s.status, s])) as Record<
  MosaicStatus,
  (typeof STATES)[number]
>

const sorted = computed(() =>
  STATES.flatMap((s) => props.items.filter((item) => item.status === s.status)),
)
const counts = computed(() =>
  Object.fromEntries(
    STATES.map((s) => [s.status, props.items.filter((i) => i.status === s.status).length]),
  ),
)

const pointed = ref<MosaicItem | null>(null)

function toggle(status: MosaicStatus) {
  filter.value = filter.value === status ? null : status
}
</script>

<template>
  <section class="content-mosaic">
    <ol class="content-mosaic__tiles" @mouseleave="pointed = null">
      <li v-for="item in sorted" :key="item.id">
        <button
          type="button"
          class="content-mosaic__tile"
          :class="{ 'content-mosaic__tile--dim': filter && filter !== item.status }"
          :aria-label="`${item.title}, ${byStatus[item.status].label.toLowerCase()}`"
          @mouseenter="pointed = item"
          @focus="pointed = item"
          @blur="pointed = null"
          @click="emit('open', item.id)"
        >
          <ContentTile :state="byStatus[item.status].tile" size="fill" />
        </button>
      </li>
    </ol>

    <p class="content-mosaic__caption" aria-hidden="true">
      <template v-if="pointed">
        <strong>{{ pointed.title }}</strong>
        <span class="content-mosaic__muted">{{ byStatus[pointed.status].label }}</span>
      </template>
      <span v-else class="content-mosaic__muted">Point at a tile to see the page.</span>
    </p>

    <div class="content-mosaic__legend" role="group" aria-label="Filter by status">
      <button
        v-for="s in STATES"
        :key="s.status"
        type="button"
        class="content-mosaic__key"
        :class="{ 'content-mosaic__key--on': filter === s.status }"
        :aria-pressed="filter === s.status"
        @click="toggle(s.status)"
      >
        <ContentTile :state="s.tile" size="sm" />
        {{ s.label }}
        <span class="content-mosaic__count">{{ counts[s.status] }}</span>
      </button>
    </div>
  </section>
</template>

<style scoped>
.content-mosaic {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.content-mosaic__legend {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
.content-mosaic__key {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-1) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-bg);
  color: var(--color-text);
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  cursor: pointer;
}
.content-mosaic__key:hover {
  background: var(--color-surface);
}
.content-mosaic__key--on {
  border-color: var(--color-text);
  background: var(--color-surface);
}
.content-mosaic__count {
  color: var(--color-text-muted);
  font-variant-numeric: tabular-nums;
}
/* Rows of six, like the mark repeated: the shape stays a block as the content grows. */
.content-mosaic__tiles {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, var(--space-12)));
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}
.content-mosaic__tile {
  display: block;
  width: 100%;
  padding: 0;
  border: 0;
  border-radius: var(--radius-md);
  background: none;
  cursor: pointer;
  transition:
    transform 120ms ease-out,
    opacity 120ms ease-out;
}
.content-mosaic__tile:hover,
.content-mosaic__tile:focus-visible {
  transform: translateY(-3px);
}
.content-mosaic__tile--dim {
  opacity: 0.25;
}
.content-mosaic__key:focus-visible,
.content-mosaic__tile:focus-visible {
  outline: 2px solid var(--color-focus-ring);
  outline-offset: 2px;
}
.content-mosaic__caption {
  display: flex;
  gap: var(--space-2);
  min-height: 1.5em;
  margin: 0;
  font-size: var(--text-sm);
}
.content-mosaic__muted {
  color: var(--color-text-muted);
}
@media (prefers-reduced-motion: reduce) {
  .content-mosaic__tile {
    transition: none;
  }
  .content-mosaic__tile:hover,
  .content-mosaic__tile:focus-visible {
    transform: none;
  }
}
</style>
