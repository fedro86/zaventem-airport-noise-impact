<script setup lang="ts">
/**
 * COMPONENT (layer 2) — a schematic of Brussels Airport's three runways (25R/07L, 25L/07R and
 * the cross runway 01/19), true to their directions, not to scale. The hinted runway is drawn
 * in the accent colour with an arrow in its departure direction; Brussels sits to the
 * south-west. Pure: props only.
 * Showcased in src/design-system/tabs/ComponentsTab.vue.
 */
import { computed } from 'vue'
import type { RunwayId } from '@/domain/windRunway'

const props = defineProps<{
  /** The runway in use for departures; null draws them all alike. */
  active: RunwayId | null
  /** Accessible description, e.g. "Runway 25 hinted: departures toward Brussels". */
  label: string
}>()

/** End points in the 200 × 130 drawing (x east, y south), per runway. */
const STRIPS = [
  { id: 'north', runways: ['25', '07'], from: [36, 66], to: [176, 10] },
  { id: 'south', runways: ['25', '07'], from: [70, 84], to: [184, 32] },
  { id: 'cross', runways: ['01', '19'], from: [40, 112], to: [62, 30] },
] as const

/** Departure arrow per runway: along its heading, past the end the aircraft leave from. */
const ARROWS: Record<RunwayId, { x1: number; y1: number; x2: number; y2: number }> = {
  '25': { x1: 30, y1: 69, x2: 4, y2: 79 },
  '07': { x1: 180, y1: 8, x2: 196, y2: 2 },
  '01': { x1: 63, y1: 25, x2: 68, y2: 6 },
  '19': { x1: 39, y1: 116, x2: 36, y2: 128 },
}

const isActive = (runways: readonly string[]) =>
  props.active !== null && runways.includes(props.active)
const arrow = computed(() => (props.active ? ARROWS[props.active] : null))
</script>

<template>
  <svg class="runway-diagram" viewBox="-30 0 230 130" role="img" :aria-label="label">
    <defs>
      <marker
        id="runway-diagram-head"
        viewBox="0 0 10 10"
        refX="5"
        refY="5"
        markerWidth="5"
        markerHeight="5"
        orient="auto-start-reverse"
      >
        <path class="runway-diagram__head" d="M0,0 L10,5 L0,10 z" />
      </marker>
    </defs>
    <text class="runway-diagram__place" x="-28" y="100">Brussels</text>
    <line
      v-for="strip in STRIPS"
      :key="strip.id"
      class="runway-diagram__strip"
      :class="{ 'runway-diagram__strip--active': isActive(strip.runways) }"
      :x1="strip.from[0]"
      :y1="strip.from[1]"
      :x2="strip.to[0]"
      :y2="strip.to[1]"
    />
    <!-- Runway numbers sit at the end aircraft start their roll from. -->
    <text class="runway-diagram__number" x="184" y="24">25</text>
    <text class="runway-diagram__number" x="24" y="76">07</text>
    <text class="runway-diagram__number" x="46" y="124">01</text>
    <text class="runway-diagram__number" x="70" y="34">19</text>
    <line
      v-if="arrow"
      class="runway-diagram__arrow"
      :x1="arrow.x1"
      :y1="arrow.y1"
      :x2="arrow.x2"
      :y2="arrow.y2"
      marker-end="url(#runway-diagram-head)"
    />
  </svg>
</template>

<style scoped>
.runway-diagram {
  display: block;
  width: 100%;
  max-width: 18rem;
  height: auto;
}
.runway-diagram__strip {
  stroke: var(--color-text-muted);
  stroke-opacity: 0.45;
  stroke-width: 7;
  stroke-linecap: butt;
}
.runway-diagram__strip--active {
  stroke: var(--color-accent);
  stroke-opacity: 1;
}
.runway-diagram__number,
.runway-diagram__place {
  fill: var(--color-text-muted);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
}
.runway-diagram__place {
  font-family: var(--font-sans);
  font-style: italic;
}
.runway-diagram__arrow {
  stroke: var(--color-accent);
  stroke-width: 2;
}
.runway-diagram__head {
  fill: var(--color-accent);
}
</style>
