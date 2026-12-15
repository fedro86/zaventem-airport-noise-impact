<script setup lang="ts">
/**
 * COMPONENT (layer 2) — a compass rose whose needle points to where the wind comes FROM
 * (meteorological convention). Without a direction the needle is hidden.
 * Showcased in src/design-system/tabs/ComponentsTab.vue.
 */
import { computed } from 'vue'

export type WindCompassSize = 'sm' | 'lg'

const props = withDefaults(
  defineProps<{
    /** Degrees the wind comes from (0 = north); null when unknown. */
    directionDeg: number | null
    size?: WindCompassSize
    /** Accessible description; defaults to the direction. */
    label?: string
  }>(),
  { size: 'lg', label: undefined },
)

const hasDirection = computed(
  () => props.directionDeg !== null && Number.isFinite(props.directionDeg),
)
const ariaLabel = computed(
  () =>
    props.label ??
    (hasDirection.value
      ? `Wind from ${Math.round(props.directionDeg!)} degrees`
      : 'Wind direction unknown'),
)
const ticks = Array.from({ length: 12 }, (_, i) => i * 30)
</script>

<template>
  <svg
    class="compass"
    :class="`compass--${size}`"
    viewBox="-50 -50 100 100"
    role="img"
    :aria-label="ariaLabel"
  >
    <circle class="compass__ring" r="46" />
    <line
      v-for="deg in ticks"
      :key="deg"
      class="compass__tick"
      :class="{ 'compass__tick--major': deg % 90 === 0 }"
      x1="0"
      y1="-46"
      x2="0"
      :y2="deg % 90 === 0 ? -38 : -42"
      :transform="`rotate(${deg})`"
    />
    <template v-if="size === 'lg'">
      <text class="compass__cardinal" font-size="11" x="0" y="-26">N</text>
      <text class="compass__cardinal" font-size="11" x="27" y="1">E</text>
      <text class="compass__cardinal" font-size="11" x="0" y="28">S</text>
      <text class="compass__cardinal" font-size="11" x="-27" y="1">W</text>
    </template>
    <!-- Needle: the arrowhead sits at the side the wind comes from; the tail shows where it blows. -->
    <g v-if="hasDirection" class="compass__needle" :transform="`rotate(${directionDeg})`">
      <polygon class="compass__head" points="0,-40 7,-18 -7,-18" />
      <line class="compass__shaft" x1="0" y1="-18" x2="0" y2="34" />
    </g>
    <circle class="compass__hub" r="3" />
  </svg>
</template>

<style scoped>
.compass {
  display: block;
  flex: none;
}
.compass--lg {
  width: 112px;
  height: 112px;
}
.compass--sm {
  width: 32px;
  height: 32px;
}
.compass__ring {
  fill: var(--color-bg);
  stroke: var(--color-border);
  stroke-width: 2;
}
.compass__tick {
  stroke: var(--color-text-muted);
  stroke-width: 1.5;
}
.compass__tick--major {
  stroke: var(--color-text);
  stroke-width: 2.5;
}
.compass__cardinal {
  fill: var(--color-text-muted);
  font-family: var(--font-sans);
  text-anchor: middle;
  dominant-baseline: middle;
}
.compass__head {
  fill: var(--color-noise-mid);
}
.compass__shaft {
  stroke: var(--color-noise-mid);
  stroke-width: 3;
  stroke-linecap: round;
}
.compass--sm .compass__shaft {
  stroke-width: 6;
}
.compass__hub {
  fill: var(--color-text);
}
</style>
