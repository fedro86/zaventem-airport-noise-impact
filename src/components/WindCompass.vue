<script setup lang="ts">
/**
 * COMPONENT (layer 2) — a wind compass drawn over EBBR's runway layout: the 07/25 and 01/19
 * strips at their true headings, and a needle pointing to where the wind comes from.
 * No direction (calm, unknown): no needle. Board: src/design-system/cases/components/WindCompass.ts.
 */
import { computed } from 'vue'
import { RUNWAYS } from '@/domain/airport'

export type WindCompassSize = 'sm' | 'md'

const props = withDefaults(defineProps<{ directionDeg: number | null; size?: WindCompassSize }>(), {
  size: 'md',
})

/** One strip per runway pair: 25 and 07 share one, 01 and 19 the other. */
const strips = RUNWAYS.filter((runway) => runway.headingDeg < 180).map(
  (runway) => runway.headingDeg,
)

const label = computed(() =>
  props.directionDeg === null
    ? 'Wind direction unknown'
    : `Wind from ${Math.round(props.directionDeg)} degrees`,
)
</script>

<template>
  <svg
    class="wind-compass"
    :class="`wind-compass--${size}`"
    viewBox="-50 -50 100 100"
    role="img"
    :aria-label="label"
  >
    <circle class="wind-compass__ring" r="46" />
    <g v-for="deg in [0, 90, 180, 270]" :key="deg" :transform="`rotate(${deg})`">
      <line class="wind-compass__tick" y1="-46" y2="-40" />
    </g>
    <text class="wind-compass__north" y="-30" text-anchor="middle" dominant-baseline="middle">
      N
    </text>
    <rect
      v-for="heading in strips"
      :key="heading"
      class="wind-compass__strip"
      x="-2.5"
      y="-26"
      width="5"
      height="52"
      :transform="`rotate(${heading})`"
    />
    <g
      v-if="directionDeg !== null"
      class="wind-compass__needle"
      :transform="`rotate(${directionDeg})`"
    >
      <line y1="30" y2="-40" />
      <path d="M 0 -44 L -6 -32 L 6 -32 Z" />
    </g>
    <circle class="wind-compass__hub" r="3" />
  </svg>
</template>

<style scoped>
.wind-compass {
  flex: none;
  width: 96px;
  height: 96px;
}
.wind-compass--sm {
  width: 36px;
  height: 36px;
}
.wind-compass__ring {
  fill: var(--color-bg);
  stroke: var(--color-border);
  stroke-width: 1.5;
}
.wind-compass__tick {
  stroke: var(--color-text-muted);
  stroke-width: 1.5;
}
.wind-compass__north {
  fill: var(--color-text-muted);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
}
.wind-compass--sm .wind-compass__north {
  display: none;
}
.wind-compass__strip {
  fill: var(--color-border);
}
.wind-compass__needle line {
  stroke: var(--color-sign-text);
  stroke-width: 2.5;
  stroke-linecap: round;
}
.wind-compass__needle path,
.wind-compass__hub {
  fill: var(--color-sign-text);
}
.wind-compass--sm .wind-compass__needle line {
  stroke-width: 5;
}
</style>
