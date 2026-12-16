<script setup lang="ts">
/**
 * Board helper: one palette scale as a strip of swatches. Each swatch shows its step, its hex and
 * an "Aa" sample in the more readable label color (white or the darkest neutral) with the ratio,
 * so you can see at a glance which steps take light or dark text.
 */
import { nextTick, onMounted, ref, watch } from 'vue'
import { contrast, isHex } from '../setup/color'

const props = defineProps<{
  name: string
  tokens: string[]
  /** Bump to re-read the resolved values (e.g. after a live preview changed them). */
  version?: number
}>()

interface Swatch {
  token: string
  step: string
  hex: string
  ink: string
  ratio: number
}

const swatches = ref<Swatch[]>([])
const root = ref<HTMLElement | null>(null)

function read() {
  if (!root.value) return
  const style = getComputedStyle(root.value)
  const value = (token: string) => style.getPropertyValue(token).trim()
  const darkest = value('--color-neutral-950')
  swatches.value = props.tokens.map((token) => {
    const hex = value(token)
    const step = token.split('-').at(-1) ?? ''
    if (!isHex(hex) || !isHex(darkest)) return { token, step, hex, ink: 'inherit', ratio: 0 }
    const onWhite = contrast(hex, '#ffffff')
    const onDark = contrast(hex, darkest)
    return onWhite >= onDark
      ? { token, step, hex, ink: '#ffffff', ratio: onWhite }
      : { token, step, hex, ink: darkest, ratio: onDark }
  })
}

onMounted(read)
watch(
  () => props.version,
  () => void nextTick(read),
)
</script>

<template>
  <div ref="root" class="palette-row">
    <span class="ds-label palette-row__name">{{ name }}</span>
    <div class="palette-row__strip">
      <div
        v-for="s in swatches"
        :key="s.token"
        class="palette-row__swatch"
        :style="{ background: `var(${s.token})`, color: s.ink }"
        :title="`${s.token}: ${s.hex}`"
      >
        <span class="palette-row__aa">Aa</span>
        <span class="palette-row__meta">{{ s.step }}</span>
        <span class="palette-row__meta">{{ s.hex }}</span>
        <span v-if="s.ratio" class="palette-row__meta">{{ s.ratio.toFixed(1) }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.palette-row {
  display: grid;
  grid-template-columns: 6rem 1fr;
  align-items: center;
  gap: var(--space-3);
  margin-bottom: var(--space-2);
}
.palette-row__strip {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  border-radius: var(--radius-md);
  overflow: hidden;
  border: 1px solid var(--color-border);
}
.palette-row__swatch {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
  padding: var(--space-2) var(--space-1);
  font-family: var(--font-mono);
}
.palette-row__aa {
  font-family: var(--font-sans);
  font-size: var(--text-md);
  font-weight: var(--weight-bold);
}
.palette-row__meta {
  font-size: var(--text-xs);
  line-height: 1.2;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
