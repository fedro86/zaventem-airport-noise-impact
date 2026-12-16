<script setup lang="ts">
import { computed } from 'vue'
import PanelShell, { type PanelStatus } from './PanelShell.vue'
import { clockTime } from '../lib/format'
import { kernelWeight, noiseLevel } from '../lib/noise'
import type { Aircraft } from '../lib/opensky'
import type { AircraftSource, AircraftStatus } from '../composables/useAircraft'

const props = defineProps<{
  status: AircraftStatus
  source: AircraftSource | null
  aircraft: Aircraft[]
  notice: string | null
  updatedAt: Date | null
  polling: boolean
  busy: boolean
  forced: boolean
}>()

const emit = defineEmits<{
  'update:polling': [value: boolean]
  'retry': []
  'sample': []
}>()

const panelStatus = computed<PanelStatus>(() => props.status)

const loudest = computed(() =>
  props.aircraft
    .map((a) => {
      const level = noiseLevel(a)
      return { a, db: level?.db ?? null, w: level ? kernelWeight(level.db, a.altitude) : 0 }
    })
    .filter(x => x.db !== null && !x.a.onGround)
    .sort((x, y) => y.w - x.w)
    .slice(0, 5)
)

const pollingModel = computed({
  get: () => props.polling,
  set: (v: boolean) => emit('update:polling', v)
})
</script>

<template>
  <PanelShell
    title="Aircraft"
    :status="panelStatus"
    :error="notice"
    retry-label="Try OpenSky again"
    empty-text="OpenSky answered, but no aircraft are in the study window right now."
    @retry="$emit('retry')"
  >
    <template #actions>
      <UBadge
        v-if="source"
        :color="source === 'live' ? 'success' : 'warning'"
        variant="subtle"
        size="sm"
        data-testid="aircraft-source"
      >
        {{ source === 'live' ? 'Live · OpenSky' : 'Sample data' }}
      </UBadge>
    </template>

    <template #empty>
      <UButton
        class="mt-2 block"
        size="xs"
        color="neutral"
        variant="outline"
        label="Show the bundled sample"
        @click="$emit('sample')"
      />
    </template>

    <div
      v-if="notice"
      role="alert"
      class="mb-2 rounded-md border border-warning/40 bg-warning/10 p-2 text-xs text-warning"
      data-testid="aircraft-notice"
    >
      {{ notice }}
    </div>

    <p class="text-sm">
      <span class="font-mono text-lg font-semibold">{{ aircraft.length }}</span>
      <span class="text-muted"> aircraft in the study window</span>
    </p>
    <p class="text-xs text-dimmed">
      {{ source === 'sample' ? 'Bundled snapshot' : 'Updated' }} {{ clockTime(updatedAt) }} (Brussels)
    </p>

    <ol
      v-if="loudest.length"
      class="mt-2 space-y-0.5 text-xs"
    >
      <li
        v-for="x in loudest"
        :key="x.a.icao24"
        class="flex justify-between gap-2 font-mono"
      >
        <span>{{ x.a.callsign || x.a.icao24 }} <span class="text-dimmed">{{ x.a.typeCode ?? '' }}</span></span>
        <span class="text-muted">{{ Math.round(x.a.altitude) }} m · {{ x.db }} dB(A)*</span>
      </li>
    </ol>
    <p
      v-if="loudest.length"
      class="mt-1 text-[11px] text-dimmed"
    >
      Strongest contributors to the field. * Placeholder levels, not measurements.
    </p>
  </PanelShell>

  <div class="-mt-1 flex flex-wrap items-center gap-x-3 gap-y-2 px-1 text-sm">
    <USwitch
      v-model="pollingModel"
      :disabled="forced"
      label="Poll OpenSky every 30 s"
      data-testid="polling-switch"
    />
    <UButton
      v-if="!forced"
      size="xs"
      color="neutral"
      variant="ghost"
      :label="busy ? 'Fetching…' : 'Fetch live now'"
      :disabled="busy"
      @click="$emit('retry')"
    />
    <UButton
      v-if="source !== 'sample'"
      size="xs"
      color="neutral"
      variant="ghost"
      label="Use sample"
      @click="$emit('sample')"
    />
    <span
      v-if="forced"
      class="text-xs text-dimmed"
    >Sample forced by <code>?sample=1</code></span>
  </div>
</template>
