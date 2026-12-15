<script setup lang="ts">
/**
 * VIEW (layer 5) — child of ShellView: the content at a glance. The mosaic shows every page as
 * one tile of the mark and filters the list below; the search narrows it by title.
 * Wires the items service into patterns. Previewed in src/design-system/tabs/ViewsTab.vue.
 */
import { computed, onMounted, ref } from 'vue'
import SearchBar from '@/patterns/SearchBar.vue'
import EmptyState from '@/patterns/EmptyState.vue'
import ContentMosaic, { type MosaicStatus } from '@/patterns/ContentMosaic.vue'
import ContentTile, { type ContentTileState } from '@/components/ContentTile.vue'
import type { TableColumn } from '@nuxt/ui'
import { fetchItems, type Item, type ItemStatus } from '@/services/itemsApi'

const toast = useToast()

const all = ref<Item[]>([])
const query = ref('')
const found = ref<Item[]>([])
const loading = ref(false)
const filter = ref<MosaicStatus | null>(null)

const rows = computed(() =>
  filter.value ? found.value.filter((item) => item.status === filter.value) : found.value,
)

const live = computed(() => all.value.filter((i) => i.status === 'published').length)
const almost = computed(() => all.value.filter((i) => i.status === 'draft').length)

const columns: TableColumn<Item>[] = [
  { accessorKey: 'title', header: 'Page' },
  { accessorKey: 'status', header: 'Status' },
  { accessorKey: 'editedDaysAgo', header: 'Last edit' },
]

const tileByStatus: Record<ItemStatus, ContentTileState> = {
  published: 'placed',
  draft: 'almost',
  archived: 'faded',
}
const labelByStatus: Record<ItemStatus, string> = {
  published: 'Published',
  draft: 'Draft',
  archived: 'Archived',
}

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
function edited(days: number) {
  if (days < 30) return relative.format(-days, 'day')
  if (days < 365) return relative.format(-Math.round(days / 30), 'month')
  return relative.format(-Math.round(days / 365), 'year')
}

async function search(q = '') {
  loading.value = true
  try {
    found.value = await fetchItems(q)
  } finally {
    loading.value = false
  }
}

function reset() {
  query.value = ''
  filter.value = null
  void search()
}

function open(id: string) {
  const item = all.value.find((i) => i.id === id)
  toast.add({ title: item?.title ?? 'Page', description: 'There is no editor in this demo.' })
}

onMounted(async () => {
  all.value = await fetchItems()
  found.value = all.value
})
</script>

<template>
  <div class="dashboard">
    <div class="dashboard__overview">
      <header>
        <h1 class="dashboard__title">Content</h1>
        <p v-if="all.length" class="dashboard__lead">
          {{ live }} of {{ all.length }} pages are live, {{ almost }} are almost there.
        </p>
      </header>
      <ContentMosaic v-model:filter="filter" :items="all" @open="open" />
    </div>

    <section class="dashboard__list" aria-label="Pages">
      <SearchBar v-model="query" placeholder="Search pages…" @search="search" @clear="reset" />

      <UTable v-if="loading || rows.length" :data="rows" :columns="columns" :loading="loading">
        <template #title-cell="{ row }">
          <span class="dashboard__page">{{ row.original.title }}</span>
        </template>
        <template #status-cell="{ row }">
          <span class="dashboard__status">
            <ContentTile :state="tileByStatus[(row.original as Item).status]" size="sm" />
            {{ labelByStatus[(row.original as Item).status] }}
          </span>
        </template>
        <template #editedDaysAgo-cell="{ row }">
          <span class="dashboard__muted">{{ edited((row.original as Item).editedDaysAgo) }}</span>
        </template>
      </UTable>
      <EmptyState
        v-else
        title="No pages found"
        description="Try another title, or clear the status filter."
        action-label="Show all pages"
        @action="reset"
      />
    </section>
  </div>
</template>

<style scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
  width: 100%;
  max-width: 72rem;
  margin: 0 auto;
  padding: var(--space-6) var(--space-4) var(--space-12);
}
.dashboard__overview {
  display: grid;
  grid-template-columns: minmax(14rem, 1fr) minmax(0, 1.4fr);
  gap: var(--space-8);
  align-items: start;
  padding-bottom: var(--space-8);
  border-bottom: 1px solid var(--color-border);
}
.dashboard__title {
  margin: 0 0 var(--space-2);
  font-size: var(--text-display);
  line-height: 1.05;
}
.dashboard__lead {
  max-width: 32ch;
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--text-lg);
}
.dashboard__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.dashboard__page {
  color: var(--color-text);
  font-weight: var(--weight-medium);
}
.dashboard__status {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--color-text);
}
.dashboard__muted {
  color: var(--color-text-muted);
}
@media (max-width: 640px) {
  .dashboard__title {
    font-size: var(--text-2xl);
  }
}
@media (max-width: 860px) {
  .dashboard__overview {
    grid-template-columns: 1fr;
  }
}
/* Small screens keep page and status; the last edit is one tap away in a real editor. */
@media (max-width: 640px) {
  .dashboard__list :deep(th:nth-child(3)),
  .dashboard__list :deep(td:nth-child(3)) {
    display: none;
  }
  .dashboard__list :deep(td) {
    white-space: normal;
  }
}
</style>
