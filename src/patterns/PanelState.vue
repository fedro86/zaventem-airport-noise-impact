<script setup lang="ts">
/**
 * PATTERN (layer 3) — the four states of anything that loads: loading, error, empty, ready.
 * The root carries `data-panel-state` (and `data-panel-refreshing`) for tests and Bombadil:
 * not `data-state`, which Nuxt UI's own parts (a switch, a collapsible) set on themselves.
 * Props + emit only: the view says which state it is in (`useLoad` gives it), this pattern
 * shows it the same way everywhere. `ready` renders the default slot; the other three have a
 * slot of the same name to replace the default look (a skeleton of the content while loading,
 * the product's own words when empty).
 * Loading and empty sit on UEmpty, so switching between them doesn't move the layout; the
 * error is a UAlert announced to assistive tech, with a retry when the view can retry.
 * With something on screen (ready or empty), `refreshing` draws a thin bar above it and `stale`
 * (the last refresh failed) a compact notice with a retry: the content never blinks away.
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
    /** A reload is running; the content stays (useLoad().refreshing). */
    refreshing?: boolean
    /** The last reload failed; the content shown is the previous one (useLoad().stale). */
    stale?: boolean
    staleTitle?: string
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
    refreshing: false,
    stale: false,
    staleTitle: 'Couldn’t refresh: showing the last data',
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
  <div
    class="panel-state"
    :data-panel-state="state"
    :data-panel-refreshing="refreshing || undefined"
    :aria-busy="state === 'loading' || refreshing"
  >
    <template v-if="state === 'ready' || state === 'empty'">
      <UProgress
        v-if="refreshing"
        class="panel-state__refresh"
        size="2xs"
        color="neutral"
        aria-label="Refreshing"
      />
      <UAlert
        v-if="stale && !refreshing"
        class="panel-state__stale"
        role="status"
        color="warning"
        variant="subtle"
        icon="i-lucide-cloud-off"
        :title="staleTitle"
        :description="errorDescription"
        :actions="retryActions()"
        orientation="horizontal"
      />
    </template>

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

<style scoped>
.panel-state {
  position: relative;
}
/* Over the content's top edge, so it appears and goes without moving anything. */
.panel-state__refresh {
  position: absolute;
  inset-inline: 0;
  top: 0;
}
.panel-state__stale {
  margin-bottom: var(--space-3);
}
</style>
