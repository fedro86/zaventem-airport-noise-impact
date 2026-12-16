<script setup lang="ts">
import { ref } from 'vue'
import CatalogueItem from './CatalogueItem.vue'
import { commandGroups, contextItems } from '../mocks/catalogue'

const modalOpen = ref(false)
const picked = ref('')
</script>

<template>
  <section class="ds-section">
    <h2>Overlays</h2>
    <p class="ds-muted">
      Reach for these when a task needs the user's full attention (modal), room beside the page
      (slideover), a sheet on touch screens (drawer), or a small detail on demand (popover). Each
      one opens from the element in its default slot.
    </p>

    <CatalogueItem
      name="UModal"
      note="A short task that blocks the page: confirm, rename, a small form."
    >
      <UModal
        v-model:open="modalOpen"
        title="Delete “Pricing”?"
        description="The page and its history go to the archive."
      >
        <UButton color="error" variant="soft" icon="i-lucide-trash" label="Delete page" />
        <template #footer="{ close }">
          <div class="ds-row catalogue-end">
            <UButton color="neutral" variant="ghost" label="Cancel" @click="close" />
            <UButton color="error" label="Delete" @click="close" />
          </div>
        </template>
      </UModal>
    </CatalogueItem>

    <CatalogueItem
      name="USlideover"
      note="Details or settings beside the page, which stays in view."
    >
      <USlideover title="Page settings" description="Changes save as you go.">
        <UButton
          color="neutral"
          variant="outline"
          icon="i-lucide-panel-right"
          label="Open settings"
        />
        <template #body>
          <div class="ds-stack">
            <UFormField label="Slug"><UInput model-value="pricing" class="w-full" /></UFormField>
            <USwitch label="Show in navigation" :default-value="true" />
          </div>
        </template>
      </USlideover>
    </CatalogueItem>

    <CatalogueItem
      name="UDrawer"
      note="A sheet from an edge, dragged closed; the touch-friendly modal."
    >
      <UDrawer title="Share the page" description="Anyone with the link can read it.">
        <UButton color="neutral" variant="outline" icon="i-lucide-share-2" label="Share" />
        <template #body>
          <UFieldGroup class="w-full">
            <UInput model-value="almost-a-cms.dev/pricing" readonly class="w-full" />
            <UButton color="neutral" variant="subtle" icon="i-lucide-copy" aria-label="Copy link" />
          </UFieldGroup>
        </template>
      </UDrawer>
    </CatalogueItem>

    <CatalogueItem
      name="UPopover"
      note="A small panel anchored to its trigger, closed by a click outside."
    >
      <UPopover>
        <UButton
          color="neutral"
          variant="outline"
          icon="i-lucide-calendar-clock"
          label="Schedule"
        />
        <template #content>
          <div class="ds-stack catalogue-popover">
            <strong>Publish later</strong>
            <p class="ds-muted">Pick a time in the publish dialog; it goes live at 9:00.</p>
          </div>
        </template>
      </UPopover>
    </CatalogueItem>

    <CatalogueItem
      name="UContextMenu"
      note="Actions on a right-click (or long press) over an area."
    >
      <UContextMenu :items="contextItems">
        <div class="catalogue-target">Right-click here</div>
      </UContextMenu>
    </CatalogueItem>

    <CatalogueItem
      name="UCommandPalette"
      narrow
      note="Search over actions and items, by keyboard; put it in a UModal for ⌘K."
    >
      <div class="catalogue-palette">
        <UCommandPalette
          :groups="commandGroups"
          placeholder="Search actions and pages…"
          @update:model-value="(item) => (picked = item?.label ?? '')"
        />
      </div>
      <p v-if="picked" class="ds-event-log">picked: {{ picked }}</p>
    </CatalogueItem>
  </section>
</template>

<style scoped>
.catalogue-end {
  justify-content: flex-end;
  width: 100%;
}
.catalogue-popover {
  max-width: var(--size-panel);
  padding: var(--space-3);
}
.catalogue-target {
  display: grid;
  place-items: center;
  min-height: 96px;
  max-width: var(--size-content-narrow);
  border: 1px dashed var(--color-border);
  border-radius: var(--radius-md);
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}
.catalogue-palette {
  display: grid;
  grid-template-rows: minmax(0, 1fr);
  height: 320px;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}
</style>
