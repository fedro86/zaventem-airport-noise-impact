<script setup lang="ts">
/**
 * COMPONENTS — Nuxt UI, themed by our tokens (src/foundations/nuxt-ui.css), plus our own
 * components from src/components/. Look up a component's API with the nuxt-ui MCP server.
 */
import { ref } from 'vue'
import {
  badgeVariants,
  buttonSizes,
  buttonVariants,
  colors,
  mockMenu,
  mockTableColumns,
  mockTableRows,
} from '../mocks/components'
import { mockAvatars, mockDropdownItems } from '../mocks/components'
import WindCompass from '@/components/WindCompass.vue'
import { mockWindCompassSamples } from '../mocks/components'
import NoiseLegend from '@/components/NoiseLegend.vue'
import { noiseLegendVariants } from '../mocks/components'
import NoiseMap from '@/components/NoiseMap.vue'
import { mockMapAircraft } from '../mocks/components'
// @scaffold:imports

const clicks = ref(0)
const text = ref('')
const filled = ref('Hello')
const on = ref(true)
const selectedAircraft = ref<string | null>(mockMapAircraft[0]?.icao24 ?? null)
</script>

<template>
  <div>
    <p class="ds-muted">
      Nuxt UI components with our colors. Use them directly, as in the Nuxt UI docs:
      <code>&lt;UButton color="accent" variant="soft"&gt;</code>. Hover and focus are live (tab to
      focus). Clicks: {{ clicks }}
    </p>

    <section class="ds-section">
      <h2>UButton</h2>
      <h3>color × variant</h3>
      <div class="ds-stack">
        <div v-for="color in colors" :key="color" class="ds-row">
          <span class="ds-label components-tab__label">{{ color }}</span>
          <UButton
            v-for="variant in buttonVariants"
            :key="variant"
            :color="color"
            :variant="variant"
            @click="clicks++"
          >
            {{ variant }}
          </UButton>
        </div>
      </div>
      <h3>size and states</h3>
      <div class="ds-row">
        <UButton v-for="size in buttonSizes" :key="size" :size="size">{{ size }}</UButton>
        <UButton disabled>disabled</UButton>
        <UButton loading>loading</UButton>
      </div>
    </section>

    <section class="ds-section">
      <h2>UBadge</h2>
      <div class="ds-stack">
        <div v-for="variant in badgeVariants" :key="variant" class="ds-row">
          <span class="ds-label components-tab__label">{{ variant }}</span>
          <UBadge v-for="color in colors" :key="color" :color="color" :variant="variant">
            {{ color }}
          </UBadge>
        </div>
      </div>
    </section>

    <section class="ds-section">
      <h2>UFormField + UInput</h2>
      <div class="ds-grid components-tab__inputs">
        <UFormField label="Default">
          <UInput v-model="text" placeholder="Type something…" class="w-full" />
        </UFormField>
        <UFormField label="Filled" help="Help text under the field.">
          <UInput v-model="filled" class="w-full" />
        </UFormField>
        <UFormField label="Disabled">
          <UInput model-value="" placeholder="Not editable" disabled class="w-full" />
        </UFormField>
        <UFormField label="Error" error="Enter a valid email">
          <UInput model-value="bad@" class="w-full" />
        </UFormField>
      </div>
    </section>

    <section class="ds-section">
      <h2>USwitch</h2>
      <div class="ds-row">
        <USwitch v-model="on" :label="on ? 'On' : 'Off'" />
        <USwitch :model-value="true" color="secondary" label="Secondary" />
        <USwitch :model-value="false" disabled label="Disabled" />
      </div>
    </section>

    <section class="ds-section">
      <h2>UNavigationMenu</h2>
      <p class="ds-muted">Vertical, as in AppNav: plain links, one active.</p>
      <UNavigationMenu :items="mockMenu" orientation="vertical" class="components-tab__menu" />
    </section>

    <section class="ds-section">
      <h2>UTable</h2>
      <p class="ds-muted">With a badge cell, and loading and empty states.</p>
      <UTable :data="mockTableRows" :columns="mockTableColumns">
        <template #status-cell="{ row }">
          <UBadge :color="row.original.color" variant="soft">{{ row.original.status }}</UBadge>
        </template>
      </UTable>
      <div class="ds-grid components-tab__inputs">
        <UTable :data="[]" :columns="mockTableColumns" loading />
        <UTable :data="[]" :columns="mockTableColumns" empty="No rows" />
      </div>
    </section>

    <section class="ds-section">
      <h2>UAvatar</h2>
      <p class="ds-muted">
        Initials from <code>alt</code> when there is no picture, in three sizes.
      </p>
      <div class="ds-row">
        <UAvatar v-for="a in mockAvatars" :key="a.alt" :alt="a.alt" :size="a.size" />
        <UAvatar icon="i-lucide-user" size="md" />
      </div>
    </section>

    <section class="ds-section">
      <h2>UDropdownMenu</h2>
      <p class="ds-muted">Grouped items, a disabled one and a destructive one. Click to open.</p>
      <div class="ds-row">
        <UDropdownMenu :items="mockDropdownItems">
          <UButton color="neutral" variant="outline" icon="i-lucide-ellipsis">Actions</UButton>
        </UDropdownMenu>
      </div>
    </section>

    <section class="ds-section">
      <h2>UIcon</h2>
      <p class="ds-muted">Lucide icons by name (<code>i-lucide-*</code>), bundled at build time.</p>
      <div class="ds-row">
        <UIcon name="i-lucide-house" />
        <UIcon name="i-lucide-settings" />
        <UIcon name="i-lucide-chevrons-up-down" />
      </div>
    </section>

    <section class="ds-section">
      <h2>UAlert</h2>
      <p class="ds-muted">Inline status and fallback notices, soft variant across tones.</p>
      <div class="ds-stack">
        <UAlert
          color="warning"
          variant="soft"
          icon="i-lucide-wifi-off"
          title="OpenSky unreachable — showing sample"
          description="Request timed out; bundled Brussels Airport tracks are displayed instead."
        />
        <UAlert
          color="error"
          variant="soft"
          icon="i-lucide-cloud-off"
          title="Weather unavailable"
          description="Open-Meteo returned HTTP 503."
        />
      </div>
    </section>

    <section class="ds-section">
      <h2>USkeleton</h2>
      <p class="ds-muted">Loading placeholders used in weather and traffic panels.</p>
      <div class="ds-row">
        <USkeleton class="h-12 w-12 rounded-full" />
        <div class="ds-stack">
          <USkeleton class="h-4 w-44" />
          <USkeleton class="h-4 w-32" />
        </div>
      </div>
    </section>

    <h2 class="ds-section">Our components</h2>

    <section class="ds-section">
      <h2>WindCompass</h2>
      <p class="ds-muted">
        SVG wind rose over EBBR runway axes (25/07 and 01/19); the needle points to where the wind
        is coming from.
      </p>
      <div class="ds-row">
        <div v-for="sample in mockWindCompassSamples" :key="sample.label" class="ds-card">
          <WindCompass
            :direction-deg="sample.directionDeg"
            :speed-kt="sample.speedKt"
            :active-runway-group="sample.activeRunwayGroup"
            :size="sample.size"
          />
          <p class="ds-label">{{ sample.label }}</p>
        </div>
      </div>
    </section>

    <section class="ds-section">
      <h2>NoiseLegend</h2>
      <p class="ds-muted">
        Relative Gaussian kernel density ramp (pale amber to dark red) and dashed reference edges.
      </p>
      <div class="ds-row">
        <NoiseLegend v-for="variant in noiseLegendVariants" :key="variant" :variant="variant" />
        <NoiseLegend variant="floating" compact />
      </div>
    </section>

    <section class="ds-section">
      <h2>NoiseMap</h2>
      <p class="ds-muted">
        Leaflet Esri Dark Gray Canvas centred on EBBR with faint dashed boundaries, runway vectors
        and Gaussian kernel density overlay. Selected: <code>{{ selectedAircraft ?? 'none' }}</code>
      </p>
      <NoiseMap
        :aircraft="mockMapAircraft"
        active-runway-group="25"
        :selected-icao24="selectedAircraft"
        variant="preview"
        @select-aircraft="selectedAircraft = $event"
      />
    </section>
    <!-- @scaffold:sections -->
  </div>
</template>

<style scoped>
.components-tab__label {
  min-width: 6rem;
}
.components-tab__menu {
  max-width: var(--size-sidebar);
}
.components-tab__inputs {
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
}
</style>
