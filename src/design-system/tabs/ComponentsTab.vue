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
import NoiseMap from '@/components/NoiseMap.vue'
import { mockAircraft, mockMapAircraft } from '../mocks/components'
import WindCompass from '@/components/WindCompass.vue'
import { mockCompass } from '../mocks/components'
import RunwayDiagram from '@/components/RunwayDiagram.vue'
import { mockRunways } from '../mocks/components'
import { AIRPORT, MAP_CENTER, REFERENCE_AREAS } from '@/domain/geography'
import { noiseSources } from '@/domain/noiseField'
// @scaffold:imports

const clicks = ref(0)
const text = ref('')
const filled = ref('Hello')
const on = ref(true)
const mockSources = noiseSources(mockAircraft)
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
      <h2>UAlert</h2>
      <p class="ds-muted">
        A callout, here as PanelState shows a failed load: <code>color="error"</code>
        <code>variant="subtle"</code>, a retry in <code>actions</code>.
      </p>
      <UAlert
        color="error"
        variant="subtle"
        icon="i-lucide-triangle-alert"
        title="Can’t reach the server"
        description="Check your connection and try again."
        :actions="[
          { label: 'Try again', icon: 'i-lucide-rotate-cw', color: 'neutral', variant: 'outline' },
        ]"
      />
      <UAlert color="warning" variant="subtle" icon="i-lucide-info" title="Warning, no actions" />
    </section>

    <section class="ds-section">
      <h2>UEmpty</h2>
      <p class="ds-muted">
        Nothing to show, with an optional action; <code>loading</code> swaps the icon for a spinner
        without moving the layout (PanelState's loading and empty states).
      </p>
      <div class="ds-row">
        <UEmpty
          icon="i-lucide-inbox"
          title="No pages yet"
          description="Pages you create show up here."
          :actions="[{ label: 'Create a page', color: 'neutral', variant: 'outline' }]"
        />
        <UEmpty variant="naked" loading icon="i-lucide-inbox" title="Loading pages" />
      </div>
    </section>

    <section class="ds-section">
      <h2>UNavigationMenu</h2>
      <p class="ds-muted">As in AppNav: plain links, one active; vertical or horizontal.</p>
      <UNavigationMenu :items="mockMenu" orientation="vertical" class="components-tab__menu" />
      <UNavigationMenu :items="mockMenu" orientation="horizontal" />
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

    <h2 class="ds-section">Our components</h2>

    <section class="ds-section">
      <h2>NoiseMap</h2>
      <p class="ds-muted">
        Leaflet on the Esri dark gray canvas: the relative noise field (kernels from
        <code>noiseSources</code>), the dashed reference edges, EBBR and the aircraft (hover for the
        tooltip). Left: four mock aircraft. Right: no aircraft and no tiles (the quiet state, and
        what the map looks like offline).
      </p>
      <div class="ds-row">
        <div class="components-tab__map">
          <NoiseMap
            :center="MAP_CENTER"
            :zoom="11"
            :airport="AIRPORT"
            :areas="REFERENCE_AREAS"
            :sources="mockSources"
            :aircraft="mockMapAircraft"
          />
        </div>
        <div class="components-tab__map">
          <NoiseMap
            :center="MAP_CENTER"
            :zoom="10"
            :airport="AIRPORT"
            :areas="REFERENCE_AREAS"
            :sources="[]"
            :aircraft="[]"
            :tiles="false"
          />
        </div>
      </div>
    </section>
    <section class="ds-section">
      <h2>WindCompass</h2>
      <p class="ds-muted">
        The needle points to where the wind comes from. Sizes <code>md</code> and
        <code>sm</code> (forecast rows); no direction draws a dot.
      </p>
      <div class="ds-row">
        <WindCompass
          v-for="c in mockCompass"
          :key="String(c.directionDeg)"
          :direction-deg="c.directionDeg"
          :label="c.label"
        />
        <WindCompass
          v-for="c in mockCompass"
          :key="`sm-${c.directionDeg}`"
          size="sm"
          :direction-deg="c.directionDeg"
          :label="c.label"
        />
      </div>
    </section>
    <section class="ds-section">
      <h2>RunwayDiagram</h2>
      <p class="ds-muted">
        EBBR's runways, true to direction, not to scale: the hinted runway in the accent with its
        departure arrow; <code>null</code> draws them alike.
      </p>
      <div class="ds-row">
        <div v-for="r in mockRunways" :key="String(r)" class="components-tab__runway">
          <RunwayDiagram :active="r" :label="`Runway ${r ?? 'none'} hinted`" />
          <span class="ds-label">{{ r ?? 'none' }}</span>
        </div>
      </div>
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
.components-tab__map {
  width: 100%;
  max-width: 28rem;
  height: 18rem;
}
.components-tab__runway {
  width: 10rem;
}
</style>
