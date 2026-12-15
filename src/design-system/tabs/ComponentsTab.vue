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

    <h2 class="ds-section">Our components</h2>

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
.components-tab__inputs {
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
}
</style>
