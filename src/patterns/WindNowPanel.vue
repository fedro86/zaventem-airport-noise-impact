<script setup lang="ts">
/**
 * PATTERN (layer 3) — current wind at the airport: compass, direction, speed, gust, sky, time
 * of the observation, and the wind-only runway hint. Props + emit only.
 * Showcased in src/design-system/tabs/PatternsTab.vue.
 */
import { computed } from 'vue'
import PanelFrame, { type PanelStatus } from '@/components/PanelFrame.vue'
import WindCompass from '@/components/WindCompass.vue'
import { compassPoint, type CurrentWind } from '@/domain/weather'
import { runwayById, type RunwayId } from '@/domain/runway'

const props = withDefaults(
  defineProps<{
    status: PanelStatus
    wind: CurrentWind | null
    errorMessage?: string
    /** A refresh is running (the button spins, the data stays). */
    refreshing?: boolean
  }>(),
  { errorMessage: undefined, refreshing: false },
)

const emit = defineEmits<{ refresh: [] }>()

const kt = (value: number | null) => (value === null ? '—' : `${Math.round(value)} kt`)

const direction = computed(() => {
  const deg = props.wind?.directionDeg ?? null
  return deg === null ? 'Direction unknown' : `${compassPoint(deg)} · ${Math.round(deg)}°`
})

/** "2026-12-15T23:00" → "23:00 local, 15 Dec". */
const observed = computed(() => {
  const time = props.wind?.time
  if (!time) return null
  const [date = '', clock = ''] = time.split('T')
  const [, month, day] = date.split('-')
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ]
  return `${clock.slice(0, 5)} local, ${Number(day)} ${months[Number(month) - 1] ?? ''}`.trim()
})

type RunwayColor = 'secondary' | 'primary' | 'neutral'
const RUNWAY_COLORS: Record<RunwayId, RunwayColor> = {
  '25': 'secondary',
  '07': 'primary',
  '01': 'neutral',
  '19': 'neutral',
}
const runway = computed(() => {
  const hint = props.wind?.runway
  if (!hint) return null
  return { ...hint, color: RUNWAY_COLORS[hint.runway], toward: runwayById(hint.runway).noiseToward }
})
</script>

<template>
  <PanelFrame
    title="Wind at EBBR"
    icon="i-lucide-wind"
    :status="status"
    :error-message="errorMessage"
    empty-message="No current wind in the forecast answer."
    retry-label="Retry"
    :loading-lines="4"
    @retry="emit('refresh')"
  >
    <template #actions>
      <UButton
        size="xs"
        color="neutral"
        variant="ghost"
        icon="i-lucide-refresh-cw"
        :loading="refreshing"
        aria-label="Refresh weather"
        @click="emit('refresh')"
      >
        Refresh
      </UButton>
    </template>

    <div v-if="wind" class="wind">
      <WindCompass :direction-deg="wind.directionDeg" />
      <dl class="wind__facts">
        <div class="wind__speed">
          <dt class="sr-only">Speed</dt>
          <dd>{{ kt(wind.speedKt) }}</dd>
        </div>
        <div>
          <dt class="sr-only">From</dt>
          <dd>From {{ direction }}</dd>
        </div>
        <div>
          <dt class="sr-only">Gust</dt>
          <dd>Gusts {{ kt(wind.gustKt) }}</dd>
        </div>
        <div v-if="wind.sky" class="wind__sky">
          <dt class="sr-only">Sky</dt>
          <dd><UIcon :name="wind.sky.icon" /> {{ wind.sky.label }}</dd>
        </div>
      </dl>
    </div>

    <div v-if="runway" class="wind__runway">
      <UBadge :color="runway.color" variant="soft" size="lg" icon="i-lucide-plane-takeoff">
        Runway {{ runway.runway }}
      </UBadge>
      <p class="wind__runway-text">
        Departure noise toward <strong>{{ runway.toward }}</strong>. {{ runway.reason }}
      </p>
    </div>

    <template #footer>
      <span v-if="observed && status === 'ready'">Model time {{ observed }}. </span>
      Wind-only hint, not the runway in use. Open-Meteo, speeds in knots.
    </template>
  </PanelFrame>
</template>

<style scoped>
.wind {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}
.wind__facts {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  margin: 0;
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}
.wind__facts dd {
  margin: 0;
}
.wind__speed {
  font-family: var(--font-heading);
  font-size: var(--text-2xl);
  font-weight: var(--weight-bold);
  line-height: var(--leading-tight);
  color: var(--color-text);
  font-variant-numeric: tabular-nums;
}
.wind__sky dd {
  display: flex;
  align-items: center;
  gap: var(--space-1);
}
.wind__runway {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
  padding-top: var(--space-3);
  border-top: 1px solid var(--color-border);
}
.wind__runway-text {
  margin: 0;
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}
</style>
