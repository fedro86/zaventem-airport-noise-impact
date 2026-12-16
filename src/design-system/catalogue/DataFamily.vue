<script setup lang="ts">
import { ref, shallowRef } from 'vue'
import CatalogueItem from './CatalogueItem.vue'
import { colors } from '../mocks/components'
import {
  faqItems,
  historyItems,
  pageColumns,
  pageRows,
  pageTabs,
  people,
  siteTree,
  statusColor,
} from '../mocks/catalogue'

const sorting = ref([{ id: 'views', desc: true }])
const progress = ref(64)
// A CalendarDate from @internationalized/date sets a value; empty, it opens on today.
const day = shallowRef()

/** Sort icon for a header button: whole icon names, so the build can bundle them. */
function sortIcon(sorted: false | 'asc' | 'desc') {
  if (sorted === 'asc') return 'i-lucide-arrow-up-narrow-wide'
  if (sorted === 'desc') return 'i-lucide-arrow-down-wide-narrow'
  return 'i-lucide-arrow-up-down'
}
</script>

<template>
  <section class="ds-section">
    <h2>Data display</h2>
    <p class="ds-muted">
      Reach for these to show what the product holds: labels, people, lists, numbers and the shape
      of what is still loading.
    </p>

    <CatalogueItem
      name="UBadge"
      note="A short status or count; soft for most, solid for the one that must stand out."
    >
      <div class="ds-row">
        <UBadge v-for="c in colors" :key="c" :color="c" variant="soft" :label="c" />
        <UBadge color="primary" icon="i-lucide-star" label="Featured" />
        <UBadge color="neutral" variant="outline" size="sm" label="v2.4" />
      </div>
    </CatalogueItem>

    <CatalogueItem
      :name="['UAvatar', 'UAvatarGroup']"
      note="Initials from alt when there is no picture; a group shows the first few and +n."
    >
      <div class="ds-row">
        <UAvatar v-for="name in people.slice(0, 3)" :key="name" :alt="name" size="md" />
        <UAvatar
          alt="Ada Lovelace"
          size="lg"
          :chip="{ color: 'success', position: 'bottom-right' }"
        />
        <UAvatarGroup :max="3" size="sm">
          <UAvatar v-for="name in people" :key="name" :alt="name" />
        </UAvatarGroup>
      </div>
    </CatalogueItem>

    <CatalogueItem name="UChip" note="A dot or a small count pinned to an icon or avatar.">
      <div class="ds-row">
        <UChip :text="3" size="3xl">
          <UButton
            icon="i-lucide-bell"
            color="neutral"
            variant="subtle"
            aria-label="3 notifications"
          />
        </UChip>
        <UChip color="warning" inset>
          <UAvatar alt="Grace Hopper" />
        </UChip>
      </div>
    </CatalogueItem>

    <CatalogueItem
      name="UCard"
      narrow
      note="One block with a header and a footer; don't line up rows of equal cards."
    >
      <UCard>
        <template #header>
          <div class="ds-row catalogue-between">
            <strong>Spring campaign</strong>
            <UBadge color="secondary" variant="soft" label="archived" />
          </div>
        </template>
        <p>12,040 views in six weeks, mostly from the newsletter.</p>
        <template #footer>
          <div class="ds-row">
            <UButton label="Restore" />
            <UButton color="neutral" variant="ghost" label="Delete" />
          </div>
        </template>
      </UCard>
    </CatalogueItem>

    <CatalogueItem
      name="UTable"
      note="Rows and columns; sorting through v-model:sorting and a header slot."
    >
      <UTable v-model:sorting="sorting" :data="pageRows" :columns="pageColumns">
        <template #views-header="{ column }">
          <UButton
            color="neutral"
            variant="ghost"
            label="Views"
            :trailing-icon="sortIcon(column.getIsSorted())"
            @click="column.toggleSorting(column.getIsSorted() === 'asc')"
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
    </CatalogueItem>

    <CatalogueItem
      name="UProgress"
      narrow
      note="How far along; with no value it runs as indeterminate."
    >
      <div class="ds-stack">
        <UProgress v-model="progress" status />
        <UProgress :model-value="1" :max="['Write', 'Review', 'Publish']" color="accent" status />
        <UProgress color="neutral" />
      </div>
    </CatalogueItem>

    <CatalogueItem
      name="USkeleton"
      note="The shape of content that is still loading, sized with layout utilities."
    >
      <div class="ds-row">
        <USkeleton class="size-10 rounded-full" />
        <div class="ds-stack catalogue-skeleton">
          <USkeleton class="h-4 w-48" />
          <USkeleton class="h-4 w-32" />
        </div>
      </div>
    </CatalogueItem>

    <CatalogueItem
      name="USeparator"
      narrow
      note="A rule between groups, with an optional label or icon."
    >
      <div class="ds-stack">
        <USeparator />
        <USeparator label="or" />
        <USeparator icon="i-lucide-file-text" color="primary" type="dashed" />
      </div>
    </CatalogueItem>

    <CatalogueItem
      name="UTimeline"
      narrow
      note="Events in order; the value marks how far it has got."
    >
      <UTimeline :items="historyItems" :default-value="2" />
    </CatalogueItem>

    <CatalogueItem
      name="UAccordion"
      narrow
      note="Questions and answers, or settings the reader opens one at a time."
    >
      <UAccordion :items="faqItems" />
    </CatalogueItem>

    <CatalogueItem
      name="UTabs"
      narrow
      note="Views of the same thing; pill by default, link for a quieter bar."
    >
      <div class="ds-stack">
        <UTabs :items="pageTabs" />
        <UTabs :items="pageTabs" variant="link" color="neutral" :content="false" />
      </div>
    </CatalogueItem>

    <CatalogueItem name="UCalendar" note="A month to pick a day (or a range) from.">
      <div class="catalogue-calendar"><UCalendar v-model="day" /></div>
    </CatalogueItem>

    <CatalogueItem
      name="UTree"
      narrow
      note="Nested items that open and close: a site map, folders."
    >
      <UTree :items="siteTree" />
    </CatalogueItem>
  </section>
</template>

<style scoped>
.catalogue-between {
  justify-content: space-between;
}
.catalogue-skeleton {
  gap: var(--space-2);
}
.catalogue-calendar {
  max-width: var(--size-panel);
}
</style>
