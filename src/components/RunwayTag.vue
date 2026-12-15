<script setup lang="ts">
import { computed } from 'vue'
import type { RunwayHint } from '../lib/runway'

const props = defineProps<{ hint: RunwayHint | null, detailed?: boolean }>()

const color = computed(() => {
  switch (props.hint?.runway) {
    case '25': return 'info' as const
    case '07': return 'warning' as const
    case '01':
    case '19': return 'secondary' as const
    default: return 'neutral' as const
  }
})
</script>

<template>
  <div
    class="min-w-0"
    data-testid="runway-tag"
  >
    <UBadge
      :color="color"
      variant="subtle"
      size="sm"
      :label="hint ? hint.tag : 'RWY ?'"
      :title="hint ? `${hint.area}. ${hint.reason}.` : 'Not enough wind data for a runway hint'"
    />
    <p
      v-if="detailed && hint"
      class="mt-1 text-xs text-muted"
    >
      {{ hint.area }} · {{ hint.reason }}
    </p>
  </div>
</template>
