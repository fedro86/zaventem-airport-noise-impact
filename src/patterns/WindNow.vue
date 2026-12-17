<script setup lang="ts">
/**
 * PATTERN (layer 3) — the wind at EBBR now: compass, direction, speed and gust in knots, the
 * sky, the observation time, and the runway the wind favours with the numbers behind it.
 * Props only. Board: src/design-system/cases/patterns/WindNow.ts.
 */
import { computed } from 'vue'
import WindCompass from '@/components/WindCompass.vue'
import RunwayTag from '@/components/RunwayTag.vue'
import { explainHint } from '@/domain/runwayHint'
import type { CurrentWind } from '@/domain/traffic'
import { compassPoint } from '@/domain/weather'

const props = defineProps<{ wind: CurrentWind }>()

const kt = (value: number) => Math.round(value)
const time = computed(() => props.wind.time.slice(11, 16))
</script>

<template>
  <div class="wind-now">
    <div class="wind-now__top">
      <WindCompass :direction-deg="wind.directionDeg" />
      <dl class="wind-now__figures">
        <div>
          <dt>From</dt>
          <dd>
            <strong>{{ compassPoint(wind.directionDeg) }}</strong>
            <span class="wind-now__muted">{{ Math.round(wind.directionDeg) }}°</span>
          </dd>
        </div>
        <div>
          <dt>Speed</dt>
          <dd>
            <strong>{{ kt(wind.speedKt) }}</strong> kt
            <span v-if="wind.gustKt !== null" class="wind-now__muted"
              >gusts {{ kt(wind.gustKt) }} kt</span
            >
          </dd>
        </div>
        <div>
          <dt>Sky</dt>
          <dd>{{ wind.sky?.label ?? 'Not reported' }}</dd>
        </div>
      </dl>
    </div>
    <div class="wind-now__hint">
      <RunwayTag :runway="wind.hint.runway" with-area />
      <p class="wind-now__why">{{ explainHint(wind.hint) }}</p>
    </div>
    <p class="wind-now__muted wind-now__time">Observed at {{ time }}, airport time (Open-Meteo).</p>
  </div>
</template>

<style scoped>
.wind-now {
  display: grid;
  gap: var(--space-3);
}
.wind-now__top {
  display: flex;
  gap: var(--space-4);
  align-items: center;
}
.wind-now__figures {
  display: grid;
  gap: var(--space-1);
  margin: 0;
}
.wind-now__figures div {
  display: flex;
  gap: var(--space-2);
  align-items: baseline;
}
.wind-now__figures dt {
  width: 3.5em;
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
.wind-now__figures dd {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1) var(--space-2);
  align-items: baseline;
  margin: 0;
}
.wind-now__figures strong {
  font-family: var(--font-mono);
  font-size: var(--text-lg);
}
.wind-now__hint {
  display: grid;
  gap: var(--space-2);
}
.wind-now__why {
  margin: 0;
  font-size: var(--text-sm);
}
.wind-now__muted {
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}
.wind-now__time {
  margin: 0;
  font-size: var(--text-xs);
}
</style>
