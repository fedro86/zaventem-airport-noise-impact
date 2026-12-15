<script setup lang="ts">
import { computed, ref } from 'vue'
import SearchBar from '@/patterns/SearchBar.vue'
import EmptyState from '@/patterns/EmptyState.vue'
import AppNav from '@/patterns/AppNav.vue'
import { mockSearchCorpus, mockNavItems } from '../mocks/patterns'
import ThemePicker from '@/patterns/ThemePicker.vue'
import { mockThemeChoices } from '../mocks/patterns'
import type { ThemeChoice } from '@/patterns/ThemePicker.vue'
import WindPanel from '@/patterns/WindPanel.vue'
import { mockWindPanel } from '../mocks/patterns'
import TrafficPanel from '@/patterns/TrafficPanel.vue'
import { mockTrafficPanel } from '../mocks/patterns'
// @scaffold:imports

const query = ref('')
const submitted = ref('')
const log = ref<string[]>([])
const themeChoice = ref<ThemeChoice>('light')
const pollingDemo = ref(false)
const selectedDemoAircraft = ref<string | null>(mockTrafficPanel.aircraft[0]?.icao24 ?? null)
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
      <h2>WindPanel</h2>
      <p class="ds-muted">
        EBBR current wind, compass, wind-only runway hint and next 3 local forecast days across
        ready, loading, error and empty states. Emits <code>refresh</code>.
      </p>
      <div class="ds-grid panel-grid">
        <div class="ds-card panel-card">
          <span class="ds-label">ready</span>
          <WindPanel
            status="ready"
            :weather="mockWindPanel"
            @refresh="log.unshift('WindPanel refresh()')"
          />
        </div>
        <div class="ds-card panel-card">
          <span class="ds-label">loading</span>
          <WindPanel status="loading" :weather="null" />
        </div>
        <div class="ds-card panel-card">
          <span class="ds-label">error</span>
          <WindPanel
            status="error"
            :weather="null"
            error-message="Open-Meteo responded with HTTP 503."
            @refresh="log.unshift('WindPanel retry()')"
          />
        </div>
        <div class="ds-card panel-card">
          <span class="ds-label">empty</span>
          <WindPanel
            status="empty"
            :weather="null"
            @refresh="log.unshift('WindPanel empty refresh()')"
          />
        </div>
      </div>
    </section>

    <section class="ds-section">
      <h2>TrafficPanel</h2>
      <p class="ds-muted">
        OpenSky / sample aircraft list, opt-in 30s polling, fallback alert and placeholder dB(A)
        table across ready, fallback, loading and empty states.
      </p>
      <div class="ds-grid panel-grid">
        <div class="ds-card panel-card">
          <span class="ds-label">ready (live / interactive)</span>
          <TrafficPanel
            status="ready"
            source="live"
            :aircraft="mockTrafficPanel.aircraft"
            :selected-icao24="selectedDemoAircraft"
            :polling-enabled="pollingDemo"
            :last-updated="mockTrafficPanel.lastUpdated"
            @toggle-polling="
              (v) => {
                pollingDemo = v
                log.unshift(`TrafficPanel togglePolling(${v})`)
              }
            "
            @fetch-live="log.unshift('TrafficPanel fetchLive()')"
            @use-sample="log.unshift('TrafficPanel useSample()')"
            @select-aircraft="
              (id) => {
                selectedDemoAircraft = id
                log.unshift(`TrafficPanel selectAircraft(${id})`)
              }
            "
          />
        </div>
        <div class="ds-card panel-card">
          <span class="ds-label">sample fallback on OpenSky error</span>
          <TrafficPanel
            status="ready"
            source="sample"
            :aircraft="mockTrafficPanel.aircraft"
            :polling-enabled="false"
            error-message="OpenSky rate limit reached (HTTP 429)."
            @fetch-live="log.unshift('TrafficPanel retryLive()')"
          />
        </div>
        <div class="ds-card panel-card">
          <span class="ds-label">loading</span>
          <TrafficPanel status="loading" source="live" :aircraft="[]" :polling-enabled="false" />
        </div>
        <div class="ds-card panel-card">
          <span class="ds-label">empty</span>
          <TrafficPanel
            status="empty"
            source="live"
            :aircraft="[]"
            :polling-enabled="false"
            @use-sample="log.unshift('TrafficPanel useSample()')"
          />
        </div>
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
.panel-grid {
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
}
.panel-card {
  padding: var(--space-2);
  background: var(--color-surface);
}
</style>
