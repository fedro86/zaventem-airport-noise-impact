<script setup lang="ts">
/**
 * PATTERN (layer 3) — the wind at EBBR now: a compass whose needle points to where the wind
 * comes from, direction, speed, gust, sky and observation time, and the wind-only runway hint
 * with the area its departures fly over. Props only.
 * Board: src/design-system/cases/patterns/WindNow.ts.
 */
import { computed } from 'vue'
import RunwayMark from '@/components/RunwayMark.vue'
import WindCompass from '@/components/WindCompass.vue'
import { RUNWAY_NOISE_AREA } from '@/domain/airport'
import { runwayHint } from '@/domain/runwayHint'
import { compassPoint, skyFromCode, type CurrentWind } from '@/domain/weather'

const props = defineProps<{ wind: CurrentWind }>()

const sky = computed(() => skyFromCode(props.wind.weatherCode))
const hint = computed(() =>
  props.wind.directionDeg === null || props.wind.speedKt === null
    ? null
    : runwayHint(props.wind.directionDeg, props.wind.speedKt),
)
const direction = computed(() =>
  props.wind.directionDeg === null
    ? 'Direction not reported'
    : `${String(Math.round(props.wind.directionDeg)).padStart(3, '0')}° ${compassPoint(props.wind.directionDeg)}`,
)
const kt = (v: number | null) => (v === null ? '–' : String(Math.round(v)))
const observed = computed(() => props.wind.time.slice(11, 16) || props.wind.time)
const reasonText = computed(() => {
  switch (hint.value?.reason) {
    case 'calm':
      return 'Under 3 kt: stays with 25.'
    case 'preferential':
      return 'Within 25’s wind limits (≤ 5 kt tailwind, no runway 2 kt better).'
    case 'wind':
      return 'Outside 25’s wind limits: the runway with most headwind.'
    default:
      return ''
  }
})
</script>

<template>
  <div class="wind-now">
    <div class="wind-now__reading">
      <WindCompass
        class="wind-now__compass"
        :direction-deg="wind.directionDeg"
        :speed-kt="wind.speedKt"
        :active-runway="hint?.runway ?? null"
      />
      <dl class="wind-now__facts">
        <div class="wind-now__fact wind-now__fact--wide">
          <dt>From</dt>
          <dd>{{ direction }}</dd>
        </div>
        <div class="wind-now__fact">
          <dt>Wind</dt>
          <dd>
            <span class="wind-now__big">{{ kt(wind.speedKt) }}</span> kt
          </dd>
        </div>
        <div class="wind-now__fact">
          <dt>Gust</dt>
          <dd>
            <span class="wind-now__big">{{ kt(wind.gustKt) }}</span> kt
          </dd>
        </div>
        <div class="wind-now__fact wind-now__fact--wide">
          <dt>Sky</dt>
          <dd class="wind-now__sky">
            <UIcon :name="sky.icon" aria-hidden="true" />
            {{ sky.label }}
          </dd>
        </div>
        <div class="wind-now__fact wind-now__fact--wide">
          <dt>Observed</dt>
          <dd>
            <time :datetime="wind.time">{{ observed }}</time> local time
          </dd>
        </div>
      </dl>
    </div>

    <div v-if="hint" class="wind-now__hint">
      <RunwayMark :runway="hint.runway" />
      <div>
        <p class="wind-now__hint-title">{{ RUNWAY_NOISE_AREA[hint.runway] }}</p>
        <p class="wind-now__hint-note">{{ reasonText }} Wind-only hint, not the runway in use.</p>
      </div>
    </div>
    <p v-else class="wind-now__hint-note">No runway hint without a wind direction and speed.</p>
  </div>
</template>

<style scoped>
.wind-now {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.wind-now__reading {
  display: grid;
  grid-template-columns: minmax(6rem, 8rem) minmax(0, 1fr);
  gap: var(--space-4);
  align-items: center;
}
.wind-now__facts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-2) var(--space-3);
  margin: 0;
}
.wind-now__fact--wide {
  grid-column: 1 / -1;
}
.wind-now__fact dt {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
.wind-now__fact dd {
  margin: 0;
  font-family: var(--font-mono);
  font-size: var(--text-sm);
}
.wind-now__big {
  font-size: var(--text-xl);
  font-weight: var(--weight-heading);
}
.wind-now__sky {
  display: flex;
  gap: var(--space-1);
  align-items: center;
}
.wind-now__hint {
  display: flex;
  gap: var(--space-3);
  align-items: center;
}
.wind-now__hint-title {
  margin: 0;
  font-weight: var(--weight-heading);
}
.wind-now__hint-note {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
</style>
