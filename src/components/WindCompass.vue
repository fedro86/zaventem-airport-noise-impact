<script setup lang="ts">
import { computed } from 'vue'
import { compassPoint } from '../lib/weather'
import { RUNWAY_HEADINGS } from '../lib/runway'

const props = withDefaults(defineProps<{
  /** Direction the wind is coming FROM, degrees true. */
  directionDeg: number | null
  size?: number
}>(), { size: 96 })

const rotation = computed(() => (props.directionDeg ?? 0) % 360)
const label = computed(() =>
  props.directionDeg === null
    ? 'Wind direction unknown'
    : `Wind from ${compassPoint(props.directionDeg)} (${Math.round(props.directionDeg)}°)`
)
// Runway centrelines drawn faintly behind the needle, for orientation.
const runways = [RUNWAY_HEADINGS['07'], RUNWAY_HEADINGS['01']]
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="-50 -50 100 100"
    role="img"
    :aria-label="label"
    class="shrink-0"
    data-testid="wind-compass"
  >
    <circle
      r="46"
      class="fill-none stroke-(--ui-border-accented)"
      stroke-width="1.5"
    />
    <g
      v-for="deg in [0, 90, 180, 270]"
      :key="deg"
      :transform="`rotate(${deg})`"
    >
      <line
        y1="-46"
        y2="-40"
        class="stroke-(--ui-text-dimmed)"
        stroke-width="1.5"
      />
    </g>
    <text
      y="-30"
      text-anchor="middle"
      dominant-baseline="middle"
      class="fill-(--ui-text-muted) text-[10px] font-semibold"
    >N</text>
    <line
      v-for="heading in runways"
      :key="heading"
      y1="-22"
      y2="22"
      :transform="`rotate(${heading})`"
      class="stroke-(--ui-border-accented)"
      stroke-width="4"
      stroke-linecap="round"
    />
    <g
      v-if="directionDeg !== null"
      :transform="`rotate(${rotation})`"
      data-testid="wind-needle"
    >
      <!-- Tip points to where the wind comes from; the tail shows where it blows to. -->
      <polygon
        points="0,-40 6,-8 0,-12 -6,-8"
        class="fill-wind"
      />
      <line
        y1="-10"
        y2="34"
        class="stroke-wind/70"
        stroke-width="2"
      />
    </g>
    <circle
      r="3"
      class="fill-(--ui-text-highlighted)"
    />
  </svg>
</template>
