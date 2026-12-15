<script setup lang="ts">
/**
 * PATTERN (layer 3) — composes Nuxt UI components; props + emit only.
 * Showcased in src/design-system/tabs/PatternsTab.vue.
 */
withDefaults(defineProps<{ placeholder?: string; disabled?: boolean }>(), {
  placeholder: 'Search…',
  disabled: false,
})

const query = defineModel<string>({ default: '' })
const emit = defineEmits<{ search: [query: string]; clear: [] }>()

function clear() {
  query.value = ''
  emit('clear')
}
</script>

<template>
  <form class="search-bar" role="search" @submit.prevent="emit('search', query.trim())">
    <UInput
      v-model="query"
      class="search-bar__input"
      type="search"
      :placeholder="placeholder"
      :disabled="disabled"
    />
    <UButton type="submit" :disabled="disabled">Search</UButton>
    <UButton v-if="query" color="neutral" variant="ghost" :disabled="disabled" @click="clear">
      Clear
    </UButton>
  </form>
</template>

<style scoped>
.search-bar {
  display: flex;
  gap: var(--space-2);
  align-items: center;
}
.search-bar__input {
  flex: 1;
}
</style>
