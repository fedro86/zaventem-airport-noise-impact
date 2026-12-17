<script setup lang="ts">
/**
 * PATTERN (layer 3) — the wind at EBBR now: a compass needle pointing to where it comes from,
 * speed, gust, sky, observation time, and the wind-only runway hint with the numbers behind it.
 * Props only. Board: src/design-system/cases/patterns/WindNow.ts.
 */
import { computed } from 'vue'
import RunwayTag from '@/components/RunwayTag.vue'
import WindNeedle from '@/components/WindNeedle.vue'
import { RUNWAYS } from '@/domain/airport'
import { CALM_KT, HEADWIND_MARGIN_KT, MAX_TAILWIND_KT, runwayHint } from '@/domain/runwayHint'
import { compassPoint, skyFor, type CurrentWind } from '@/domain/weather'

const props = defineProps<{ wind: CurrentWind }>()

const hint = computed(() => runwayHint(props.wind.fromDeg, props.wind.speedKt))
const sky = computed(() => skyFor(props.wind.weatherCode))
const over = computed(() => RUNWAYS.find((r) => r.id === hint.value.runway)!.over)
const kt = (value: number) => value.toFixed(1)
const tailwind25 = computed(() => -hint.value.headwindKt['25'])
const time = computed(() => props.wind.time.slice(11, 16))
</script>

<template>
  <div class="wind-now">
    <div class="wind-now__reading">
      <WindNeedle :from-deg="wind.fromDeg" />
      <dl class="wind-now__figures">
        <div>
          <dt>From</dt>
          <dd>{{ compassPoint(wind.fromDeg) }} {{ Math.round(wind.fromDeg) }}°</dd>
        </div>
        <div>
          <dt>Speed</dt>
          <dd>{{ Math.round(wind.speedKt) }} kt</dd>
        </div>
        <div>
          <dt>Gust</dt>
          <dd>{{ wind.gustKt === null ? '—' : `${Math.round(wind.gustKt)} kt` }}</dd>
        </div>
        <div>
          <dt>Sky</dt>
          <dd class="wind-now__sky">
            <UIcon :name="sky.icon" aria-hidden="true" />
            {{ sky.label }}
          </dd>
        </div>
      </dl>
    </div>
    <p class="wind-now__time">Observed at {{ time }} local time (Open-Meteo, EBBR)</p>

    <div class="wind-now__hint">
      <RunwayTag :runway="hint.runway" />
      <div class="wind-now__why">
        <p class="wind-now__verdict">Wind favours runway {{ hint.runway }}: {{ over }}.</p>
        <p v-if="hint.reason === 'calm'" class="wind-now__numbers">
          Under {{ CALM_KT }} kt the hint stays on 25.
        </p>
        <p v-else class="wind-now__numbers">
          25:
          {{ tailwind25 > 0 ? `${kt(tailwind25)} kt tailwind` : `${kt(-tailwind25)} kt headwind` }}
          (limit {{ MAX_TAILWIND_KT }} kt tailwind). {{ hint.bestOther.runway }}:
          {{
            hint.bestOther.extraKt > 0
              ? `${kt(hint.bestOther.extraKt)} kt more headwind`
              : 'no extra headwind'
          }}
          (margin {{ HEADWIND_MARGIN_KT }} kt).
        </p>
      </div>
    </div>
  </div>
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
.wind-now__figures {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: var(--space-1) var(--space-3);
  margin: 0;
}
.wind-now__figures > div {
  display: contents;
}
.wind-now__figures dt {
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}
.wind-now__figures dd {
  margin: 0;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}
.wind-now__sky {
  display: inline-flex;
  gap: var(--space-1);
  align-items: center;
  font-family: var(--font-sans);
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
.wind-now__why {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}
.wind-now__verdict {
  margin: 0;
  font-weight: var(--weight-medium);
}
.wind-now__numbers {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}
</style>
