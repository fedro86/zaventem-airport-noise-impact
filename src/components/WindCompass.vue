<script setup lang="ts">
/**
 * COMPONENT (layer 2) — a compass rose with Brussels Airport's runways drawn through its centre
 * and a needle pointing to where the wind comes from. Without a direction (calm or unknown)
 * the needle is hidden and the centre says so.
 * Board: src/design-system/cases/components/WindCompass.ts.
 */
import { computed } from 'vue'
import { RUNWAY_HEADING } from '@/domain/airport'

const props = withDefaults(
  defineProps<{
    /** Where the wind comes from, degrees true; null when unknown. */
    directionDeg: number | null
    speedKt?: number | null
    /** Highlights the runway pair of the hint. */
    activeRunway?: '25' | '07' | '01' | '19' | null
  }>(),
  { speedKt: null, activeRunway: null },
)

const TICKS = Array.from({ length: 36 }, (_, i) => i * 10)
const CARDINALS = [
  { label: 'N', deg: 0 },
  { label: 'E', deg: 90 },
  { label: 'S', deg: 180 },
  { label: 'W', deg: 270 },
]

/** A point at `r` from the centre (50, 50) in the direction `deg` (clockwise from north). */
const at = (deg: number, r: number) => {
  const rad = (deg * Math.PI) / 180
  return { x: 50 + r * Math.sin(rad), y: 50 - r * Math.cos(rad) }
}

const runways = [
  { id: '25/07', heading: RUNWAY_HEADING['25'], ends: ['25', '07'] },
  { id: '01/19', heading: RUNWAY_HEADING['01'], ends: ['01', '19'] },
].map((rw) => ({ ...rw, a: at(rw.heading, 24), b: at(rw.heading + 180, 24) }))

const label = computed(() =>
  props.directionDeg === null
    ? 'Wind direction unknown'
    : `Wind from ${Math.round(props.directionDeg)} degrees${
        props.speedKt === null ? '' : `, ${Math.round(props.speedKt)} knots`
      }`,
)
</script>

<template>
  <svg class="wind-compass" viewBox="0 0 100 100" role="img" :aria-label="label">
    <circle class="wind-compass__rim" cx="50" cy="50" r="46" />
    <line
      v-for="deg in TICKS"
      :key="deg"
      class="wind-compass__tick"
      :class="{ 'wind-compass__tick--major': deg % 90 === 0 }"
      :x1="at(deg, 46).x"
      :y1="at(deg, 46).y"
      :x2="at(deg, deg % 90 === 0 ? 40 : 43).x"
      :y2="at(deg, deg % 90 === 0 ? 40 : 43).y"
    />
    <text
      v-for="c in CARDINALS"
      :key="c.label"
      class="wind-compass__cardinal"
      :x="at(c.deg, 34).x"
      :y="at(c.deg, 34).y"
      text-anchor="middle"
      dominant-baseline="central"
      font-size="7"
    >
      {{ c.label }}
    </text>
    <line
      v-for="rw in runways"
      :key="rw.id"
      class="wind-compass__runway"
      :class="{
        'wind-compass__runway--active': activeRunway !== null && rw.ends.includes(activeRunway),
      }"
      :x1="rw.a.x"
      :y1="rw.a.y"
      :x2="rw.b.x"
      :y2="rw.b.y"
    />
    <g v-if="directionDeg !== null" :transform="`rotate(${directionDeg} 50 50)`">
      <line class="wind-compass__needle" x1="50" y1="62" x2="50" y2="12" />
      <path class="wind-compass__head" d="M50 7 L55 17 L45 17 Z" />
    </g>
    <circle class="wind-compass__hub" cx="50" cy="50" r="3" />
  </svg>
</template>

<style scoped>
.wind-compass {
  display: block;
  width: 100%;
  max-width: 9rem;
  aspect-ratio: 1;
}
.wind-compass__rim {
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
  stroke-width: 1.2;
}
.wind-compass__cardinal {
  fill: var(--color-text-muted);
  font-family: var(--font-mono);
}
.wind-compass__runway {
  stroke: var(--color-border);
  stroke-width: 3.5;
  stroke-linecap: butt;
}
.wind-compass__runway--active {
  stroke: var(--color-text-muted);
}
.wind-compass__needle {
  stroke: var(--color-warning);
  stroke-width: 2;
  stroke-linecap: round;
}
.wind-compass__head {
  fill: var(--color-warning);
}
.wind-compass__hub {
  fill: var(--color-text);
}
</style>
