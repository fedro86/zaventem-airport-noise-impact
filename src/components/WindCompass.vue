<script setup lang="ts">
/**
 * COMPONENT (layer 2) — pure: props only.
 * Aviation wind compass rose for Brussels Airport (EBBR).
 * The needle points TO where the wind is coming FROM, overlaid on subtle EBBR runway axes
 * (25/07 at 250°/070° and 01/19 at 010°/190°).
 * Showcased in src/design-system/tabs/ComponentsTab.vue.
 */
import { computed } from 'vue'
import { degreesToCardinal, normalizeDegrees } from '@/domain/units'
import type { RunwayGroup } from '@/domain/types'

export type WindCompassSize = 'sm' | 'md'

const props = withDefaults(
  defineProps<{
    directionDeg: number
    speedKt?: number | null
    activeRunwayGroup?: RunwayGroup | null
    size?: WindCompassSize
  }>(),
  {
    speedKt: null,
    activeRunwayGroup: null,
    size: 'md',
  },
)

const normalizedDeg = computed(() => Math.round(normalizeDegrees(props.directionDeg)))
const cardinal = computed(() => degreesToCardinal(normalizedDeg.value))
const isCalm = computed(() => props.speedKt !== null && props.speedKt < 1)

const ariaLabel = computed(() => {
  const speedPart = props.speedKt !== null ? ` at ${props.speedKt} knots` : ''
  return `Wind compass: wind from ${normalizedDeg.value} degrees (${cardinal.value})${speedPart}`
})

const minorTicks = Array.from({ length: 12 }, (_, idx) => idx * 30)
</script>

<template>
  <div class="wind-compass" :class="`wind-compass--${size}`" role="img" :aria-label="ariaLabel">
    <svg viewBox="0 0 120 120" class="wind-compass__svg" aria-hidden="true">
      <!-- Outer instrument dial -->
      <circle cx="60" cy="60" r="52" class="wind-compass__ring" />
      <circle cx="60" cy="60" r="36" class="wind-compass__inner-ring" />

      <!-- 30-degree compass ticks -->
      <g class="wind-compass__ticks">
        <line
          v-for="deg in minorTicks"
          :key="deg"
          x1="60"
          y1="8"
          x2="60"
          :y2="deg % 90 === 0 ? 15 : 12"
          :transform="`rotate(${deg} 60 60)`"
          :class="deg % 90 === 0 ? 'wind-compass__tick--major' : 'wind-compass__tick'"
        />
      </g>

      <!-- Subtle EBBR runway reference axes: 25/07 (250°/070°) and 01/19 (010°/190°) -->
      <g>
        <line
          x1="60"
          y1="28"
          x2="60"
          y2="92"
          transform="rotate(70 60 60)"
          class="wind-compass__runway"
          :class="{
            'wind-compass__runway--active':
              activeRunwayGroup === '25' || activeRunwayGroup === '07',
          }"
        />
        <line
          x1="60"
          y1="32"
          x2="60"
          y2="88"
          transform="rotate(10 60 60)"
          class="wind-compass__runway"
          :class="{ 'wind-compass__runway--active': activeRunwayGroup === '01/19' }"
        />
      </g>

      <!-- Cardinal labels -->
      <text x="60" y="24" text-anchor="middle" class="wind-compass__cardinal wind-compass__north">
        N
      </text>
      <text x="99" y="63" text-anchor="middle" class="wind-compass__cardinal">E</text>
      <text x="60" y="103" text-anchor="middle" class="wind-compass__cardinal">S</text>
      <text x="21" y="63" text-anchor="middle" class="wind-compass__cardinal">W</text>

      <!-- Wind needle pointing TO where the wind is coming FROM -->
      <g
        v-if="!isCalm"
        class="wind-compass__needle-group"
        :transform="`rotate(${normalizedDeg} 60 60)`"
      >
        <line x1="60" y1="78" x2="60" y2="20" class="wind-compass__shaft" />
        <polygon points="60,12 54.5,25 65.5,25" class="wind-compass__head" />
        <circle cx="60" cy="78" r="2.6" class="wind-compass__tail" />
      </g>

      <!-- Center hub -->
      <circle cx="60" cy="60" r="4" class="wind-compass__hub" />
    </svg>
    <span class="wind-compass__readout">
      {{ String(normalizedDeg).padStart(3, '0') }}° {{ cardinal }}
    </span>
  </div>
</template>

<style scoped>
.wind-compass {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-1);
}
.wind-compass--sm .wind-compass__svg {
  width: 72px;
  height: 72px;
}
.wind-compass--md .wind-compass__svg {
  width: 104px;
  height: 104px;
}
.wind-compass__ring {
  fill: var(--color-bg);
  stroke: var(--color-border);
  stroke-width: 1.5;
}
.wind-compass__inner-ring {
  fill: none;
  stroke: var(--color-border);
  stroke-width: 0.75;
  stroke-dasharray: 2 3;
}
.wind-compass__tick {
  stroke: var(--color-text-muted);
  stroke-width: 1;
  opacity: 0.6;
}
.wind-compass__tick--major {
  stroke: var(--color-text);
  stroke-width: 1.5;
}
.wind-compass__runway {
  stroke: var(--color-runway);
  stroke-width: 2;
  stroke-linecap: round;
  opacity: 0.35;
}
.wind-compass__runway--active {
  stroke: var(--color-runway-active);
  stroke-width: 2.8;
  opacity: 0.9;
}
.wind-compass__cardinal {
  fill: var(--color-text-muted);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  font-weight: var(--weight-bold);
}
.wind-compass__north {
  fill: var(--color-text);
}
.wind-compass__needle-group {
  transition: transform var(--duration-fast) var(--easing-standard);
}
.wind-compass__shaft {
  stroke: var(--color-primary);
  stroke-width: 2.2;
  stroke-linecap: round;
}
.wind-compass__head {
  fill: var(--color-primary);
}
.wind-compass__tail {
  fill: var(--color-text-muted);
}
.wind-compass__hub {
  fill: var(--color-surface);
  stroke: var(--color-primary);
  stroke-width: 2;
}
.wind-compass__readout {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  font-weight: var(--weight-medium);
  color: var(--color-text-muted);
  font-variant-numeric: tabular-nums;
}

@media (prefers-reduced-motion: reduce) {
  .wind-compass__needle-group {
    transition: none;
  }
}
</style>
