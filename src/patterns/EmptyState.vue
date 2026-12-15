<script setup lang="ts">
/**
 * PATTERN (layer 3) — composes Nuxt UI components; props + emit only.
 * Showcased in src/design-system/tabs/PatternsTab.vue.
 */
withDefaults(defineProps<{ title: string; description?: string; actionLabel?: string }>(), {
  description: undefined,
  actionLabel: undefined,
})

const emit = defineEmits<{ action: [] }>()
</script>

<template>
  <section class="empty-state">
    <div class="empty-state__icon" aria-hidden="true">∅</div>
    <h3 class="empty-state__title">{{ title }}</h3>
    <p v-if="description" class="empty-state__description">{{ description }}</p>
    <UButton v-if="actionLabel" color="neutral" variant="outline" @click="emit('action')">
      {{ actionLabel }}
    </UButton>
  </section>
</template>

<style scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-8) var(--space-4);
  text-align: center;
  border: 1px dashed var(--color-border);
  border-radius: var(--radius-lg);
}
.empty-state__icon {
  font-size: var(--text-2xl);
  color: var(--color-text-muted);
}
.empty-state__title {
  margin: 0;
  font-size: var(--text-lg);
}
.empty-state__description {
  margin: 0;
  color: var(--color-text-muted);
  max-width: 40ch;
}
</style>
