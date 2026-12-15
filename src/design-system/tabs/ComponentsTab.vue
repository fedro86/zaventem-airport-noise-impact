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
import AppLogo from '@/components/AppLogo.vue'
import { appLogoSizes, mockLayers, mockAvatars, mockDropdownItems } from '../mocks/components'
import LayerStack from '@/components/LayerStack.vue'
import ContentTile from '@/components/ContentTile.vue'
import { contentTileSizes, contentTileStates } from '../mocks/components'
import PanelFrame from '@/components/PanelFrame.vue'
import WindCompass from '@/components/WindCompass.vue'
import NoiseMap from '@/components/NoiseMap.vue'
import {
  panelStatuses,
  windCompassSizes,
  windDirections,
  mockMapCenter,
  mockMapMarkers,
  mockMapSources,
} from '../mocks/components'
import { REFERENCE_EDGES } from '@/domain/regions'
// @scaffold:imports

const clicks = ref(0)
const text = ref('')
const filled = ref('Hello')
const on = ref(true)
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
      <h2>USkeleton</h2>
      <p class="ds-muted">Loading placeholders (PanelFrame's loading state).</p>
      <div class="ds-stack">
        <USkeleton class="h-8 w-48" />
        <USkeleton class="h-4 w-full" />
      </div>
    </section>

    <section class="ds-section">
      <h2>UAlert</h2>
      <p class="ds-muted">
        Error inside a panel (error, soft, with a retry action) and the sample-data notice (warning,
        subtle).
      </p>
      <div class="ds-stack">
        <UAlert
          color="error"
          variant="soft"
          icon="i-lucide-triangle-alert"
          title="Weather unavailable"
          description="No answer after 10 s."
          :actions="[{ label: 'Retry', color: 'error', variant: 'outline', size: 'xs' }]"
        />
        <UAlert
          color="warning"
          variant="subtle"
          icon="i-lucide-info"
          description="OpenSky could not be reached. Showing a bundled sample of aircraft instead."
        />
      </div>
    </section>

    <h2 class="ds-section">Our components</h2>

    <section class="ds-section">
      <h2>PanelFrame</h2>
      <p class="ds-muted">
        Every dashboard panel: a header (title, icon, actions) and one state out of
        <code>loading</code>, <code>error</code> (with retry), <code>empty</code> and
        <code>ready</code> (default slot), plus a footer.
      </p>
      <div class="ds-grid components-tab__panels">
        <PanelFrame
          v-for="status in panelStatuses"
          :key="status"
          :title="`Panel · ${status}`"
          icon="i-lucide-square"
          :status="status"
          error-message="HTTP 503 Service Unavailable"
          empty-message="Nothing in the window."
        >
          <template #actions
            ><UButton size="xs" variant="ghost" color="neutral">Action</UButton></template
          >
          <p>Ready content.</p>
          <template #footer>Footer note.</template>
        </PanelFrame>
      </div>
    </section>

    <section class="ds-section">
      <h2>WindCompass</h2>
      <p class="ds-muted">
        The needle's head points to where the wind comes from. North, south-west, east, then unknown
        (no needle); <code>lg</code> with cardinals, <code>sm</code> for forecast rows.
      </p>
      <div v-for="size in windCompassSizes" :key="size" class="ds-row">
        <WindCompass
          v-for="(deg, i) in windDirections"
          :key="i"
          :direction-deg="deg"
          :size="size"
        />
      </div>
    </section>

    <section class="ds-section">
      <h2>NoiseMap</h2>
      <p class="ds-muted">
        Leaflet on the Esri dark gray canvas, the dashed reference edges, the kernel density field
        and aircraft markers (hover for the tooltip). First: three mock aircraft. Second: no
        aircraft (map only).
      </p>
      <div class="ds-grid components-tab__maps">
        <div class="components-tab__map">
          <NoiseMap
            :center="mockMapCenter"
            :sources="mockMapSources"
            :markers="mockMapMarkers"
            :edges="REFERENCE_EDGES"
            :airport="mockMapCenter"
          />
        </div>
        <div class="components-tab__map">
          <NoiseMap
            :center="mockMapCenter"
            :zoom="10"
            :sources="[]"
            :markers="[]"
            :edges="REFERENCE_EDGES"
          />
        </div>
      </div>
    </section>

    <section class="ds-section">
      <h2>AppLogo</h2>
      <p class="ds-muted">
        Four tiles in the brand colors, the last one still outlined. With the wordmark in three
        sizes, then the mark alone (for tight spaces and favicons).
      </p>
      <div class="ds-row">
        <AppLogo v-for="size in appLogoSizes" :key="size" :size="size" />
        <AppLogo :wordmark="false" size="lg" />
      </div>
    </section>
    <section class="ds-section">
      <h2>LayerStack</h2>
      <p class="ds-muted">
        Slabs from bottom to top, one tone each. Point at a legend row (or tab to it) to lift its
        slab; the slabs settle on load unless reduced motion is on. Second copy: no animation.
      </p>
      <div class="ds-stack">
        <LayerStack :layers="mockLayers" />
        <LayerStack :layers="mockLayers.slice(0, 3)" :animated="false" />
      </div>
    </section>
    <section class="ds-section">
      <h2>ContentTile</h2>
      <p class="ds-muted">
        One tile of the mark, standing for one piece of content. Decorative (aria-hidden): say the
        state in words next to it. Sizes <code>sm</code>, <code>md</code>, <code>lg</code> and
        <code>fill</code> (square, as wide as its box).
      </p>
      <div class="ds-stack">
        <div v-for="size in contentTileSizes" :key="size" class="ds-row">
          <span v-for="t in contentTileStates" :key="t.state" class="components-tab__tile">
            <ContentTile :state="t.state" :size="size" />
            <small class="ds-muted">{{ size }} · {{ t.meaning }}</small>
          </span>
        </div>
      </div>
    </section>
    <!-- @scaffold:sections -->
  </div>
</template>

<style scoped>
.components-tab__tile {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}
.components-tab__label {
  min-width: 6rem;
}
.components-tab__menu {
  max-width: var(--size-sidebar);
}
.components-tab__panels {
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
}
.components-tab__maps {
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
}
.components-tab__map {
  height: 360px;
}
.components-tab__inputs {
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
}
</style>
