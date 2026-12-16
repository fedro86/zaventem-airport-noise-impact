<script setup lang="ts">
/**
 * PATTERN (layer 3) — the wind at EBBR now: the compass over the runway layout, direction,
 * speed, gust, sky and observation time, and the runway the wind alone favours with the
 * numbers behind it. Props only.
 * Board: src/design-system/cases/patterns/WindNow.ts.
 */
import { computed } from 'vue'
import RunwayTag from '@/components/RunwayTag.vue'
import SkyLabel from '@/components/SkyLabel.vue'
import WindCompass from '@/components/WindCompass.vue'
import {
  CALM_KT,
  HEADWIND_MARGIN_KT,
  MAX_TAILWIND_KT,
  RUNWAY_TOWARD,
  runwayHint,
  type RunwayId,
} from '@/domain/runway'
import { compassPoint } from '@/domain/weather'

const props = defineProps<{
  /** Where the wind comes from, degrees. */
  directionDeg: number
  speedKt: number
  gustKt: number | null
  weatherCode: number | null
  /** Local observation time, `YYYY-MM-DDTHH:mm`. */
  observedAt: string
}>()

const hint = computed(() => runwayHint(props.directionDeg, props.speedKt))
const calm = computed(() => props.speedKt < CALM_KT)
const kt = (v: number) => Math.round(v)
const observedTime = computed(() => props.observedAt.slice(11, 16) || props.observedAt)

const REASONS = {
  calm: `Under ${CALM_KT} kt the hint stays with 25.`,
  preferred: `25 has at most ${MAX_TAILWIND_KT} kt of tailwind and no runway gives more than ${HEADWIND_MARGIN_KT} kt of extra headwind.`,
  tailwind: `25 would take more than ${MAX_TAILWIND_KT} kt of tailwind.`,
  headwind: `Another runway gives more than ${HEADWIND_MARGIN_KT} kt of extra headwind.`,
} as const

const ORDER: RunwayId[] = ['25', '07', '01', '19']
const components = computed(() =>
  ORDER.map((id) => {
    const value = hint.value.headwindKt[id]
    return {
      id,
      text:
        Math.abs(value) < 0.5
          ? 'crosswind'
          : value > 0
            ? `${value.toFixed(1)} kt head`
            : `${(-value).toFixed(1)} kt tail`,
      chosen: id === hint.value.runway,
    }
  }),
)
</script>

<template>
  <section class="wind-now" aria-label="Wind at EBBR now">
    <div class="wind-now__reading">
      <WindCompass :direction-deg="directionDeg" :calm="calm" />
      <dl class="wind-now__facts">
        <div>
          <dt>From</dt>
          <dd class="wind-now__big">
            {{ Math.round(directionDeg) }}°<span class="wind-now__unit">{{
              compassPoint(directionDeg)
            }}</span>
          </dd>
        </div>
        <div>
          <dt>Speed</dt>
          <dd class="wind-now__big">{{ kt(speedKt) }}<span class="wind-now__unit">kt</span></dd>
        </div>
        <div>
          <dt>Gust</dt>
          <dd>{{ gustKt === null ? 'not reported' : `${kt(gustKt)} kt` }}</dd>
        </div>
        <div>
          <dt>Sky</dt>
          <dd><SkyLabel :code="weatherCode" /></dd>
        </div>
      </dl>
    </div>
    <p class="wind-now__time">Observed at {{ observedTime }}, Brussels time</p>

    <div class="wind-now__hint">
      <RunwayTag :runway="hint.runway" />
      <div>
        <p class="wind-now__verdict">
          The wind favours runway {{ hint.runway }}: departures head
          {{ RUNWAY_TOWARD[hint.runway] }}.
        </p>
        <p class="wind-now__why">{{ REASONS[hint.reason] }} Wind only, a hint, not a forecast.</p>
      </div>
    </div>
    <ul class="wind-now__components" aria-label="Wind on each runway">
      <li v-for="c in components" :key="c.id" :class="{ 'wind-now__component--chosen': c.chosen }">
        <span class="wind-now__rwy">{{ c.id }}</span> {{ c.text }}
      </li>
    </ul>
  </section>
</template>

<style scoped>
.wind-now {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}
.wind-now__reading {
  display: flex;
  gap: var(--space-4);
  align-items: center;
}
.wind-now__facts {
  display: grid;
  flex: 1;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-2) var(--space-3);
  margin: 0;
}
.wind-now__facts dt {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
.wind-now__facts dd {
  margin: 0;
  font-size: var(--text-sm);
}
.wind-now__big {
  font-family: var(--font-mono);
  font-size: var(--text-xl) !important;
  font-weight: var(--weight-bold);
  line-height: var(--leading-tight);
}
.wind-now__unit {
  margin-left: var(--space-1);
  color: var(--color-text-muted);
  font-size: var(--text-sm);
  font-weight: var(--weight-regular);
}
.wind-now__time {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
.wind-now__hint {
  display: flex;
  gap: var(--space-3);
  align-items: flex-start;
  padding-top: var(--space-3);
  border-top: 1px solid var(--color-border);
}
.wind-now__verdict {
  margin: 0;
  font-weight: var(--weight-medium);
}
.wind-now__why {
  margin: var(--space-1) 0 0;
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
.wind-now__components {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-1) var(--space-3);
  margin: 0;
  padding: 0;
  color: var(--color-text-muted);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  list-style: none;
}
.wind-now__component--chosen {
  color: var(--color-text);
}
.wind-now__rwy {
  font-weight: var(--weight-bold);
}
</style>
