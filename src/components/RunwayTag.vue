<script setup lang="ts">
/**
 * COMPONENT (layer 2) — a runway as an airfield location sign: the runway number, amber on
 * black, with the area its departures fly over beside it when `withArea` is set.
 * Board: src/design-system/cases/components/RunwayTag.ts.
 */
import { computed } from 'vue'
import { RUNWAYS, type RunwayId } from '@/domain/airport'

export type RunwayTagSize = 'sm' | 'md'

const props = withDefaults(
  defineProps<{ runway: RunwayId; withArea?: boolean; size?: RunwayTagSize }>(),
  {
    withArea: false,
    size: 'md',
  },
)

const area = computed(() => RUNWAYS.find((runway) => runway.id === props.runway)?.area ?? '')
</script>

<template>
  <span class="runway-tag" :class="`runway-tag--${size}`" :aria-label="`Runway ${runway}, ${area}`">
    <span class="runway-tag__sign" aria-hidden="true">{{ runway }}</span>
    <span v-if="withArea" class="runway-tag__area" aria-hidden="true">{{ area }}</span>
  </span>
</template>

<style scoped>
.runway-tag {
  display: inline-flex;
  gap: var(--space-2);
  align-items: center;
  white-space: nowrap;
}
.runway-tag__sign {
  display: inline-block;
  min-width: 2.6em;
  padding: var(--space-1) var(--space-2);
  border: 2px solid var(--color-sign-text);
  border-radius: var(--radius-sm);
  background: var(--color-sign-bg);
  color: var(--color-sign-text);
  font-family: var(--font-mono);
  font-weight: var(--weight-heading);
  line-height: 1;
  text-align: center;
}
.runway-tag--sm .runway-tag__sign {
  padding: 0 var(--space-1);
  border-width: 1px;
  font-size: var(--text-xs);
}
.runway-tag__area {
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}
</style>
