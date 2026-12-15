<script setup lang="ts">
import { computed } from 'vue'
import type { Aircraft } from '../lib/aircraft'
import type { AircraftSource, AircraftStatus } from '../composables/useAircraft'
import { formatUnixTime } from '../lib/format'
import PanelCard from './PanelCard.vue'
import PanelState from './PanelState.vue'

const props = defineProps<{
  status: AircraftStatus
  source: AircraftSource
  aircraft: readonly Aircraft[]
  error: string | null
  updatedAt: number | null
  busy: boolean
  canPoll: boolean
  forceSample: boolean
}>()

const polling = defineModel<boolean>('polling', { default: false })
const emit = defineEmits<{ reload: [] }>()

const airborne = computed(() => props.aircraft.filter(a => !a.onGround).length)
const low = computed(() => props.aircraft.filter(a => !a.onGround && a.altitudeM < 1500).length)
</script>

<template>
  <PanelCard
    title="Aircraft"
    icon="i-lucide-plane"
    :state="status"
  >
    <template #actions>
      <UBadge
        v-if="status !== 'loading'"
        :color="source === 'live' ? 'success' : 'neutral'"
        variant="subtle"
        size="sm"
        :label="source === 'live' ? 'Live · OpenSky' : 'Sample'"
        data-testid="aircraft-source"
      />
    </template>

    <PanelState
      v-if="status === 'loading'"
      kind="loading"
      message="Contacting OpenSky…"
    />
    <template v-else>
      <PanelState
        v-if="status === 'fallback' || error"
        :kind="status === 'fallback' ? 'error' : 'warning'"
        :message="error ?? ''"
        class="mb-2"
      />
      <PanelState
        v-if="status === 'empty'"
        kind="empty"
        message="OpenSky returned no aircraft in the study window right now."
        class="mb-2"
      />
      <dl
        v-if="aircraft.length"
        class="grid grid-cols-3 gap-2 text-center"
        data-testid="aircraft-ready"
      >
        <div class="rounded-md bg-elevated/60 py-1.5">
          <dt class="text-[11px] text-muted uppercase">
            Tracked
          </dt>
          <dd class="text-lg font-semibold text-highlighted tabular-nums">
            {{ aircraft.length }}
          </dd>
        </div>
        <div class="rounded-md bg-elevated/60 py-1.5">
          <dt class="text-[11px] text-muted uppercase">
            Airborne
          </dt>
          <dd class="text-lg font-semibold text-highlighted tabular-nums">
            {{ airborne }}
          </dd>
        </div>
        <div class="rounded-md bg-elevated/60 py-1.5">
          <dt class="text-[11px] text-muted uppercase">
            &lt; 5 000 ft
          </dt>
          <dd class="text-lg font-semibold text-highlighted tabular-nums">
            {{ low }}
          </dd>
        </div>
      </dl>
      <p class="mt-2 text-xs text-muted">
        <template v-if="source === 'live'">
          Snapshot {{ formatUnixTime(updatedAt) }} (Brussels time).
        </template>
        <template v-else-if="forceSample">
          Bundled sample forced by <code class="font-mono">?sample=1</code>. Synthetic tracks, not a recording.
        </template>
        <template v-else>
          Bundled sample: synthetic tracks, not a recording.
        </template>
      </p>
      <div
        v-if="canPoll"
        class="mt-2 flex items-center justify-between gap-2"
      >
        <USwitch
          v-model="polling"
          size="sm"
          label="Poll every 30 s"
          data-testid="poll-switch"
        />
        <UButton
          icon="i-lucide-rotate-cw"
          size="xs"
          color="neutral"
          variant="ghost"
          label="Retry live"
          :loading="busy"
          @click="emit('reload')"
        />
      </div>
    </template>
  </PanelCard>
</template>
