<script setup lang="ts">
/**
 * COMPONENT (layer 2) — the sky from a WMO weather code: an icon and a short word. Pure.
 * Board: src/design-system/cases/components/SkyLabel.ts.
 */
import { computed } from 'vue'
import { skyOf, type SkyKind } from '@/domain/weather'

const props = defineProps<{ code: number | null }>()

/** Whole icon names, so the build bundles them. */
const ICONS: Record<SkyKind, string> = {
  clear: 'i-lucide-sun',
  partly: 'i-lucide-cloud-sun',
  cloudy: 'i-lucide-cloud',
  fog: 'i-lucide-cloud-fog',
  drizzle: 'i-lucide-cloud-drizzle',
  rain: 'i-lucide-cloud-rain',
  snow: 'i-lucide-cloud-snow',
  showers: 'i-lucide-cloud-rain-wind',
  thunder: 'i-lucide-cloud-lightning',
  unknown: 'i-lucide-circle-help',
}

const sky = computed(() => skyOf(props.code))
</script>

<template>
  <span class="sky-label">
    <UIcon :name="ICONS[sky.kind]" class="sky-label__icon" aria-hidden="true" />
    <span>{{ sky.label }}</span>
  </span>
</template>

<style scoped>
.sky-label {
  display: inline-flex;
  gap: var(--space-1);
  align-items: center;
}
.sky-label__icon {
  flex: none;
  width: 1.1em;
  height: 1.1em;
  color: var(--color-text-muted);
}
</style>
