<script setup lang="ts">
/**
 * PATTERN (layer 3) — the four states of anything that loads: loading, error, empty, ready.
 * Props + emit only: the view says which state it is in (`useLoad` gives it), this pattern
 * shows it the same way everywhere. `ready` renders the default slot; the other three have a
 * slot of the same name to replace the default look (a skeleton of the content while loading,
 * the product's own words when empty).
 * Loading and empty sit on UEmpty, so switching between them doesn't move the layout; the
 * error is a UAlert announced to assistive tech, with a retry when the view can retry.
 * Showcased in src/design-system/tabs/PatternsTab.vue.
 */
import type { ButtonProps } from '@nuxt/ui'

/** Same union as `useLoad().state`. */
export type PanelStateValue = 'loading' | 'error' | 'empty' | 'ready'

const props = withDefaults(
  defineProps<{
    state: PanelStateValue
    loadingTitle?: string
    emptyTitle?: string
    emptyDescription?: string
    emptyIcon?: string
    /** A button in the empty state (e.g. "Add a flight"); clicking it emits `action`. */
    emptyActionLabel?: string
    errorTitle?: string
    errorDescription?: string
    /** Offer "Try again" on error (emits `retry`). False when retrying cannot help. */
    retryable?: boolean
    retryLabel?: string
  }>(),
  {
    loadingTitle: 'Loading…',
    emptyTitle: 'Nothing here yet',
    emptyDescription: undefined,
    emptyIcon: 'i-lucide-inbox',
    emptyActionLabel: undefined,
    errorTitle: 'Something went wrong',
    errorDescription: undefined,
    retryable: true,
    retryLabel: 'Try again',
  },
)

const emit = defineEmits<{ retry: []; action: [] }>()

defineSlots<{
  default?: () => unknown
  loading?: () => unknown
  empty?: () => unknown
  error?: () => unknown
}>()

const retryActions = (): ButtonProps[] | undefined =>
  props.retryable
    ? [
        {
          label: props.retryLabel,
          icon: 'i-lucide-rotate-cw',
          color: 'neutral',
          variant: 'outline',
          onClick: () => emit('retry'),
        },
      ]
    : undefined

const emptyActions = (): ButtonProps[] | undefined =>
  props.emptyActionLabel
    ? [
        {
          label: props.emptyActionLabel,
          color: 'neutral',
          variant: 'outline',
          onClick: () => emit('action'),
        },
      ]
    : undefined
</script>

<template>
  <div class="panel-state" :data-state="state" :aria-busy="state === 'loading'">
    <slot v-if="state === 'ready'" />

    <template v-else-if="state === 'loading'">
      <slot name="loading">
        <UEmpty role="status" variant="naked" loading :icon="emptyIcon" :title="loadingTitle" />
      </slot>
    </template>

    <template v-else-if="state === 'empty'">
      <slot name="empty">
        <UEmpty
          variant="naked"
          :icon="emptyIcon"
          :title="emptyTitle"
          :description="emptyDescription"
          :actions="emptyActions()"
        />
      </slot>
    </template>

    <template v-else>
      <slot name="error">
        <UAlert
          role="alert"
          color="error"
          variant="subtle"
          icon="i-lucide-triangle-alert"
          :title="errorTitle"
          :description="errorDescription"
          :actions="retryActions()"
        />
      </slot>
    </template>
  </div>
</template>
