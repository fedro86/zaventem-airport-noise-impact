<script setup lang="ts">
import CatalogueItem from './CatalogueItem.vue'
import { buttonSizes, buttonVariants, colors, mockDropdownItems } from '../mocks/components'
</script>

<template>
  <section class="ds-section">
    <h2>Actions</h2>
    <p class="ds-muted">
      Reach for these when the user does something. One solid button per area is the main action;
      the others step down to outline, soft or ghost.
    </p>

    <CatalogueItem
      name="UButton"
      note="Color × variant, then sizes, loading, icon-only (give it an aria-label)."
    >
      <div class="ds-stack">
        <div v-for="c in colors" :key="c" class="ds-row">
          <span class="ds-label catalogue-label">{{ c }}</span>
          <UButton v-for="v in buttonVariants" :key="v" :color="c" :variant="v" :label="v" />
        </div>
        <div class="ds-row">
          <UButton v-for="s in buttonSizes" :key="s" :size="s" :label="s" />
        </div>
        <div class="ds-row">
          <UButton loading label="Saving" />
          <UButton icon="i-lucide-plus" label="New page" />
          <UButton
            trailing-icon="i-lucide-arrow-right"
            color="neutral"
            variant="outline"
            label="Next"
          />
          <UButton icon="i-lucide-pencil" aria-label="Edit" color="neutral" variant="ghost" />
          <UButton icon="i-lucide-trash" aria-label="Delete" color="error" variant="soft" />
          <UButton disabled label="Disabled" />
          <UButton href="#docs" variant="link" label="A link that looks like a button" />
        </div>
      </div>
    </CatalogueItem>

    <CatalogueItem
      name="UFieldGroup"
      note="Buttons (or an input and a button) joined into one control."
    >
      <div class="ds-row">
        <UFieldGroup>
          <UButton color="neutral" variant="outline" icon="i-lucide-align-left" aria-label="Left" />
          <UButton
            color="neutral"
            variant="outline"
            icon="i-lucide-align-center"
            aria-label="Center"
          />
          <UButton
            color="neutral"
            variant="outline"
            icon="i-lucide-align-right"
            aria-label="Right"
          />
        </UFieldGroup>
        <UFieldGroup>
          <UInput model-value="almost-a-cms.dev/pricing" readonly />
          <UButton color="neutral" variant="subtle" icon="i-lucide-copy" aria-label="Copy link" />
        </UFieldGroup>
        <UFieldGroup>
          <UButton label="Publish" />
          <UDropdownMenu :items="mockDropdownItems">
            <UButton icon="i-lucide-chevron-down" aria-label="More publish options" />
          </UDropdownMenu>
        </UFieldGroup>
      </div>
    </CatalogueItem>

    <CatalogueItem
      name="UDropdownMenu"
      note="A short list of actions behind one button; groups are arrays of items."
    >
      <UDropdownMenu :items="mockDropdownItems">
        <UButton color="neutral" variant="outline" icon="i-lucide-ellipsis" label="Actions" />
      </UDropdownMenu>
    </CatalogueItem>

    <CatalogueItem name="UKbd" note="A keyboard key, alone or in tooltips and menus (kbds).">
      <div class="ds-row">
        <span class="ds-row catalogue-keys">
          <UKbd value="meta" />
          <UKbd value="K" />
        </span>
        <span class="ds-row catalogue-keys">
          <UKbd value="shift" variant="solid" />
          <UKbd value="enter" variant="solid" />
        </span>
        <UKbd value="esc" variant="soft" />
      </div>
    </CatalogueItem>
  </section>
</template>

<style scoped>
.catalogue-label {
  min-width: 6rem;
}
.catalogue-keys {
  gap: var(--space-1);
}
</style>
