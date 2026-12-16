<script setup lang="ts">
/**
 * PATTERN (layer 3) — where the aircraft on the map come from and how fresh they are: live
 * from OpenSky, or the bundled sample (forced with `?sample=1`, or because OpenSky could not be
 * reached, said plainly). Polling every 30 s is opt-in (v-model:polling); `refresh` asks again.
 * Board: src/design-system/cases/patterns/TrafficStatus.ts.
 */
export type TrafficSource = 'live' | 'sample'
export type SampleReason = 'forced' | 'unreachable'

const props = withDefaults(
  defineProps<{
    source: TrafficSource
    /** Why the sample is shown (only for `source: 'sample'`). */
    reason?: SampleReason | null
    /** What went wrong with OpenSky, in words, when it could not be reached. */
    detail?: string | null
    count: number
    /** When the positions were taken, as a local time label. */
    updated?: string | null
    polling?: boolean
    pollSeconds?: number
    /** A request is running. */
    busy?: boolean
  }>(),
  { reason: null, detail: null, updated: null, polling: false, pollSeconds: 30, busy: false },
)

const emit = defineEmits<{ 'update:polling': [value: boolean]; refresh: [] }>()
</script>

<template>
  <div class="traffic-status">
    <div class="traffic-status__line">
      <UBadge
        :color="source === 'live' ? 'success' : 'warning'"
        variant="subtle"
        :icon="source === 'live' ? 'i-lucide-radio-tower' : 'i-lucide-archive'"
        :label="source === 'live' ? 'Live, OpenSky' : 'Bundled sample'"
      />
      <span class="traffic-status__count">
        <strong>{{ count }}</strong> aircraft in the study window
      </span>
    </div>
    <p v-if="updated" class="traffic-status__muted">Positions at {{ updated }}</p>

    <UAlert
      v-if="source === 'sample' && reason === 'unreachable'"
      color="warning"
      variant="subtle"
      icon="i-lucide-cloud-off"
      title="OpenSky can’t be reached from this page"
      :description="`${detail ? detail + ' ' : ''}The map shows a bundled sample of traffic instead.`"
    />
    <p v-else-if="source === 'sample'" class="traffic-status__muted">
      Sample forced by <code>?sample=1</code>: OpenSky is not asked.
    </p>

    <div v-if="props.reason !== 'forced'" class="traffic-status__actions">
      <USwitch
        :model-value="polling"
        :label="`Update every ${pollSeconds} s`"
        @update:model-value="emit('update:polling', $event)"
      />
      <UButton
        color="neutral"
        variant="outline"
        size="sm"
        icon="i-lucide-refresh-cw"
        :loading="busy"
        @click="emit('refresh')"
      >
        Ask OpenSky now
      </UButton>
    </div>
  </div>
</template>

<style scoped>
.traffic-status {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.traffic-status__line,
.traffic-status__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-3);
  align-items: center;
}
.traffic-status__actions {
  justify-content: space-between;
}
.traffic-status__count {
  font-size: var(--text-sm);
}
.traffic-status__muted {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
code {
  font-family: var(--font-mono);
}
</style>
