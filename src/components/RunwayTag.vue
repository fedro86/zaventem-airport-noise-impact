<script setup lang="ts">
/**
 * COMPONENT (layer 2) — a runway end as it is painted on the threshold: the designator in white
 * on asphalt, with the piano-key stripes in front of it. Board:
 * src/design-system/cases/components/RunwayTag.ts.
 */
import type { RunwayId } from '@/domain/airport'

export type RunwayTagSize = 'sm' | 'md'

withDefaults(defineProps<{ runway: RunwayId; size?: RunwayTagSize }>(), { size: 'md' })
</script>

<template>
  <span class="runway-tag" :class="`runway-tag--${size}`" :aria-label="`Runway ${runway}`">
    <span class="runway-tag__keys" aria-hidden="true" />
    <span class="runway-tag__number" aria-hidden="true">{{ runway }}</span>
  </span>
</template>

<style scoped>
.runway-tag {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-1) var(--space-2);
  border-radius: var(--radius-sm);
  background: var(--color-runway-asphalt);
  color: var(--color-runway-paint);
  line-height: 1;
}
.runway-tag__keys {
  display: block;
  width: 100%;
  height: var(--space-1);
  background: repeating-linear-gradient(
    90deg,
    var(--color-runway-paint) 0 2px,
    transparent 2px 4px
  );
}
.runway-tag__number {
  font-family: var(--font-mono);
  font-weight: var(--weight-heading);
  letter-spacing: 0.08em;
}
.runway-tag--md .runway-tag__number {
  font-size: var(--text-xl);
}
.runway-tag--sm {
  flex-direction: row;
  padding: var(--space-1);
}
.runway-tag--sm .runway-tag__keys {
  width: var(--space-2);
  height: 0.75em;
  background: repeating-linear-gradient(0deg, var(--color-runway-paint) 0 1px, transparent 1px 3px);
}
.runway-tag--sm .runway-tag__number {
  font-size: var(--text-sm);
}
</style>
