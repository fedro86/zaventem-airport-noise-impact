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
import WindNowPanel from '@/patterns/WindNowPanel.vue'
import ForecastPanel from '@/patterns/ForecastPanel.vue'
import TrafficPanel from '@/patterns/TrafficPanel.vue'
import NoiseLegend from '@/patterns/NoiseLegend.vue'
import NoiseLevelTable from '@/patterns/NoiseLevelTable.vue'
import {
  mockWind,
  mockEastWind,
  mockPartialWind,
  mockDays,
  mockTrafficRows,
  mockLevelCategories,
  mockLevelTypes,
} from '../mocks/patterns'
// @scaffold:imports

const query = ref('')
const submitted = ref('')
const log = ref<string[]>([])
const mosaicFilter = ref<MosaicStatus | null>(null)
const themeChoice = ref<ThemeChoice>('light')
const polling = ref(false)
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
    <section class="ds-section">
      <h2>WindNowPanel</h2>
      <p class="ds-muted">
        Current wind on PanelFrame: compass, speed, direction, gust, sky, model time and the
        wind-only runway hint. Emits <code>refresh</code> (header button and error retry). Ready
        with a south-west wind (25), an east wind (07), a partial payload, then loading, error,
        empty.
      </p>
      <div class="ds-grid noise-grid">
        <WindNowPanel status="ready" :wind="mockWind" @refresh="log.unshift('refresh()')" />
        <WindNowPanel status="ready" :wind="mockEastWind" refreshing />
        <WindNowPanel status="ready" :wind="mockPartialWind" />
        <WindNowPanel status="loading" :wind="null" />
        <WindNowPanel
          status="error"
          :wind="null"
          error-message="No answer after 10 s."
          @refresh="log.unshift('refresh() from error')"
        />
        <WindNowPanel status="empty" :wind="null" />
      </div>
    </section>

    <section class="ds-section">
      <h2>ForecastPanel</h2>
      <p class="ds-muted">
        The next three local days: weekday, dominant wind (small compass), max wind and gust, sky,
        rain, runway tag (hover for the reason). The third day has no data. Then loading, error
        (emits <code>retry</code>) and empty.
      </p>
      <div class="ds-grid noise-grid">
        <ForecastPanel status="ready" :days="mockDays" />
        <ForecastPanel status="loading" :days="[]" />
        <ForecastPanel
          status="error"
          :days="[]"
          error-message="HTTP 502 Bad Gateway"
          @retry="log.unshift('retry()')"
        />
        <ForecastPanel status="empty" :days="[]" />
      </div>
    </section>

    <section class="ds-section">
      <h2>TrafficPanel</h2>
      <p class="ds-muted">
        Source badge (live or sample), count and time, the aircraft weighing most, the sample
        notice, and the opt-in polling switch (<code>v-model:polling</code>, now
        <code>{{ polling }}</code>). Live; sample after an OpenSky failure; sample forced (switch
        disabled); then loading, empty, error.
      </p>
      <div class="ds-grid noise-grid">
        <TrafficPanel
          v-model:polling="polling"
          status="ready"
          source="live"
          :count="23"
          :updated-at="1797372643"
          :rows="mockTrafficRows"
          @refresh="log.unshift('refresh()')"
        />
        <TrafficPanel
          status="ready"
          source="sample"
          notice="OpenSky could not be reached (Network error: Failed to fetch). Showing a bundled sample of aircraft instead."
          :count="11"
          :updated-at="1797372643"
          :rows="mockTrafficRows"
        />
        <TrafficPanel
          status="ready"
          source="sample"
          notice="Sample forced by ?sample=1: OpenSky is not queried."
          :count="11"
          :rows="mockTrafficRows.slice(0, 1)"
          polling-disabled
        />
        <TrafficPanel status="loading" :source="null" />
        <TrafficPanel status="empty" source="live" :updated-at="1797372643" />
        <TrafficPanel
          status="error"
          :source="null"
          error-message="The response is not valid JSON."
        />
      </div>
    </section>

    <section class="ds-section">
      <h2>NoiseLegend</h2>
      <p class="ds-muted">
        The noise ramp with its disclaimer, then <code>compact</code> (map overlay).
      </p>
      <div class="ds-grid noise-grid">
        <div class="ds-card"><NoiseLegend /></div>
        <div class="ds-card"><NoiseLegend compact /></div>
      </div>
    </section>

    <section class="ds-section">
      <h2>NoiseLevelTable</h2>
      <p class="ds-muted">
        Placeholder dB(A) by ADS-B category and ICAO type, with the "not measurements" warning. A
        dash: not a noise source.
      </p>
      <div class="ds-card">
        <NoiseLevelTable :categories="mockLevelCategories" :types="mockLevelTypes" />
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
.noise-grid {
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  align-items: start;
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
