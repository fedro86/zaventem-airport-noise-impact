<script setup lang="ts">
import { computed } from 'vue'
import { degreesToCardinal, normalizeDegrees, type RunwayGroup } from '../domain/weather'

const props = withDefaults(
  defineProps<{
    directionDeg: number | null
    speedKt: number | null
    activeRunwayGroup?: RunwayGroup | null
  }>(),
  {
    activeRunwayGroup: null
  }
)

const hasDirection = computed(
  () => props.directionDeg != null && Number.isFinite(props.directionDeg)
)

const normalizedDeg = computed(() =>
  hasDirection.value ? Math.round(normalizeDegrees(props.directionDeg!)) : null
)

const cardinal = computed(() => degreesToCardinal(props.directionDeg))

const needleTransform = computed(() =>
  hasDirection.value ? `rotate(${normalizedDeg.value} 50 50)` : 'rotate(0 50 50)'
)

const ariaLabel = computed(() => {
  if (!hasDirection.value) return 'Wind compass: direction unavailable'
  const speedPart =
    props.speedKt != null && Number.isFinite(props.speedKt)
      ? ` at ${Math.round(props.speedKt)} knots`
      : ''
  return `Wind coming from ${normalizedDeg.value} degrees (${cardinal.value})${speedPart}`
})
</script>

<template>
  <div
    class="relative flex items-center justify-center shrink-0 w-24 h-24"
    :aria-label="ariaLabel"
    role="img"
    data-testid="wind-compass"
  >
    <svg
      viewBox="0 0 100 100"
      class="w-full h-full overflow-visible"
    >
      <!-- Outer compass ring -->
      <circle
        cx="50"
        cy="50"
        r="44"
        fill="rgba(22, 22, 27, 0.9)"
        stroke="rgba(255, 255, 255, 0.14)"
        stroke-width="1.2"
      />
      <circle
        cx="50"
        cy="50"
        r="34"
        fill="none"
        stroke="rgba(255, 255, 255, 0.06)"
        stroke-width="1"
        stroke-dasharray="2 3"
      />

      <!-- Subtle EBBR runway axes: 07/25 (68°/248°) and 01/19 (15°/195°) -->
      <line
        x1="21"
        y1="62"
        x2="79"
        y2="38"
        :stroke="activeRunwayGroup === '25' || activeRunwayGroup === '07' ? 'rgba(251, 191, 36, 0.48)' : 'rgba(148, 163, 184, 0.25)'"
        stroke-width="2.4"
        stroke-linecap="round"
      />
      <line
        x1="42"
        y1="79"
        x2="58"
        y2="21"
        :stroke="activeRunwayGroup === '01/19' ? 'rgba(251, 191, 36, 0.48)' : 'rgba(148, 163, 184, 0.22)'"
        stroke-width="1.8"
        stroke-linecap="round"
      />

      <!-- Cardinal labels -->
      <text
        x="50"
        y="14"
        text-anchor="middle"
        fill="#a1a1aa"
        font-size="8"
        font-weight="600"
        font-family="var(--font-mono)"
      >
        N
      </text>
      <text
        x="88"
        y="53"
        text-anchor="middle"
        fill="#71717a"
        font-size="7.5"
        font-family="var(--font-mono)"
      >
        E
      </text>
      <text
        x="50"
        y="92"
        text-anchor="middle"
        fill="#71717a"
        font-size="7.5"
        font-family="var(--font-mono)"
      >
        S
      </text>
      <text
        x="12"
        y="53"
        text-anchor="middle"
        fill="#71717a"
        font-size="7.5"
        font-family="var(--font-mono)"
      >
        W
      </text>

      <!-- Compass needle pointing TO where the wind is coming FROM -->
      <g
        v-if="hasDirection"
        :transform="needleTransform"
        data-testid="wind-compass-needle"
      >
        <!-- Tail opposite wind source -->
        <line
          x1="50"
          y1="50"
          x2="50"
          y2="76"
          stroke="rgba(161, 161, 170, 0.45)"
          stroke-width="1.6"
          stroke-linecap="round"
        />
        <!-- Shaft toward wind source -->
        <line
          x1="50"
          y1="50"
          x2="50"
          y2="20"
          stroke="#f59e0b"
          stroke-width="2.4"
          stroke-linecap="round"
        />
        <!-- Arrowhead pointing toward wind origin bearing -->
        <polygon
          points="50,12 44.5,24 50,21.5 55.5,24"
          fill="#fbbf24"
        />
      </g>

      <!-- Center hub -->
      <circle
        cx="50"
        cy="50"
        r="3.2"
        fill="#09090b"
        stroke="#fbbf24"
        stroke-width="1.5"
      />
    </svg>
  </div>
</template>
