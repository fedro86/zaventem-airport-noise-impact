<script setup lang="ts">
import { computed, ref } from 'vue'
import SearchBar from '@/patterns/SearchBar.vue'
import AppNav from '@/patterns/AppNav.vue'
import { mockSearchCorpus, mockNavItems } from '../mocks/patterns'
import ThemePicker from '@/patterns/ThemePicker.vue'
import { mockThemeChoices } from '../mocks/patterns'
import type { ThemeChoice } from '@/patterns/ThemePicker.vue'
import PanelState, { type PanelStateValue } from '@/patterns/PanelState.vue'
import { mockPanelState } from '../mocks/patterns'
// @scaffold:imports

const query = ref('')
const submitted = ref('')
const log = ref<string[]>([])
const themeChoice = ref<ThemeChoice>('light')
const panelStates: PanelStateValue[] = ['loading', 'error', 'empty', 'ready']
const panelState = ref<PanelStateValue>('loading')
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
        <UEmpty
          v-else
          variant="naked"
          icon="i-lucide-search-x"
          title="No matches"
          :description="`Nothing matches “${submitted}”.`"
          :actions="[{ label: 'Reset', color: 'neutral', variant: 'outline', onClick: onAction }]"
        />
      </div>
      <h3>Disabled</h3>
      <div class="ds-card">
        <SearchBar model-value="locked" disabled />
      </div>
    </section>

    <section class="ds-section">
      <h2>AppNav</h2>
      <p class="ds-muted">
        Plain links + <code>navigate</code> event; the view wires the router. Active item has
        <code>aria-current="page"</code>. Cmd/Ctrl-click keeps the browser default.
        <code>orientation="horizontal"</code> puts it in a header (frame "canvas").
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
      <div class="ds-card nav-card">
        <span class="ds-label">horizontal</span>
        <AppNav
          :items="navItems"
          label="Board demo, horizontal"
          orientation="horizontal"
          @navigate="onNavigate"
        />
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
    <section class="ds-section">
      <h2>PanelState</h2>
      <p class="ds-muted">
        The four states of anything that loads, driven by <code>useLoad().state</code>. Loading and
        empty sit on UEmpty (no layout jump between them); the error is a UAlert with
        <code>retry</code>, hidden when <code>:retryable="false"</code>. Empty can emit
        <code>action</code>. Each state has a slot to replace its default look.
      </p>
      <div class="ds-row">
        <UButton
          v-for="state in panelStates"
          :key="state"
          size="sm"
          :color="state === panelState ? 'primary' : 'neutral'"
          :variant="state === panelState ? 'solid' : 'outline'"
          @click="panelState = state"
        >
          {{ state }}
        </UButton>
      </div>
      <div class="ds-card">
        <PanelState
          :state="panelState"
          v-bind="mockPanelState"
          @retry="log.unshift('PanelState retry()')"
          @action="log.unshift('PanelState action()')"
        >
          <ul class="results">
            <li v-for="row in mockSearchCorpus.slice(0, 3)" :key="row">{{ row }}</li>
          </ul>
        </PanelState>
      </div>
      <h3>Error that a retry can't fix</h3>
      <div class="ds-card">
        <PanelState
          state="error"
          error-title="Unexpected data"
          error-description="The server’s answer could not be read."
          :retryable="false"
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
