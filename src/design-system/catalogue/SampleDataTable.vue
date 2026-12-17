<script setup lang="ts">
/**
 * Sample: a table of pages in its four states through the PanelState pattern. In the app the
 * state comes from `useLoad()` in a view; here the switcher sets it. Rows are selectable through
 * a `select` column and v-model:row-selection.
 */
import { computed, ref } from 'vue'
import type { TableColumn } from '@nuxt/ui'
import PanelState, { type PanelStateValue } from '@/patterns/PanelState.vue'
import { pageColumns, pageRows, statusColor, type PageRow } from '../mocks/catalogue'
import { mockPanelState } from '../mocks/patterns'

const states: { label: string; value: PanelStateValue }[] = [
  { label: 'Loading', value: 'loading' },
  { label: 'Error', value: 'error' },
  { label: 'Empty', value: 'empty' },
  { label: 'Ready', value: 'ready' },
]
const state = ref<PanelStateValue>('ready')

const columns: TableColumn<PageRow>[] = [{ id: 'select' }, ...pageColumns]
const selection = ref<Record<string, boolean>>({ p2: true })
const selected = computed(() => Object.values(selection.value).filter(Boolean).length)
</script>

<template>
  <div class="sample-table">
    <header class="sample-table__bar">
      <div>
        <h3 class="sample-table__title">Pages</h3>
        <p class="ds-muted">{{ pageRows.length }} pages · {{ selected }} selected</p>
      </div>
      <UTabs v-model="state" :items="states" :content="false" size="sm" aria-label="Table state" />
    </header>

    <PanelState
      v-bind="mockPanelState"
      :state="state"
      @retry="state = 'ready'"
      @action="state = 'ready'"
    >
      <UTable
        v-model:row-selection="selection"
        :data="pageRows"
        :columns="columns"
        :get-row-id="(row) => row.id"
      >
        <template #select-header="{ table }">
          <UCheckbox
            :model-value="
              table.getIsSomePageRowsSelected() ? 'indeterminate' : table.getIsAllPageRowsSelected()
            "
            aria-label="Select all"
            @update:model-value="(value) => table.toggleAllPageRowsSelected(!!value)"
          />
        </template>
        <template #select-cell="{ row }">
          <UCheckbox
            :model-value="row.getIsSelected()"
            :aria-label="`Select ${row.original.title}`"
            @update:model-value="(value) => row.toggleSelected(!!value)"
          />
        </template>
        <template #status-cell="{ row }">
          <UBadge
            :color="statusColor[row.original.status]"
            variant="soft"
            :label="row.original.status"
          />
        </template>
        <template #views-cell="{ row }">{{ row.original.views.toLocaleString('en') }}</template>
      </UTable>

      <template #loading>
        <div class="ds-stack sample-table__skeleton" role="status" aria-label="Loading pages">
          <USkeleton v-for="n in 5" :key="n" class="h-8 w-full" />
        </div>
      </template>
    </PanelState>
  </div>
</template>

<style scoped>
.sample-table {
  padding: var(--space-6);
}
.sample-table__bar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-end;
  gap: var(--space-4);
  margin-bottom: var(--space-4);
}
.sample-table__title {
  margin: 0;
  font-family: var(--font-heading);
  font-size: var(--text-xl);
  font-weight: var(--weight-heading);
}
.sample-table__skeleton {
  gap: var(--space-2);
}
</style>
