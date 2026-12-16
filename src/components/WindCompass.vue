<script setup lang="ts">
/**
 * COMPONENT (layer 2) — a wind compass: a ring with the cardinal points and a needle that
 * points to where the wind is coming from (meteorological convention). No direction (calm or
 * not reported): the ring alone, with a dot. Pure: props only.
 * Showcased in src/design-system/tabs/ComponentsTab.vue.
 */
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    /** Where the wind comes from, degrees clockwise from north; null when unknown or calm. */
    directionDeg: number | null
    /** Accessible description, e.g. "Wind from 240°, 12 knots". */
    label: string
    size?: 'sm' | 'md'
  }>(),
  { size: 'md' },
)

const ticks = Array.from({ length: 36 }, (_, i) => i * 10)
const needle = computed(() =>
  props.directionDeg === null ? null : `rotate(${props.directionDeg} 50 50)`,
)
</script>

<template>
  <svg
    class="wind-compass"
    :class="`wind-compass--${size}`"
    viewBox="0 0 100 100"
    role="img"
    :aria-label="label"
  >
    <circle class="wind-compass__ring" cx="50" cy="50" r="44" />
    <line
      v-for="tick in ticks"
      :key="tick"
      class="wind-compass__tick"
      :class="{ 'wind-compass__tick--major': tick % 90 === 0 }"
      x1="50"
      :y1="tick % 90 === 0 ? 6 : 7.5"
      x2="50"
      y2="11"
      :transform="`rotate(${tick} 50 50)`"
    />
    <text class="wind-compass__point" x="50" y="22">N</text>
    <text class="wind-compass__point" x="80" y="53">E</text>
    <text class="wind-compass__point" x="50" y="84">S</text>
    <text class="wind-compass__point" x="20" y="53">W</text>
    <g v-if="needle" :transform="needle">
      <!-- The head sits on the side the wind comes from; the tail trails downwind. -->
      <line class="wind-compass__shaft" x1="50" y1="16" x2="50" y2="78" />
      <polygon class="wind-compass__head" points="50,10 57,26 50,22 43,26" />
    </g>
    <circle v-else class="wind-compass__calm" cx="50" cy="50" r="4" />
  </svg>
</template>

<style scoped>
.wind-compass {
  display: block;
  width: 7.5rem;
  height: 7.5rem;
  flex: none;
}
.wind-compass--sm {
  width: 2rem;
  height: 2rem;
}
.wind-compass__ring {
  fill: none;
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
.wind-compass__point {
  fill: var(--color-text-muted);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  text-anchor: middle;
  dominant-baseline: middle;
}
.wind-compass--sm .wind-compass__point,
.wind-compass--sm .wind-compass__tick {
  display: none;
}
.wind-compass__shaft {
  stroke: var(--color-accent);
  stroke-width: 2.5;
  stroke-linecap: round;
}
.wind-compass__head,
.wind-compass__calm {
  fill: var(--color-accent);
}
.wind-compass--sm .wind-compass__ring {
  stroke-width: 5;
}
.wind-compass--sm .wind-compass__shaft {
  stroke-width: 7;
}
</style>
