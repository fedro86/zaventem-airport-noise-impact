<script setup lang="ts">
import { computed, ref } from 'vue'
import SearchBar from '@/patterns/SearchBar.vue'
import EmptyState from '@/patterns/EmptyState.vue'
import AppNav from '@/patterns/AppNav.vue'
import { mockSearchCorpus, mockNavItems } from '../mocks/patterns'
import UserMenu from '@/patterns/UserMenu.vue'
import { mockUser, mockUserActions } from '../mocks/patterns'
import ContentMosaic from '@/patterns/ContentMosaic.vue'
import { mockMosaicItems } from '../mocks/patterns'
import type { MosaicStatus } from '@/patterns/ContentMosaic.vue'
import ThemePicker from '@/patterns/ThemePicker.vue'
import { mockThemeChoices } from '../mocks/patterns'
import type { ThemeChoice } from '@/patterns/ThemePicker.vue'
// @scaffold:imports

const query = ref('')
const submitted = ref('')
const log = ref<string[]>([])
const mosaicFilter = ref<MosaicStatus | null>(null)
const themeChoice = ref<ThemeChoice>('light')
const activeNav = ref(mockNavItems[0]?.id ?? '')
const navItems = computed(() =>
  mockNavItems.map((item) => ({ ...item, active: item.id === activeNav.value })),
)

function onNavigate(id: string) {
  activeNav.value = id
  log.value.unshift(`navigate("${id}")`)
}

const results = computed(() =>
  mockSearchCorpus.filter((entry) => entry.toLowerCase().includes(submitted.value.toLowerCase())),
)

function onSearch(q: string) {
  submitted.value = q
  log.value.unshift(`search("${q}")`)
}
function onClear() {
  submitted.value = ''
  log.value.unshift('clear()')
}
function onAction() {
  log.value.unshift('action()')
  query.value = ''
  submitted.value = ''
}
</script>

<template>
  <div>
    <section class="ds-section">
      <h2>SearchBar</h2>
      <p class="ds-muted">UInput + UButton. Emits <code>search</code> and <code>clear</code>.</p>
      <div class="ds-card">
        <SearchBar
          v-model="query"
          placeholder="Try “pricing” or “zzz”"
          @search="onSearch"
          @clear="onClear"
        />
        <ul v-if="results.length" class="results">
          <li v-for="r in results" :key="r">{{ r }}</li>
        </ul>
        <EmptyState
          v-else
          title="No matches"
          :description="`Nothing matches “${submitted}”.`"
          action-label="Reset"
          @action="onAction"
        />
      </div>
      <h3>Disabled</h3>
      <div class="ds-card">
        <SearchBar model-value="locked" disabled />
      </div>
    </section>

    <section class="ds-section">
      <h2>EmptyState</h2>
      <div class="ds-grid empty-grid">
        <EmptyState title="Title only" />
        <EmptyState title="With description" description="Explain why there is nothing here." />
        <EmptyState
          title="With action"
          description="Offer a way forward."
          action-label="Create item"
          @action="log.unshift('EmptyState action()')"
        />
      </div>
    </section>

    <section class="ds-section">
      <h2>AppNav</h2>
      <p class="ds-muted">
        Plain links + <code>navigate</code> event; the view wires the router. Active item has
        <code>aria-current="page"</code>. Cmd/Ctrl-click keeps the browser default.
      </p>
      <div class="ds-grid nav-grid">
        <div class="ds-card nav-card">
          <span class="ds-label">interactive</span>
          <AppNav :items="navItems" label="Board demo" @navigate="onNavigate" />
        </div>
        <div class="ds-card nav-card">
          <span class="ds-label">no active item</span>
          <AppNav :items="mockNavItems" label="Board demo, inactive" />
        </div>
      </div>
    </section>

    <section class="ds-section">
      <h2>UserMenu</h2>
      <p class="ds-muted">
        Avatar button (initials without a picture) opening the account menu: name and email, then
        grouped actions, destructive ones in the error color. Emits <code>select(id)</code>. First:
        avatar only, for top bars. Second: <code>show-name</code>, name and switcher chevron, for an
        account block in a sidebar.
      </p>
      <div class="ds-row">
        <UserMenu
          :user="mockUser"
          :actions="mockUserActions"
          @select="(id) => log.unshift(`select(&quot;${id}&quot;)`)"
        />
        <UserMenu
          :user="{ ...mockUser, name: 'Grace Hopper' }"
          :actions="mockUserActions"
          show-name
          @select="(id) => log.unshift(`select(&quot;${id}&quot;)`)"
        />
      </div>
    </section>
    <section class="ds-section">
      <h2>ContentMosaic</h2>
      <p class="ds-muted">
        Every piece of content as a tile of the mark (live, then draft, then archived), in rows of
        six. Pointing at a tile names it; the legend counts each status and filters by it
        (<code>v-model:filter</code>, now <code>{{ mosaicFilter ?? 'null' }}</code>; other tiles
        dim). Choosing a tile emits <code>open(id)</code>. Second: filtered on drafts. Third: empty.
      </p>
      <div class="ds-stack">
        <ContentMosaic
          v-model:filter="mosaicFilter"
          :items="mockMosaicItems"
          @open="(id) => log.unshift(`open(&quot;${id}&quot;)`)"
        />
        <ContentMosaic :items="mockMosaicItems" filter="draft" />
        <ContentMosaic :items="[]" />
      </div>
    </section>
    <section class="ds-section">
      <h2>ThemePicker</h2>
      <p class="ds-muted">
        Light or dark, chosen by looking: each option is a miniature of the app painted with that
        theme's tokens (<code>data-theme</code> on the miniature), whatever the board's theme. A
        native radio group (arrows, Space). <code>v-model</code>, now
        <code>{{ themeChoice }}</code>. Then each value selected.
      </p>
      <div class="ds-stack">
        <ThemePicker v-model="themeChoice" name="ds-theme" />
        <ThemePicker
          v-for="choice in mockThemeChoices"
          :key="choice"
          :model-value="choice"
          :name="`ds-theme-${choice}`"
        />
      </div>
    </section>
    <!-- @scaffold:sections -->

    <section class="ds-section">
      <h3>Event log</h3>
      <p v-if="!log.length" class="ds-event-log">Interact with a pattern to see emitted events.</p>
      <div v-for="(entry, i) in log.slice(0, 8)" :key="i" class="ds-event-log">{{ entry }}</div>
    </section>
  </div>
</template>

<style scoped>
.results {
  margin: var(--space-3) 0 0;
  padding-left: var(--space-6);
}
.empty-grid {
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
}
.nav-grid {
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
}
.nav-card {
  background: var(--color-surface);
}
</style>
