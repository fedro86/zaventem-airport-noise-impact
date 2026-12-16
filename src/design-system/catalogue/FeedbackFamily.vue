<script setup lang="ts">
import { ref } from 'vue'
import CatalogueItem from './CatalogueItem.vue'
import { colors } from '../mocks/components'

const toast = useToast()
const showBanner = ref(true)

function notify(color: (typeof colors)[number]) {
  toast.add({
    title: `Page saved (${color})`,
    description: 'Readers see it now.',
    color,
    icon: 'i-lucide-check',
  })
}
</script>

<template>
  <section class="ds-section">
    <h2>Feedback</h2>
    <p class="ds-muted">
      Reach for these to tell the user what happened or what to do next: inline (alert, empty), for
      a moment (toast, tooltip), or across the page (banner).
    </p>

    <CatalogueItem
      name="UAlert"
      note="A message in the flow of the page; subtle for most, with actions or a close button."
    >
      <div class="ds-stack">
        <UAlert
          color="success"
          variant="subtle"
          icon="i-lucide-circle-check"
          title="Page published"
        />
        <UAlert
          color="warning"
          variant="subtle"
          icon="i-lucide-triangle-alert"
          title="Two links are broken"
          description="Fix them before the page goes live."
          :actions="[{ label: 'Show links', color: 'neutral', variant: 'outline' }]"
        />
        <UAlert color="primary" variant="soft" icon="i-lucide-info" title="Autosave is on" close />
        <UAlert
          color="neutral"
          variant="outline"
          title="Outline, no icon"
          description="For a quiet note."
        />
      </div>
    </CatalogueItem>

    <CatalogueItem name="UEmpty" note="Nothing to show yet, with the next step as a button.">
      <UEmpty
        variant="outline"
        icon="i-lucide-image"
        title="No media yet"
        description="Images and files you upload show up here."
        :actions="[{ label: 'Upload', icon: 'i-lucide-upload' }]"
      />
    </CatalogueItem>

    <CatalogueItem
      name="useToast"
      note="toast.add({ title, color }) for a short-lived confirmation. One per color:"
    >
      <div class="ds-row">
        <UButton
          v-for="c in colors"
          :key="c"
          :color="c"
          variant="outline"
          :label="c"
          @click="notify(c)"
        />
      </div>
    </CatalogueItem>

    <CatalogueItem
      name="UTooltip"
      note="A label for an icon button, with its shortcut. Hover or focus."
    >
      <div class="ds-row">
        <UTooltip text="Save" :kbds="['meta', 'S']">
          <UButton icon="i-lucide-save" color="neutral" variant="outline" aria-label="Save" />
        </UTooltip>
        <UTooltip text="Preview the page">
          <UButton icon="i-lucide-eye" color="neutral" variant="outline" aria-label="Preview" />
        </UTooltip>
      </div>
    </CatalogueItem>

    <CatalogueItem
      name="UBanner"
      note="Across the top of the page, for news that concerns every screen."
    >
      <UBanner
        v-if="showBanner"
        icon="i-lucide-megaphone"
        title="Scheduled maintenance on Sunday, 02:00–03:00."
        :actions="[
          {
            label: 'Details',
            color: 'neutral',
            variant: 'outline',
            trailingIcon: 'i-lucide-arrow-right',
          },
        ]"
        close
        @close="showBanner = false"
      />
      <UButton
        v-else
        color="neutral"
        variant="link"
        label="Show the banner again"
        @click="showBanner = true"
      />
    </CatalogueItem>
  </section>
</template>
