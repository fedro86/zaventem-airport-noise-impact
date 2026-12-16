<script setup lang="ts">
import { computed } from 'vue'
import PanelShell, { type PanelStatus } from './PanelShell.vue'
import WindCompass from './WindCompass.vue'
import RunwayTag from './RunwayTag.vue'
import { kt, localClock, windText } from '../lib/format'
import type { LoadStatus } from '../composables/useWeather'
import type { CurrentWind } from '../lib/weather'

const props = defineProps<{
  status: LoadStatus
  error: string | null
  current: CurrentWind | null
}>()

defineEmits<{ refresh: [] }>()

const panelStatus = computed<PanelStatus>(() => {
  if (props.status === 'idle' || (props.status === 'loading' && !props.current)) return 'loading'
  if (props.status === 'error') return 'error'
  return props.current ? 'ready' : 'empty'
})
</script>

<template>
  <PanelShell
    title="Wind at EBBR"
    :status="panelStatus"
    :error="error"
    retry-label="Try again"
    empty-text="The weather service answered without current wind data."
    @retry="$emit('refresh')"
  >
    <template #actions>
      <UButton
        size="xs"
        color="neutral"
        variant="ghost"
        :label="status === 'loading' ? 'Refreshing…' : 'Refresh'"
        :disabled="status === 'loading'"
        data-testid="weather-refresh"
        @click="$emit('refresh')"
      />
    </template>

    <div
      v-if="current"
      class="flex items-center gap-4"
      data-testid="wind-ready"
    >
      <WindCompass
        :direction-from="current.directionFrom"
        class="text-default"
      />
      <dl class="grid flex-1 grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        <dt class="text-muted">
          From
        </dt>
        <dd class="font-mono">
          {{ windText(current.directionFrom, current.speedKt) }}
        </dd>
        <dt class="text-muted">
          Gust
        </dt>
        <dd class="font-mono">
          {{ kt(current.gustKt) }}
        </dd>
        <dt class="text-muted">
          Sky
        </dt>
        <dd>
          {{ current.sky ?? '—' }}<span
            v-if="current.cloudCover !== null"
            class="text-dimmed"
          > · {{ Math.round(current.cloudCover) }}% cloud</span>
        </dd>
        <dt class="text-muted">
          Valid at
        </dt>
        <dd class="font-mono">
          {{ localClock(current.time) }} <span class="font-sans text-xs text-dimmed">Brussels time</span>
        </dd>
      </dl>
    </div>
    <div
      v-if="current"
      class="mt-3 rounded-md bg-default/60 p-2 text-sm"
    >
      <div class="flex items-center gap-2">
        <RunwayTag :hint="current.hint" />
        <span class="font-medium">{{ current.hint?.area ?? 'No runway hint' }}</span>
      </div>
      <p
        v-if="current.hint"
        class="mt-1 text-xs text-muted"
      >
        {{ current.hint.reason }}. Wind-only hint, not the runway actually in use.
      </p>
    </div>
  </PanelShell>
</template>
