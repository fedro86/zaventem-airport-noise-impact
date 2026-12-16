<script setup lang="ts">
/**
 * COMPONENT (layer 2) — a runway designator drawn the way it is painted on the asphalt: a
 * strip of threshold bars above the number, light on dark in both themes. Used as the runway
 * tag of the wind hint and of each forecast day.
 * Board: src/design-system/cases/components/RunwayMark.ts.
 */
import type { Runway } from '@/domain/airport'

export type RunwayMarkSize = 'sm' | 'md'

withDefaults(defineProps<{ runway: Runway; size?: RunwayMarkSize }>(), { size: 'md' })
</script>

<template>
  <span
    class="runway-mark"
    :class="`runway-mark--${size}`"
    role="img"
    :aria-label="`Runway ${runway}`"
  >
    <span class="runway-mark__bars" aria-hidden="true" />
    <span class="runway-mark__number" aria-hidden="true">{{ runway }}</span>
  </span>
</template>

<style scoped>
.runway-mark {
  display: inline-flex;
  flex: none;
  flex-direction: column;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-1) var(--space-2) var(--space-1);
  border-radius: var(--radius-sm);
  background: var(--color-shade);
  color: var(--color-map-aircraft);
  line-height: 1;
}
/* Threshold "piano keys": thin painted bars across the runway end. */
.runway-mark__bars {
  width: 100%;
  height: var(--space-1);
  background: repeating-linear-gradient(
    90deg,
    var(--color-map-aircraft) 0 2px,
    transparent 2px 4px
  );
  opacity: 0.85;
}
.runway-mark__number {
  font-family: var(--font-mono);
  font-weight: var(--weight-heading);
  letter-spacing: 0.06em;
}
.runway-mark--sm .runway-mark__number {
  font-size: var(--text-xs);
}
.runway-mark--md {
  padding: var(--space-2) var(--space-3);
}
.runway-mark--md .runway-mark__number {
  font-size: var(--text-xl);
}
</style>
