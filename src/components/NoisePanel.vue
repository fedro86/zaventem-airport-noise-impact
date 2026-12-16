<script setup lang="ts">
import { CATEGORY_NOISE, DEFAULT_DB, GROUND_DB_OFFSET, RAMP, TYPE_NOISE } from '../lib/noise'

const gradient = `linear-gradient(to right, ${RAMP.slice(1).map(([t, r, g, b]) => `rgb(${r} ${g} ${b}) ${Math.round(t * 100)}%`).join(', ')})`
const categories = Object.entries(CATEGORY_NOISE).filter(([, c]) => c.db !== null)
const types = Object.entries(TYPE_NOISE)
</script>

<template>
  <section class="rounded-lg border border-default bg-elevated/60 p-3 text-sm">
    <h2 class="mb-2 text-xs font-semibold tracking-wider text-muted uppercase">
      Noise layer
    </h2>
    <div
      class="h-2.5 rounded-full"
      :style="{ background: gradient }"
      aria-hidden="true"
    />
    <div class="mt-1 flex justify-between text-xs text-dimmed">
      <span>fainter</span>
      <span>stronger</span>
    </div>
    <p class="mt-2 text-xs text-muted">
      <strong class="text-default">Relative field, not a regulatory noise contour.</strong>
      Each aircraft adds a Gaussian kernel at its position and along a short stretch of its track.
      The weight grows with its placeholder level and falls with altitude. Colours compare places on this map only;
      they are not L<sub>den</sub>, L<sub>night</sub> or any measured level.
    </p>

    <details class="mt-2">
      <summary class="cursor-pointer text-xs font-medium text-default">
        Placeholder levels (dB(A))
      </summary>
      <p class="mt-1 text-xs text-warning">
        These figures are placeholders chosen for illustration. They are not measurements.
      </p>
      <div class="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <table class="w-full text-xs">
          <caption class="mb-1 text-left text-dimmed">
            ADS-B emitter category
          </caption>
          <tbody>
            <tr
              v-for="[cat, c] in categories"
              :key="cat"
            >
              <td class="pr-2 font-mono text-dimmed">
                {{ cat }}
              </td>
              <td class="pr-2">
                {{ c.label }}
              </td>
              <td class="text-right font-mono">
                {{ c.db }}
              </td>
            </tr>
          </tbody>
        </table>
        <table class="w-full text-xs">
          <caption class="mb-1 text-left text-dimmed">
            ICAO type (sample data)
          </caption>
          <tbody>
            <tr
              v-for="[code, db] in types"
              :key="code"
            >
              <td class="pr-2 font-mono">
                {{ code }}
              </td>
              <td class="text-right font-mono">
                {{ db }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="mt-2 text-xs text-dimmed">
        Type code wins over category; unknown aircraft use {{ DEFAULT_DB }}. Gliders, balloons and ground
        vehicles are left out. Taxiing aircraft count {{ -GROUND_DB_OFFSET }} dB lower; parked ones are ignored.
        OpenSky live states carry no type code, so live data uses the category.
      </p>
    </details>
  </section>
</template>
