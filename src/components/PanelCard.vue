<script setup lang="ts">
defineProps<{
  title: string
  icon?: string
  /** Panel state, exposed as a data attribute for tests and styling. */
  state?: string
}>()
</script>

<template>
  <section
    class="rounded-lg border border-default bg-default/85 p-3 backdrop-blur-sm"
    :data-state="state"
    :aria-label="title"
  >
    <header class="mb-2 flex items-center gap-2">
      <UIcon
        v-if="icon"
        :name="icon"
        class="size-4 shrink-0 text-muted"
      />
      <h2 class="flex-1 truncate text-xs font-semibold tracking-wider text-muted uppercase">
        {{ title }}
      </h2>
      <slot name="actions" />
    </header>
    <slot />
  </section>
</template>
