<script setup lang="ts">
/**
 * COMPONENT (layer 2) — the frame of every dashboard panel: a header, then exactly one of the
 * four states (loading, error, empty, ready). A failure stays inside its panel.
 * Showcased in src/design-system/tabs/ComponentsTab.vue.
 */
export type PanelStatus = 'loading' | 'error' | 'empty' | 'ready'

withDefaults(
  defineProps<{
    title: string
    icon?: string
    status: PanelStatus
    /** Shown in the error state. */
    errorMessage?: string
    /** Shown in the empty state. */
    emptyMessage?: string
    /** Label of the retry button in the error state; no button when empty. */
    retryLabel?: string
    /** Number of skeleton lines in the loading state. */
    loadingLines?: number
  }>(),
  {
    icon: undefined,
    errorMessage: 'Something went wrong.',
    emptyMessage: 'Nothing to show yet.',
    retryLabel: 'Try again',
    loadingLines: 3,
  },
)

defineEmits<{ retry: [] }>()

defineSlots<{
  default?: () => unknown
  actions?: () => unknown
  footer?: () => unknown
}>()
</script>

<template>
  <section
    class="panel"
    :aria-label="title"
    :aria-busy="status === 'loading'"
    :data-status="status"
  >
    <header class="panel__header">
      <h2 class="panel__title">
        <UIcon v-if="icon" :name="icon" class="panel__icon" />
        {{ title }}
      </h2>
      <div v-if="$slots.actions" class="panel__actions"><slot name="actions" /></div>
    </header>

    <div v-if="status === 'loading'" class="panel__loading" role="status">
      <span class="sr-only">Loading {{ title }}…</span>
      <USkeleton v-for="n in loadingLines" :key="n" class="panel__skeleton" />
    </div>

    <UAlert
      v-else-if="status === 'error'"
      color="error"
      variant="soft"
      icon="i-lucide-triangle-alert"
      :title="`${title} unavailable`"
      :description="errorMessage"
      :actions="
        retryLabel
          ? [
              {
                label: retryLabel,
                color: 'error',
                variant: 'outline',
                size: 'xs',
                onClick: () => $emit('retry'),
              },
            ]
          : undefined
      "
      role="alert"
    />

    <p v-else-if="status === 'empty'" class="panel__empty">
      <UIcon name="i-lucide-circle-dashed" />
      {{ emptyMessage }}
    </p>

    <div v-else class="panel__body"><slot /></div>

    <footer v-if="$slots.footer" class="panel__footer"><slot name="footer" /></footer>
  </section>
</template>

<style scoped>
.panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  min-width: 0;
}
.panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}
.panel__title {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin: 0;
  font-family: var(--font-heading);
  font-size: var(--text-sm);
  font-weight: var(--weight-bold);
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--color-text-muted);
}
.panel__icon {
  color: var(--color-text);
}
.panel__actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.panel__loading {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.panel__skeleton {
  height: var(--space-4);
}
.panel__skeleton:first-of-type {
  height: var(--space-8);
}
.panel__empty {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}
.panel__footer {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  line-height: var(--leading-normal);
}
</style>
