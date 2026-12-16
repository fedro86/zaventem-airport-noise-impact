<script setup lang="ts">
/**
 * COMPONENT (layer 2) — a runway designator drawn as the airfield's own mandatory sign: white
 * numerals on red, in a dark frame. Pure: props only.
 * Board: src/design-system/cases/components/RunwayTag.ts.
 */
import type { RunwayId } from '@/domain/runway'

export type RunwayTagSize = 'sm' | 'md'

withDefaults(defineProps<{ runway: RunwayId | null; size?: RunwayTagSize }>(), { size: 'md' })
</script>

<template>
  <span
    v-if="runway"
    class="runway-tag"
    :class="`runway-tag--${size}`"
    role="img"
    :aria-label="`Runway ${runway}`"
    >{{ runway }}</span
  >
  <span v-else class="runway-tag runway-tag--none" :class="`runway-tag--${size}`">no hint</span>
</template>

<style scoped>
.runway-tag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 2px solid var(--color-shade);
  border-radius: var(--radius-sm);
  outline: 1px solid var(--color-runway-sign);
  background: var(--color-runway-sign);
  color: var(--color-on-runway-sign);
  font-family: var(--font-mono);
  font-weight: var(--weight-bold);
  line-height: 1;
  letter-spacing: 0.04em;
}
.runway-tag--md {
  min-width: 3.25rem;
  padding: var(--space-2) var(--space-2);
  font-size: var(--text-xl);
}
.runway-tag--sm {
  min-width: 2.25rem;
  padding: var(--space-1) var(--space-1);
  font-size: var(--text-sm);
}
.runway-tag--none {
  outline-color: var(--color-border);
  background: transparent;
  color: var(--color-text-muted);
  font-family: var(--font-sans);
  font-size: var(--text-xs);
  font-weight: var(--weight-regular);
}
</style>
