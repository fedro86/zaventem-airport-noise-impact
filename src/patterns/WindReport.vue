<script setup lang="ts">
/**
 * PATTERN (layer 3) — the wind now at EBBR: the compass over the runway layout, direction,
 * speed, gust, sky and observation time, then the wind-only runway hint with the numbers behind
 * it (headwind on each runway, the limits from domain/runwayHint). Missing fields show a dash;
 * without direction and speed there is no hint. Props only.
 * Board: src/design-system/cases/patterns/WindReport.ts.
 */
import { computed } from 'vue'
import WindCompass from '@/components/WindCompass.vue'
import { PREFERRED_RUNWAY, RUNWAYS } from '@/domain/airport'
import {
  CALM_KT,
  HEADWIND_MARGIN_KT,
  MAX_TAILWIND_KT,
  runwayHint,
  type RunwayHint,
} from '@/domain/runwayHint'
import { compassPoint, skyFromWmo, type CurrentWind } from '@/domain/weather'

const props = defineProps<{ wind: CurrentWind }>()

const kt = (value: number | null) => (value === null ? '—' : `${Math.round(value)} kt`)
const signed = (value: number) => {
  const rounded = Math.round(value)
  return rounded > 0 ? `+${rounded}` : rounded < 0 ? `−${-rounded}` : '0'
}

const hint = computed<RunwayHint | null>(() =>
  props.wind.directionDeg === null || props.wind.speedKt === null
    ? null
    : runwayHint(props.wind.directionDeg, props.wind.speedKt),
)
const hinted = computed(() => RUNWAYS.find((r) => r.id === hint.value?.runway))
const sky = computed(() => skyFromWmo(props.wind.weatherCode))
const observed = computed(() => props.wind.time.slice(11, 16) || props.wind.time)

const why = computed(() => {
  const h = hint.value
  if (!h) return ''
  const preferred = h.headwinds[PREFERRED_RUNWAY]
  switch (h.reason) {
    case 'calm':
      return `Wind under ${CALM_KT} kt: the hint stays with ${PREFERRED_RUNWAY}.`
    case 'preferred':
      return `${PREFERRED_RUNWAY} keeps it: tailwind within ${MAX_TAILWIND_KT} kt and no runway with more than ${HEADWIND_MARGIN_KT} kt of extra headwind.`
    case 'tailwind':
      return `${PREFERRED_RUNWAY} would have ${Math.round(-preferred)} kt of tailwind (limit ${MAX_TAILWIND_KT} kt): ${h.runway} has the most headwind.`
    case 'headwind':
      return `${h.runway} has ${Math.round(h.headwinds[h.runway] - preferred)} kt more headwind than ${PREFERRED_RUNWAY} (margin ${HEADWIND_MARGIN_KT} kt).`
  }
  return ''
})
</script>

<template>
  <div class="wind-report">
    <div class="wind-report__now">
      <WindCompass
        class="wind-report__compass"
        :direction-deg="wind.directionDeg"
        :runways="RUNWAYS"
        :active-runway="hint?.runway ?? null"
      />
      <dl class="wind-report__facts">
        <div>
          <dt>From</dt>
          <dd>
            <template v-if="wind.directionDeg !== null">
              {{ Math.round(wind.directionDeg) }}° {{ compassPoint(wind.directionDeg) }}
            </template>
            <template v-else>—</template>
          </dd>
        </div>
        <div>
          <dt>Speed</dt>
          <dd>{{ kt(wind.speedKt) }}</dd>
        </div>
        <div>
          <dt>Gust</dt>
          <dd>{{ kt(wind.gustKt) }}</dd>
        </div>
        <div>
          <dt>Sky</dt>
          <dd>{{ sky?.label ?? '—' }}</dd>
        </div>
        <div class="wind-report__time">
          <dt>Observed</dt>
          <dd>{{ observed }} local</dd>
        </div>
      </dl>
    </div>

    <div v-if="hint && hinted" class="wind-report__hint" data-testid="runway-hint">
      <p class="wind-report__verdict">
        <span class="wind-report__runway">{{ hint.runway }}</span>
        <span>
          Runway {{ hint.runway }} hinted: {{ hinted.noiseArea }}.
          <span class="wind-report__why">{{ why }}</span>
        </span>
      </p>
      <ul class="wind-report__components" aria-label="Headwind on each runway">
        <li
          v-for="runway in RUNWAYS"
          :key="runway.id"
          :class="{ 'wind-report__component--active': runway.id === hint.runway }"
        >
          <span>{{ runway.id }}</span>
          <span>{{ signed(hint.headwinds[runway.id]) }} kt</span>
        </li>
      </ul>
      <p class="wind-report__note">
        Headwind (+) or tailwind (−). From the wind only, not the runway in use.
      </p>
    </div>
    <p v-else class="wind-report__note">
      No runway hint: the answer has no wind direction or speed.
    </p>
  </div>
</template>

<style scoped>
.wind-report {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
.wind-report__now {
  display: grid;
  grid-template-columns: minmax(0, 9rem) minmax(0, 1fr);
  gap: var(--space-4);
  align-items: center;
}
.wind-report__facts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-2) var(--space-3);
  margin: 0;
}
.wind-report__facts dt {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
.wind-report__facts dd {
  margin: 0;
  font-family: var(--font-mono);
  font-size: var(--text-md);
}
.wind-report__time {
  grid-column: 1 / -1;
}
.wind-report__hint {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.wind-report__verdict {
  display: flex;
  gap: var(--space-3);
  align-items: flex-start;
  margin: 0;
}
.wind-report__runway {
  flex: none;
  padding: var(--space-1) var(--space-2);
  border: 2px solid var(--color-text);
  border-radius: var(--radius-sm);
  background: var(--color-bg);
  color: var(--color-text);
  font-family: var(--font-mono);
  font-size: var(--text-lg);
  font-weight: var(--weight-bold);
}
.wind-report__why {
  display: block;
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}
.wind-report__components {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}
.wind-report__components li {
  display: flex;
  flex-direction: column;
  padding: var(--space-1) var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  font-family: var(--font-mono);
  font-size: var(--text-sm);
}
.wind-report__components li > :first-child {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
.wind-report__components li.wind-report__component--active {
  border-color: var(--color-primary);
  color: var(--color-primary-text);
}
.wind-report__note {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
</style>
