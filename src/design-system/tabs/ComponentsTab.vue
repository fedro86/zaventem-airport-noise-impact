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
import CaseSections from '../parts/CaseSections.vue'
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
      <h2>UCard + UCollapsible</h2>
      <p class="ds-muted">
        A floating panel card over the map that folds to its title, as the dashboard uses it: open
        by default (<code>default-open</code>) or folded.
      </p>
      <div class="ds-row">
        <UCard v-for="open in [true, false]" :key="String(open)" class="components-tab__fold-card">
          <UCollapsible :default-open="open">
            <UButton
              :label="open ? 'Open card' : 'Folded card'"
              color="neutral"
              variant="link"
              block
              trailing-icon="i-lucide-chevron-down"
              class="components-tab__fold"
            />
            <template #content>
              <p class="ds-muted">The card's content, shown while it is open.</p>
            </template>
          </UCollapsible>
        </UCard>
      </div>
    </section>

    <section class="ds-section">
      <h2>UPopover</h2>
      <p class="ds-muted">
        Opens the map legend from a button on a phone, where the legend itself would hide the map.
      </p>
      <UPopover :content="{ side: 'top', align: 'start' }">
        <UButton icon="i-lucide-info" label="Legend" color="neutral" variant="outline" size="sm" />
        <template #content>
          <p class="components-tab__popover">The popover's content.</p>
        </template>
      </UPopover>
    </section>

    <section class="ds-section">
      <h2>UProgress</h2>
      <p class="ds-muted">
        Without a value it runs on its own: PanelState lays it, <code>size="2xs"</code>
        <code>color="neutral"</code>, over content that is refreshing. With a value, a measured
        step.
      </p>
      <div class="ds-stack">
        <UProgress size="2xs" color="neutral" aria-label="Refreshing" />
        <UProgress :model-value="60" aria-label="Upload, 60 percent" />
      </div>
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

    <!-- Sections from src/design-system/cases/components/ (npm run new -- component <Name>). -->
    <CaseSections layer="components" />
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
.components-tab__fold-card {
  width: var(--size-panel);
}
.components-tab__fold {
  justify-content: space-between;
  padding: 0;
  font-weight: var(--weight-medium);
}
.components-tab__popover {
  margin: 0;
  padding: var(--space-3);
}
</style>
