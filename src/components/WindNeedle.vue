<script setup lang="ts">
/**
 * COMPONENT (layer 2) — a compass dial whose needle points to where the wind comes from
 * (meteorological convention: 245° is a wind from the west-south-west). With no direction the
 * dial shows without a needle. Board: src/design-system/cases/components/WindNeedle.ts.
 */
import { computed } from 'vue'
import { compassPoint } from '@/domain/weather'

export type WindNeedleSize = 'sm' | 'md'

const props = withDefaults(defineProps<{ fromDeg: number | null; size?: WindNeedleSize }>(), {
  size: 'md',
})

const label = computed(() =>
  props.fromDeg === null
    ? 'Wind direction unknown'
    : `Wind from ${compassPoint(props.fromDeg)} (${Math.round(props.fromDeg)}°)`,
)
const ticks = Array.from({ length: 16 }, (_, i) => i * 22.5)
</script>

<template>
  <svg
    class="wind-needle"
    :class="`wind-needle--${size}`"
    viewBox="-50 -50 100 100"
    role="img"
    :aria-label="label"
  >
    <circle class="wind-needle__dial" r="46" />
    <line
      v-for="tick in ticks"
      :key="tick"
      class="wind-needle__tick"
      :class="{ 'is-cardinal': tick % 90 === 0 }"
      x1="0"
      :y1="tick % 90 === 0 ? -46 : -44"
      x2="0"
      y2="-39"
      :transform="`rotate(${tick})`"
    />
    <template v-if="size === 'md'">
      <text class="wind-needle__point" x="0" y="-27">N</text>
      <text class="wind-needle__point" x="29" y="4">E</text>
      <text class="wind-needle__point" x="0" y="34">S</text>
      <text class="wind-needle__point" x="-29" y="4">W</text>
    </template>
    <g v-if="fromDeg !== null" :transform="`rotate(${fromDeg})`">
      <!-- The head sits on the side the wind comes from; the tail trails downwind. -->
      <path class="wind-needle__head" d="M 0 -40 L 7 -14 L 0 -18 L -7 -14 Z" />
      <line class="wind-needle__tail" x1="0" y1="-16" x2="0" y2="36" />
    </g>
    <circle class="wind-needle__hub" r="3.5" />
  </svg>
</template>

<style scoped>
.wind-needle {
  display: block;
  flex: none;
}
.wind-needle--md {
  width: calc(var(--space-12) * 2);
  height: calc(var(--space-12) * 2);
}
.wind-needle--sm {
  width: var(--space-6);
  height: var(--space-6);
}
.wind-needle__dial {
  fill: var(--color-bg);
  stroke: var(--color-border);
  stroke-width: 2;
}
.wind-needle__tick {
  stroke: var(--color-text-muted);
  stroke-width: 1.5;
}
.wind-needle__tick.is-cardinal {
  stroke: var(--color-text);
  stroke-width: 3;
}
.wind-needle__point {
  fill: var(--color-text-muted);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  text-anchor: middle;
  dominant-baseline: middle;
}
.wind-needle__head {
  fill: var(--color-noise-mid);
}
.wind-needle__tail {
  stroke: var(--color-noise-mid);
  stroke-width: 3;
  stroke-linecap: round;
}
.wind-needle--sm .wind-needle__tail {
  stroke-width: 6;
}
.wind-needle__hub {
  fill: var(--color-text);
}
</style>
