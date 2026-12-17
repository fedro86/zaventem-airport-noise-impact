<script setup lang="ts">
/**
 * LAYOUT (layer 4) — centered card skeleton for auth-like screens. Slots only.
 * Slots: brand, default (card body), footer.
 * Showcased in src/design-system/tabs/LayoutsTab.vue.
 */
defineSlots<{
  brand?: () => unknown
  default?: () => unknown
  footer?: () => unknown
}>()
</script>

<template>
  <div class="auth-layout">
    <div class="auth-layout__card">
      <div v-if="$slots.brand" class="auth-layout__brand"><slot name="brand" /></div>
      <div class="auth-layout__body"><slot /></div>
      <div v-if="$slots.footer" class="auth-layout__footer"><slot name="footer" /></div>
    </div>
  </div>
</template>

<style scoped>
.auth-layout {
  display: grid;
  place-items: center;
  min-height: 100%;
  padding: var(--space-6) var(--space-4);
  background: var(--color-surface);
}
.auth-layout__card {
  width: 100%;
  max-width: var(--size-content-narrow);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  padding: var(--space-8) var(--space-6);
  background: var(--color-bg);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
}
.auth-layout__brand {
  text-align: center;
}
.auth-layout__footer {
  text-align: center;
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}
</style>
