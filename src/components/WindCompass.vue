<script setup lang="ts">
/**
 * COMPONENT (layer 2) — a wind compass over the airport's runway layout: the two runway axes
 * (07/25 and 01/19) drawn through the centre, and a needle whose head points to where the wind
 * comes from, as a windsock's mast would. Calm or unknown wind: no needle. Pure: props only.
 * Board: src/design-system/cases/components/WindCompass.ts.
 */
import { computed } from 'vue'
import { RUNWAY_HEADINGS } from '@/domain/runway'
import { compassPoint } from '@/domain/weather'

const props = withDefaults(
  defineProps<{
    /** Where the wind comes from, degrees; null when unknown. */
    directionDeg: number | null
    /** Hides the needle under this speed (the wind has no direction worth drawing). */
    calm?: boolean
    size?: 'sm' | 'md'
  }>(),
  { calm: false, size: 'md' },
)

const label = computed(() =>
  props.directionDeg === null
    ? 'Wind direction unknown'
    : props.calm
      ? 'Calm wind'
      : `Wind from ${Math.round(props.directionDeg)}° (${compassPoint(props.directionDeg)})`,
)
const showNeedle = computed(() => props.directionDeg !== null && !props.calm)
const ticks = Array.from({ length: 36 }, (_, i) => i * 10)
/** The two runway axes, by the heading of one end. */
const axes = [RUNWAY_HEADINGS['07'], RUNWAY_HEADINGS['01']]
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
    <line
      v-for="deg in ticks"
      :key="deg"
      class="wind-compass__tick"
      :class="{ 'wind-compass__tick--major': deg % 90 === 0 }"
      x1="0"
      y1="-46"
      x2="0"
      :y2="deg % 90 === 0 ? -39 : -43"
      :transform="`rotate(${deg})`"
    />
    <text class="wind-compass__cardinal" x="0" y="-30" font-size="9">N</text>
    <rect
      v-for="axis in axes"
      :key="axis"
      class="wind-compass__runway"
      x="-2.5"
      y="-27"
      width="5"
      height="54"
      rx="1"
      :transform="`rotate(${axis})`"
    />
    <g v-if="showNeedle" class="wind-compass__needle" :transform="`rotate(${directionDeg})`">
      <line x1="0" y1="30" x2="0" y2="-30" />
      <path d="M 0 -42 L 7 -28 L -7 -28 Z" />
    </g>
    <circle v-else class="wind-compass__calm" r="6" />
  </svg>
</template>

<style scoped>
.wind-compass {
  flex: none;
}
.wind-compass--md {
  width: 7.5rem;
  height: 7.5rem;
}
.wind-compass--sm {
  width: 2rem;
  height: 2rem;
}
.wind-compass__ring {
  fill: var(--color-bg);
  stroke: var(--color-border);
  stroke-width: 1;
}
.wind-compass__tick {
  stroke: var(--color-text-muted);
  stroke-width: 0.6;
}
.wind-compass__tick--major {
  stroke: var(--color-text);
  stroke-width: 1.4;
}
.wind-compass__cardinal {
  fill: var(--color-text-muted);
  font-family: var(--font-mono);
  text-anchor: middle;
}
.wind-compass__runway {
  fill: var(--color-surface);
  stroke: var(--color-border);
  stroke-width: 0.8;
}
.wind-compass__needle line {
  stroke: var(--color-text);
  stroke-width: 2;
}
.wind-compass__needle path {
  fill: var(--color-runway-sign);
  stroke: var(--color-text);
  stroke-width: 1;
}
.wind-compass__calm {
  fill: none;
  stroke: var(--color-text-muted);
  stroke-width: 1.5;
}
.wind-compass--sm .wind-compass__tick,
.wind-compass--sm .wind-compass__cardinal,
.wind-compass--sm .wind-compass__runway {
  display: none;
}
.wind-compass--sm .wind-compass__needle line {
  stroke-width: 6;
}
</style>
