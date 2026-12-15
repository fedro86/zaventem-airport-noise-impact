<script setup lang="ts">
import { ref } from 'vue'
import {
  EMITTER_CATEGORY_NOISE_TABLE,
  ICAO_TYPE_NOISE_TABLE,
  NOISE_TABLE_DISCLAIMER
} from '../domain/noiseTable'

const activeTab = ref<'icao' | 'emitter'>('icao')
</script>

<template>
  <section
    class="rounded-xl bg-muted border border-default p-3.5 space-y-3"
    aria-label="Placeholder decibel reference table"
    data-testid="noise-table-panel"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h2 class="text-xs font-semibold uppercase tracking-wider text-highlighted">
          Placeholder dB(A) Table
        </h2>
        <p class="text-[11px] text-dimmed">
          Used for relative kernel weighting
        </p>
      </div>

      <div class="inline-flex rounded-md bg-elevated p-0.5 border border-default">
        <button
          type="button"
          class="px-2 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer"
          :class="
            activeTab === 'icao'
              ? 'bg-accented text-highlighted'
              : 'text-muted hover:text-toned'
          "
          data-testid="table-tab-icao"
          @click="activeTab = 'icao'"
        >
          ICAO Types
        </button>
        <button
          type="button"
          class="px-2 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer"
          :class="
            activeTab === 'emitter'
              ? 'bg-accented text-highlighted'
              : 'text-muted hover:text-toned'
          "
          data-testid="table-tab-emitter"
          @click="activeTab = 'emitter'"
        >
          ADS-B Cat.
        </button>
      </div>
    </div>

    <div
      class="rounded-md bg-warning/10 border border-warning/30 px-2.5 py-1.5 text-[11px] text-warning leading-snug"
      data-testid="noise-table-disclaimer"
    >
      {{ NOISE_TABLE_DISCLAIMER }}
    </div>

    <div class="max-h-[220px] overflow-y-auto rounded-lg border border-default bg-elevated">
      <table
        v-if="activeTab === 'icao'"
        class="w-full text-left border-collapse text-[11px]"
      >
        <thead class="sticky top-0 bg-default text-dimmed border-b border-default">
          <tr>
            <th class="px-2.5 py-1.5 font-mono font-medium">
              Code
            </th>
            <th class="px-2.5 py-1.5 font-medium">
              Aircraft
            </th>
            <th class="px-2.5 py-1.5 font-mono font-medium text-right">
              Placeholder
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-muted">
          <tr
            v-for="row in ICAO_TYPE_NOISE_TABLE"
            :key="row.code"
          >
            <td class="px-2.5 py-1.5 font-mono font-semibold text-highlighted">
              {{ row.code }}
            </td>
            <td class="px-2.5 py-1.5 text-muted">
              {{ row.label }}
            </td>
            <td class="px-2.5 py-1.5 font-mono text-right text-warning">
              {{ row.placeholderDbA }} dB(A)
            </td>
          </tr>
        </tbody>
      </table>

      <table
        v-else
        class="w-full text-left border-collapse text-[11px]"
      >
        <thead class="sticky top-0 bg-default text-dimmed border-b border-default">
          <tr>
            <th class="px-2.5 py-1.5 font-mono font-medium">
              Cat
            </th>
            <th class="px-2.5 py-1.5 font-medium">
              ADS-B Emitter Class
            </th>
            <th class="px-2.5 py-1.5 font-mono font-medium text-right">
              Placeholder
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-muted">
          <tr
            v-for="row in EMITTER_CATEGORY_NOISE_TABLE"
            :key="row.category"
          >
            <td class="px-2.5 py-1.5 font-mono font-semibold text-highlighted">
              {{ row.category }}
            </td>
            <td class="px-2.5 py-1.5 text-muted">
              {{ row.label }}
            </td>
            <td class="px-2.5 py-1.5 font-mono text-right text-warning">
              {{ row.placeholderDbA }} dB(A)
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
