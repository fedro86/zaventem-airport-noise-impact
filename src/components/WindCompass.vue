<script setup lang="ts">
import { computed } from 'vue'
import { compassPoint } from '../lib/weather'

const props = withDefaults(defineProps<{ directionFrom: number, size?: number }>(), { size: 96 })
const label = computed(() => `Wind from ${compassPoint(props.directionFrom)} (${Math.round(props.directionFrom)}°)`)
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="-50 -50 100 100"
    role="img"
    :aria-label="label"
    class="shrink-0"
  >
    <circle
      r="46"
      fill="none"
      stroke="currentColor"
      stroke-opacity="0.25"
    />
    <g
      v-for="(p, i) in ['N', 'E', 'S', 'W']"
      :key="p"
      :transform="`rotate(${i * 90})`"
    >
      <line
        y1="-46"
        y2="-40"
        stroke="currentColor"
        stroke-opacity="0.5"
      />
      <text
        y="-30"
        text-anchor="middle"
        dominant-baseline="middle"
        font-size="10"
        fill="currentColor"
        fill-opacity="0.7"
        :transform="`rotate(${-i * 90} 0 -30)`"
      >{{ p }}</text>
    </g>
    <!-- The needle tip points to where the wind is coming from. -->
    <g
      data-testid="compass-needle"
      :transform="`rotate(${directionFrom})`"
    >
      <polygon
        points="0,-42 6,-8 0,-14 -6,-8"
        fill="#f59e0b"
      />
      <line
        y1="-12"
        y2="34"
        stroke="#f59e0b"
        stroke-width="2"
        stroke-opacity="0.6"
      />
    </g>
    <circle
      r="3"
      fill="currentColor"
    />
  </svg>
</template>
