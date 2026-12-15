<script setup lang="ts">
import { computed } from 'vue'
import { CATEGORY_NOISE, DEFAULT_DB, TYPE_NOISE } from '../lib/noiseTable'
import { RAMP } from '../lib/kernel'
import PanelCard from './PanelCard.vue'

const gradient = computed(() => {
  const stops = RAMP.map(s => `rgba(${s.rgb.join(',')},${Math.max(s.alpha, 0.15)}) ${s.at * 100}%`)
  return `linear-gradient(to right, ${stops.join(', ')})`
})

const categories = CATEGORY_NOISE.filter(c => c.db !== null)
const types = Object.entries(TYPE_NOISE).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
</script>

<template>
  <PanelCard
    title="Noise field"
    icon="i-lucide-audio-waveform"
    state="ready"
  >
    <div
      class="h-2.5 rounded-full"
      :style="{ backgroundImage: gradient }"
      aria-hidden="true"
    />
    <div class="mt-1 flex justify-between text-[11px] text-muted">
      <span>fainter</span>
      <span>stronger (relative)</span>
    </div>
    <p
      class="mt-2 text-xs/5 text-muted"
      data-testid="noise-disclaimer"
    >
      A <strong class="text-toned">relative</strong> Gaussian kernel density of aircraft positions and short track stretches,
      weighted up by a placeholder dB(A) level and down by altitude.
      It is <strong class="text-toned">not a regulatory noise contour</strong> (Lden / Lnight) and not a measurement.
    </p>
    <details class="group mt-2 text-xs">
      <summary class="cursor-pointer text-toned select-none">
        Placeholder dB(A) table
      </summary>
      <p class="mt-1.5 text-muted">
        These levels are illustrative placeholders, <strong class="text-toned">not measurements</strong>.
        Type code wins over emitter category; otherwise {{ DEFAULT_DB }} dB(A). OpenSky live data carries
        no type code, so live aircraft use the category.
      </p>
      <div class="mt-2 grid max-h-64 grid-cols-1 gap-3 overflow-y-auto pr-1 sm:grid-cols-2">
        <table class="w-full">
          <caption class="mb-1 text-left text-muted">
            ADS-B category
          </caption>
          <tbody>
            <tr
              v-for="c in categories"
              :key="c.category"
              class="border-t border-default"
            >
              <td class="py-0.5 pr-2 text-muted">
                {{ c.category }} · {{ c.label }}
              </td>
              <td class="py-0.5 text-right text-highlighted tabular-nums">
                {{ c.db }}
              </td>
            </tr>
          </tbody>
        </table>
        <table class="w-full">
          <caption class="mb-1 text-left text-muted">
            ICAO type
          </caption>
          <tbody>
            <tr
              v-for="[code, db] in types"
              :key="code"
              class="border-t border-default"
            >
              <td class="py-0.5 pr-2 font-mono text-muted">
                {{ code }}
              </td>
              <td class="py-0.5 text-right text-highlighted tabular-nums">
                {{ db }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </details>
  </PanelCard>
</template>
