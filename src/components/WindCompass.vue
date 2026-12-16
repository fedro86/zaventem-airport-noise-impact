<script setup lang="ts">
/**
 * COMPONENT (layer 2) — a wind compass drawn over the airport's runway layout: the runway strips
 * at their true headings with their numbers at the end you take off from, the hinted runway
 * picked out, and a needle pointing to where the wind comes FROM. No direction: no needle.
 * Pure SVG coloured with tokens, so it follows both themes.
 * Board: src/design-system/cases/components/WindCompass.ts.
 */
import { computed } from 'vue'

export interface CompassRunway {
  id: string
  headingDeg: number
}

const props = withDefaults(
  defineProps<{
    directionDeg: number | null
    runways: readonly CompassRunway[]
    /** The runway to pick out (the hint), if any. */
    activeRunway?: string | null
  }>(),
  { activeRunway: null },
)

const R = 52
const polar = (deg: number, r: number) => {
  const rad = (deg * Math.PI) / 180
  return { x: r * Math.sin(rad), y: -r * Math.cos(rad) }
}

/** One strip per physical runway (07/25 and 25/07 are the same strip). */
const strips = computed(() => {
  const seen = new Map<number, { headingDeg: number; ends: CompassRunway[] }>()
  for (const runway of props.runways) {
    const axis = Math.round(runway.headingDeg % 180)
    const strip = seen.get(axis) ?? { headingDeg: runway.headingDeg, ends: [] }
    strip.ends.push(runway)
    seen.set(axis, strip)
  }
  return [...seen.values()]
})

/** A runway's number sits at the threshold you take off from: opposite its heading. */
const numbers = computed(() =>
  props.runways.map((runway) => ({
    ...runway,
    ...polar(runway.headingDeg + 180, 38),
    active: runway.id === props.activeRunway,
  })),
)

const ticks = Array.from({ length: 36 }, (_, i) => i * 10)
const cardinals = [
  { label: 'N', ...polar(0, 44) },
  { label: 'E', ...polar(90, 44) },
  { label: 'S', ...polar(180, 44) },
  { label: 'W', ...polar(270, 44) },
]

const label = computed(() =>
  props.directionDeg === null
    ? 'Wind direction unknown'
    : `Wind from ${Math.round(props.directionDeg)} degrees` +
      (props.activeRunway ? `, runway ${props.activeRunway} hinted` : ''),
)
</script>

<template>
  <svg class="wind-compass" viewBox="-60 -60 120 120" role="img" :aria-label="label">
    <circle class="wind-compass__ring" :r="R" />
    <line
      v-for="tick in ticks"
      :key="tick"
      class="wind-compass__tick"
      :class="{ 'wind-compass__tick--major': tick % 90 === 0 }"
      :x1="polar(tick, R).x"
      :y1="polar(tick, R).y"
      :x2="polar(tick, tick % 90 === 0 ? R - 6 : R - 3).x"
      :y2="polar(tick, tick % 90 === 0 ? R - 6 : R - 3).y"
    />
    <text
      v-for="c in cardinals"
      :key="c.label"
      class="wind-compass__cardinal"
      font-size="7"
      :x="c.x"
      :y="c.y"
      text-anchor="middle"
      dominant-baseline="central"
    >
      {{ c.label }}
    </text>
    <g
      v-for="strip in strips"
      :key="strip.headingDeg"
      :transform="`rotate(${strip.headingDeg})`"
      class="wind-compass__strip"
      :class="{
        'wind-compass__strip--active': strip.ends.some((end) => end.id === activeRunway),
      }"
    >
      <rect x="-3" y="-30" width="6" height="60" rx="1" />
      <line class="wind-compass__centreline" x1="0" y1="-26" x2="0" y2="26" />
    </g>
    <text
      v-for="n in numbers"
      :key="n.id"
      class="wind-compass__number"
      :class="{ 'wind-compass__number--active': n.active }"
      font-size="6"
      :x="n.x"
      :y="n.y"
      text-anchor="middle"
      dominant-baseline="central"
    >
      {{ n.id }}
    </text>
    <g
      v-if="directionDeg !== null"
      :transform="`rotate(${directionDeg})`"
      class="wind-compass__needle"
    >
      <path d="M 0 -50 L 6 -34 L 1.5 -36 L 1.5 10 L -1.5 10 L -1.5 -36 L -6 -34 Z" />
      <circle r="3" />
    </g>
  </svg>
</template>

<style scoped>
.wind-compass {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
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
  stroke-width: 1.2;
}
.wind-compass__cardinal {
  fill: var(--color-text-muted);
  font-family: var(--font-mono);
}
.wind-compass__strip rect {
  fill: var(--color-surface);
  stroke: var(--color-text-muted);
  stroke-width: 0.6;
}
.wind-compass__centreline {
  stroke: var(--color-text-muted);
  stroke-width: 0.5;
  stroke-dasharray: 2 2;
}
.wind-compass__strip--active rect {
  stroke: var(--color-primary);
  stroke-width: 1.2;
}
.wind-compass__number {
  fill: var(--color-text-muted);
  font-family: var(--font-mono);
}
.wind-compass__number--active {
  fill: var(--color-primary-text);
  font-weight: var(--weight-bold);
}
.wind-compass__needle path,
.wind-compass__needle circle {
  fill: var(--color-noise-mid);
  stroke: var(--color-bg);
  stroke-width: 0.8;
}
</style>
