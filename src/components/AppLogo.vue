<script setup lang="ts">
/**
 * COMPONENT (layer 2) — the almost-a-cms logo: four tiles, three in the brand colors and the
 * fourth only outlined, still to be placed (the "almost"). Colors come from the semantic tokens,
 * so the mark follows the theme and the Setup tab. Pure: props only.
 * Showcased in src/design-system/tabs/ComponentsTab.vue.
 */
export type AppLogoSize = 'sm' | 'md' | 'lg'

withDefaults(
  defineProps<{
    size?: AppLogoSize
    /** Show "almost a cms" next to the mark. */
    wordmark?: boolean
  }>(),
  { size: 'md', wordmark: true },
)
</script>

<template>
  <span class="app-logo" :class="`app-logo--${size}`">
    <svg
      class="app-logo__mark"
      viewBox="0 0 32 32"
      :aria-hidden="wordmark ? 'true' : undefined"
      :role="wordmark ? undefined : 'img'"
      :aria-label="wordmark ? undefined : 'almost a cms'"
    >
      <rect
        class="app-logo__tile app-logo__tile--primary"
        x="2"
        y="2"
        width="13"
        height="13"
        rx="3"
      />
      <rect
        class="app-logo__tile app-logo__tile--secondary"
        x="17"
        y="2"
        width="13"
        height="13"
        rx="3"
      />
      <rect
        class="app-logo__tile app-logo__tile--accent"
        x="2"
        y="17"
        width="13"
        height="13"
        rx="3"
      />
      <rect class="app-logo__slot" x="18" y="18" width="11" height="11" rx="2.5" />
    </svg>
    <span v-if="wordmark" class="app-logo__word">almost a cms</span>
  </span>
</template>

<style scoped>
.app-logo {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--color-text);
  font-family: var(--font-heading);
  font-weight: var(--weight-heading);
  letter-spacing: var(--tracking-heading);
  white-space: nowrap;
}
.app-logo__mark {
  flex: none;
  width: 1.75em;
  height: 1.75em;
}
.app-logo--sm {
  font-size: var(--text-sm);
}
.app-logo--md {
  font-size: var(--text-md);
}
.app-logo--lg {
  font-size: var(--text-xl);
}
.app-logo__tile--primary {
  fill: var(--color-primary);
}
.app-logo__tile--secondary {
  fill: var(--color-secondary);
}
.app-logo__tile--accent {
  fill: var(--color-accent);
}
.app-logo__slot {
  fill: none;
  stroke: var(--color-text-muted);
  stroke-width: 1.5;
  stroke-dasharray: 3 2.5;
}
</style>
