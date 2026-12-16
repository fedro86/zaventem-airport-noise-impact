<script setup lang="ts">
/**
 * PATTERN (layer 3) — where the aircraft on the map come from: live OpenSky positions or the
 * bundled sample (forced with `?sample=1`, or because OpenSky could not be reached, said
 * plainly), how many there are, when they were taken, and the opt-in 30-second polling.
 * Props in, `update:polling` out. Showcased in src/design-system/tabs/PatternsTab.vue.
 */
export type TrafficSource = 'live' | 'sample'
/** Why the sample is shown: asked for in the URL, or OpenSky failed. */
export type SampleReason = 'forced' | 'unreachable'

const props = withDefaults(
  defineProps<{
    source: TrafficSource
    sampleReason?: SampleReason | null
    /** What went wrong with OpenSky, in the user's words. */
    failure?: string | null
    count: number
    /** Local time of the positions, `HH:mm:ss`; null for the sample. */
    takenAt?: string | null
    polling: boolean
    pollSeconds?: number
    /** A refresh is running (the data shown is the previous one). */
    refreshing?: boolean
  }>(),
  { sampleReason: null, failure: null, takenAt: null, pollSeconds: 30, refreshing: false },
)

const emit = defineEmits<{ 'update:polling': [value: boolean] }>()

const plural = (n: number) => (n === 1 ? '1 aircraft' : `${n} aircraft`)
const canPoll = () => props.sampleReason !== 'forced'
</script>

<template>
  <div class="traffic-status">
    <UAlert
      v-if="source === 'sample' && sampleReason === 'unreachable'"
      role="status"
      color="warning"
      variant="subtle"
      icon="i-lucide-radio-tower"
      title="OpenSky can’t be reached"
      :description="`${failure ?? 'No answer.'} Showing a bundled sample of aircraft instead: positions are illustrative, not live.`"
    />
    <p class="traffic-status__line">
      <UBadge
        :color="source === 'live' ? 'success' : 'neutral'"
        variant="subtle"
        :icon="source === 'live' ? 'i-lucide-radio' : 'i-lucide-archive'"
        :label="source === 'live' ? 'Live, OpenSky' : 'Sample'"
      />
      <span class="traffic-status__count">{{ plural(count) }}</span>
      <span v-if="takenAt" class="traffic-status__time">at {{ takenAt }}</span>
      <UIcon
        v-if="refreshing"
        name="i-lucide-loader-circle"
        class="traffic-status__spin"
        aria-label="Updating"
      />
    </p>
    <p v-if="source === 'sample' && sampleReason === 'forced'" class="traffic-status__note">
      The page was opened with <code>?sample=1</code>: OpenSky is not asked.
    </p>
    <USwitch
      v-if="canPoll()"
      :model-value="polling"
      :label="`Poll OpenSky every ${pollSeconds} seconds`"
      description="Off by default: anonymous OpenSky access is rate-limited."
      @update:model-value="emit('update:polling', $event)"
    />
  </div>
</template>

<style scoped>
.traffic-status {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}
.traffic-status__line {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  align-items: center;
}
.traffic-status__count {
  font-family: var(--font-mono);
}
.traffic-status__time,
.traffic-status__note {
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}
.traffic-status__spin {
  animation: traffic-status-spin 1s linear infinite;
}
@keyframes traffic-status-spin {
  to {
    transform: rotate(360deg);
  }
}
@media (prefers-reduced-motion: reduce) {
  .traffic-status__spin {
    animation: none;
  }
}
</style>
