<script setup lang="ts">
/**
 * PATTERN (layer 3) — the current wind at EBBR: a compass whose needle points to where the wind
 * comes from, the speed, gust and sky, the observation time, and the wind-only runway hint
 * drawn on the runway schematic. Props only; the view loads the data and computes the hint.
 * Showcased in src/design-system/tabs/PatternsTab.vue.
 */
import { computed } from 'vue'
import RunwayDiagram from '@/components/RunwayDiagram.vue'
import WindCompass from '@/components/WindCompass.vue'
import type { Sky } from '@/domain/weather'
import { compassPoint } from '@/domain/weather'
import type { RunwayHint } from '@/domain/windRunway'

export interface WindNowData {
  directionDeg: number
  speedKt: number
  gustKt: number | null
  sky: Sky
  /** Local observation time, `YYYY-MM-DDTHH:mm`. */
  time: string
}

const props = defineProps<{ wind: WindNowData; hint: RunwayHint }>()

const kt = (value: number) => Math.round(value)
const from = computed(
  () =>
    `${compassPoint(props.wind.directionDeg)} ${String(Math.round(props.wind.directionDeg)).padStart(3, '0')}°`,
)
const observed = computed(() => props.wind.time.slice(11, 16) || props.wind.time)
const why = computed(() => {
  const { reason, runway, headwinds } = props.hint
  if (reason === 'calm') return 'Wind under 3 kt: the preferential runway 25 stays in use.'
  if (reason === 'preferred')
    return `Runway 25 holds: ${describeComponent(headwinds['25'])}, no other runway more than 2 kt better.`
  return `Runway ${runway.id}: ${describeComponent(headwinds[runway.id])}; 25 would have ${describeComponent(headwinds['25'])}.`
})

function describeComponent(headwind: number) {
  const value = Math.abs(Math.round(headwind))
  return headwind >= 0 ? `${value} kt headwind` : `${value} kt tailwind`
}
</script>

<template>
  <div class="wind-now">
    <div class="wind-now__reading">
      <WindCompass
        :direction-deg="wind.directionDeg"
        :label="`Wind from ${from}, ${kt(wind.speedKt)} knots`"
      />
      <dl class="wind-now__figures">
        <div>
          <dt>From</dt>
          <dd class="wind-now__big">{{ from }}</dd>
        </div>
        <div>
          <dt>Speed</dt>
          <dd class="wind-now__big">{{ kt(wind.speedKt) }} kt</dd>
        </div>
        <div>
          <dt>Gust</dt>
          <dd>{{ wind.gustKt === null ? 'not reported' : `${kt(wind.gustKt)} kt` }}</dd>
        </div>
        <div>
          <dt>Sky</dt>
          <dd class="wind-now__sky">
            <UIcon :name="wind.sky.icon" aria-hidden="true" />{{ wind.sky.label }}
          </dd>
        </div>
      </dl>
    </div>
    <p class="wind-now__time">Observed at {{ observed }}, Brussels time</p>

    <div class="wind-now__runway">
      <RunwayDiagram
        :active="hint.runway.id"
        :label="`Runway ${hint.runway.id} hinted. ${hint.runway.description}`"
      />
      <div>
        <p class="wind-now__runway-title">
          Runway <strong>{{ hint.runway.id }}</strong>
        </p>
        <p>{{ hint.runway.description }}</p>
        <p class="wind-now__why">{{ why }}</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.wind-now {
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}
.wind-now__reading {
  display: flex;
  gap: var(--space-4);
  align-items: center;
}
.wind-now__figures {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-2) var(--space-4);
  margin: 0;
}
.wind-now__figures dt {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
.wind-now__figures dd {
  margin: 0;
}
.wind-now__big {
  font-family: var(--font-mono);
  font-size: var(--text-lg);
}
.wind-now__sky {
  display: flex;
  gap: var(--space-1);
  align-items: center;
}
.wind-now__time,
.wind-now__why {
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}
.wind-now__runway {
  display: grid;
  grid-template-columns: minmax(0, 11rem) minmax(0, 1fr);
  gap: var(--space-3);
  align-items: center;
  padding-top: var(--space-3);
  border-top: 1px solid var(--color-border);
}
.wind-now__runway p + p {
  margin-top: var(--space-1);
}
.wind-now__runway-title {
  font-size: var(--text-lg);
}
.wind-now__runway-title strong {
  color: var(--color-accent-text);
  font-family: var(--font-mono);
}
/* Narrow panels: the compass above the figures, the schematic above its words. */
@container (max-width: 20rem) {
  .wind-now__reading {
    flex-direction: column;
    align-items: flex-start;
  }
  .wind-now__runway {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
