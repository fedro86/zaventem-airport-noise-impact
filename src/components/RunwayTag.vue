<script setup lang="ts">
import type { RunwayHint } from '../lib/weather'

defineProps<{ hint: RunwayHint | null }>()
</script>

<template>
  <span
    v-if="hint"
    class="inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[11px] font-semibold"
    :class="hint.runway === '25' ? 'border-warning/50 text-warning' : 'border-info/50 text-info'"
    :title="`${hint.area}. ${hint.reason}`"
    data-testid="runway-tag"
  >{{ hint.tag }}</span>
  <span
    v-else
    class="text-xs text-dimmed"
  >RWY —</span>
</template>
