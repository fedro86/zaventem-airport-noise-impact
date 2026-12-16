<script setup lang="ts">
export type PanelStatus = 'loading' | 'error' | 'empty' | 'ready'

defineProps<{
  title: string
  status: PanelStatus
  error?: string | null
  emptyText?: string
  retryLabel?: string
}>()

defineEmits<{ retry: [] }>()
</script>

<template>
  <section
    class="rounded-lg border border-default bg-elevated/60 p-3"
    :data-status="status"
    :aria-busy="status === 'loading'"
  >
    <header class="mb-2 flex items-center justify-between gap-2">
      <h2 class="text-xs font-semibold tracking-wider text-muted uppercase">
        {{ title }}
      </h2>
      <div class="flex items-center gap-1">
        <slot name="actions" />
      </div>
    </header>

    <div
      v-if="status === 'loading'"
      class="space-y-2"
      role="status"
    >
      <span class="sr-only">Loading {{ title }}…</span>
      <USkeleton class="h-4 w-3/4" />
      <USkeleton class="h-4 w-1/2" />
      <USkeleton class="h-4 w-2/3" />
    </div>

    <div
      v-else-if="status === 'error'"
      role="alert"
      class="rounded-md border border-error/40 bg-error/10 p-2 text-sm"
    >
      <p class="font-medium text-error">
        {{ title }} unavailable
      </p>
      <p class="mt-0.5 text-muted">
        {{ error || 'Something went wrong.' }}
      </p>
      <UButton
        v-if="retryLabel"
        class="mt-2"
        size="xs"
        color="neutral"
        variant="outline"
        :label="retryLabel"
        @click="$emit('retry')"
      />
    </div>

    <div
      v-else-if="status === 'empty'"
      class="rounded-md border border-dashed border-default p-2 text-sm text-muted"
    >
      {{ emptyText || 'Nothing to show.' }}
      <slot name="empty" />
    </div>

    <slot v-else />
  </section>
</template>
