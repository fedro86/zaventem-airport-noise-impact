<script setup lang="ts">
withDefaults(defineProps<{
  kind: 'loading' | 'error' | 'empty' | 'warning'
  message?: string
  lines?: number
}>(), { message: '', lines: 2 })
</script>

<template>
  <div
    v-if="kind === 'loading'"
    class="space-y-2"
    role="status"
    aria-live="polite"
    data-testid="panel-loading"
  >
    <span class="sr-only">{{ message || 'Loading…' }}</span>
    <USkeleton
      v-for="i in lines"
      :key="i"
      class="h-4"
      :class="i === lines ? 'w-2/3' : 'w-full'"
    />
  </div>
  <div
    v-else
    class="flex items-start gap-2 rounded-md px-2.5 py-2 text-sm"
    :class="{
      'bg-error/10 text-error': kind === 'error',
      'bg-warning/10 text-warning': kind === 'warning',
      'bg-elevated text-muted': kind === 'empty'
    }"
    :role="kind === 'error' ? 'alert' : 'status'"
    :data-testid="`panel-${kind}`"
  >
    <UIcon
      :name="kind === 'empty' ? 'i-lucide-inbox' : kind === 'warning' ? 'i-lucide-triangle-alert' : 'i-lucide-circle-x'"
      class="mt-0.5 size-4 shrink-0"
    />
    <p class="min-w-0 flex-1 break-words">
      {{ message }}
      <slot />
    </p>
  </div>
</template>
