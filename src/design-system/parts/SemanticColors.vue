<script setup lang="ts">
/**
 * Board helper: the semantic colors as they are used, in both themes side by side. One row per
 * role (surfaces, text, each brand and status color, focus); each cell shows a live sample and
 * the palette step every token points to in that theme (read from themes.css), with the contrast
 * of the text it carries.
 */
import { nextTick, onMounted, ref, watch } from 'vue'
import themesCss from '@/foundations/themes.css?raw'
import { contrast, isHex } from '../setup/color'
import { declarations } from '../setup/foundations-css'
import { productColors } from './productColors'
import {
  colorRoles,
  semanticFocus,
  semanticNav,
  semanticSurfaces,
  semanticText,
  type ColorRole,
} from '../mocks/foundations'

const props = defineProps<{ version?: number }>()

const THEMES = ['light', 'dark'] as const
type Theme = (typeof THEMES)[number]

/** "var(--color-neutral-50)" -> "neutral-50", per theme. */
const mapping = Object.fromEntries(
  THEMES.map((t) => {
    const decl = declarations(themesCss, (sel) => sel.includes(`[data-theme='${t}']`))
    return [
      t,
      Object.fromEntries(
        Object.entries(decl).map(([k, v]) => [k, v.replace(/^var\(--color-(.+)\)$/, '$1')]),
      ),
    ]
  }),
) as Record<Theme, Record<string, string>>

const cells = ref<Record<string, HTMLElement | null>>({})
const ratios = ref<Record<string, string>>({})

function ratio(el: HTMLElement, fg: string, bg: string) {
  const style = getComputedStyle(el)
  const a = style.getPropertyValue(fg).trim()
  const b = style.getPropertyValue(bg).trim()
  return isHex(a) && isHex(b) ? contrast(a, b).toFixed(1) : ''
}
function measure() {
  const out: Record<string, string> = {}
  for (const t of THEMES) {
    const el = cells.value[t]
    if (!el) continue
    out[`${t}:text`] = ratio(el, '--color-text', '--color-bg')
    out[`${t}:muted`] = ratio(el, '--color-text-muted', '--color-bg')
    out[`${t}:nav`] = ratio(el, '--color-text-muted', '--color-nav-bg')
    out[`${t}:nav-active`] = ratio(el, '--color-primary', '--color-nav-active-bg')
    for (const r of colorRoles) {
      out[`${t}:${r.name}:on`] = ratio(el, r.on, r.fill)
      out[`${t}:${r.name}:text`] = ratio(el, r.text, '--color-bg')
    }
  }
  ratios.value = out
}
onMounted(() => void nextTick(measure))
watch(
  () => props.version,
  () => void nextTick(measure),
)

const step = (t: Theme, token: string) => mapping[t][token] ?? '—'
/** The product's own colors (a map ramp, a status): listed without a board edit. */
const product = productColors(themesCss)
const tokensOf = (r: ColorRole) => [r.fill, r.hover, r.on, r.text].filter(Boolean) as string[]
</script>

<template>
  <div class="semantic">
    <div class="semantic__head" />
    <div v-for="t in THEMES" :key="t" class="semantic__head ds-label">{{ t }} theme</div>

    <!-- Surfaces and text -->
    <div class="semantic__role">
      <strong>Surfaces and text</strong>
      <span class="ds-muted"
        >Page background, cards and panels, borders, drawn depth (shade); body and muted text.</span
      >
    </div>
    <div
      v-for="t in THEMES"
      :key="t"
      :ref="(el) => (cells[t] = el as HTMLElement)"
      :data-theme="t"
      class="semantic__cell"
    >
      <div class="semantic__page">
        <div class="semantic__card">
          <span class="semantic__text"
            >Text
            <small v-if="ratios[`${t}:text`]" class="semantic__ratio"
              >{{ ratios[`${t}:text`] }}:1</small
            ></span
          >
          <span class="semantic__muted"
            >Muted text
            <small v-if="ratios[`${t}:muted`]" class="semantic__ratio"
              >{{ ratios[`${t}:muted`] }}:1</small
            ></span
          >
        </div>
      </div>
      <dl class="semantic__map">
        <template v-for="token in [...semanticSurfaces, ...semanticText]" :key="token">
          <dt>{{ token }}</dt>
          <dd>{{ step(t, token) }}</dd>
        </template>
      </dl>
    </div>

    <!-- Navigation -->
    <div class="semantic__role">
      <strong>Navigation</strong>
      <span class="ds-muted">Sidebar background and its active item (hover uses it too).</span>
    </div>
    <div v-for="t in THEMES" :key="t" :data-theme="t" class="semantic__cell">
      <div class="semantic__nav">
        <span class="semantic__nav-item semantic__nav-item--active">
          Active
          <small v-if="ratios[`${t}:nav-active`]" class="semantic__ratio"
            >{{ ratios[`${t}:nav-active`] }}:1</small
          >
        </span>
        <span class="semantic__nav-item">
          Item
          <small v-if="ratios[`${t}:nav`]" class="semantic__ratio"
            >{{ ratios[`${t}:nav`] }}:1</small
          >
        </span>
      </div>
      <dl class="semantic__map">
        <template v-for="token in semanticNav" :key="token">
          <dt>{{ token }}</dt>
          <dd>{{ step(t, token) }}</dd>
        </template>
      </dl>
    </div>

    <!-- One row per color role -->
    <template v-for="r in colorRoles" :key="r.name">
      <div class="semantic__role">
        <strong class="semantic__name">{{ r.name }}</strong>
        <span class="ds-muted">{{ r.use }}</span>
      </div>
      <div v-for="t in THEMES" :key="t" :data-theme="t" class="semantic__cell">
        <div class="semantic__samples">
          <span
            class="semantic__chip"
            :style="{ background: `var(${r.fill})`, color: `var(${r.on})` }"
            :title="`${r.on} on ${r.fill}`"
          >
            Button
            <small v-if="ratios[`${t}:${r.name}:on`]" class="semantic__ratio"
              >{{ ratios[`${t}:${r.name}:on`] }}:1</small
            >
          </span>
          <span
            v-if="r.hover"
            class="semantic__chip"
            :style="{ background: `var(${r.hover})`, color: `var(${r.on})` }"
            :title="`${r.on} on ${r.hover}`"
          >
            Hover
          </span>
          <span
            class="semantic__chip semantic__chip--soft"
            :style="{
              background: `color-mix(in oklab, var(${r.fill}) 12%, var(--color-bg))`,
              color: `var(${r.text})`,
            }"
            :title="`${r.text} on a soft ${r.fill}`"
          >
            Soft
          </span>
          <span class="semantic__link" :style="{ color: `var(${r.text})` }" :title="r.text">
            Text
            <small v-if="ratios[`${t}:${r.name}:text`]" class="semantic__ratio"
              >{{ ratios[`${t}:${r.name}:text`] }}:1</small
            >
          </span>
        </div>
        <dl class="semantic__map">
          <template v-for="token in tokensOf(r)" :key="token">
            <dt>{{ token }}</dt>
            <dd>{{ step(t, token) }}</dd>
          </template>
        </dl>
      </div>
    </template>

    <!-- Focus -->
    <div class="semantic__role">
      <strong>Focus</strong>
      <span class="ds-muted">Keyboard focus outline on every interactive element.</span>
    </div>
    <div v-for="t in THEMES" :key="t" :data-theme="t" class="semantic__cell">
      <span class="semantic__focus">Focused control</span>
      <dl class="semantic__map">
        <dt>{{ semanticFocus }}</dt>
        <dd>{{ step(t, semanticFocus) }}</dd>
      </dl>
    </div>

    <!-- The product's own colors: every other --color-* in themes.css, listed on its own -->
    <template v-if="product.length">
      <div class="semantic__role">
        <strong>Product</strong>
        <span class="ds-muted">
          The product's own colors (a map ramp, a status), declared in themes.css and listed here on
          their own.
        </span>
      </div>
      <div v-for="t in THEMES" :key="t" :data-theme="t" class="semantic__cell">
        <dl class="semantic__map">
          <template v-for="token in product" :key="token">
            <dt>
              <span class="semantic__swatch" :style="{ background: `var(${token})` }" />
              {{ token }}
            </dt>
            <dd>{{ step(t, token) }}</dd>
          </template>
        </dl>
      </div>
    </template>
  </div>
</template>

<style scoped>
.semantic__swatch {
  display: inline-block;
  width: var(--space-3);
  height: var(--space-3);
  margin-right: var(--space-1);
  vertical-align: middle;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
}
.semantic {
  display: grid;
  grid-template-columns: minmax(10rem, 14rem) 1fr 1fr;
  gap: var(--space-3);
  align-items: stretch;
}
.semantic__head {
  padding: 0 var(--space-3);
}
.semantic__role {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding-top: var(--space-3);
  font-size: var(--text-sm);
}
.semantic__name {
  text-transform: capitalize;
}
.semantic__cell {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-3);
  background: var(--color-bg);
  color: var(--color-text);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}
.semantic__page {
  padding: var(--space-3);
  background: var(--color-bg);
}
.semantic__card {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-3);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}
.semantic__text {
  color: var(--color-text);
}
.semantic__muted {
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}
.semantic__nav {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  width: 12rem;
  padding: var(--space-2);
  border-radius: var(--radius-md);
  background: var(--color-nav-bg);
  border: 1px solid var(--color-border);
}
.semantic__nav-item {
  padding: var(--space-1) var(--space-2);
  border-radius: var(--radius-sm);
  color: var(--color-text-muted);
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
}
.semantic__nav-item--active {
  background: var(--color-nav-active-bg);
  color: var(--color-primary);
}
.semantic__samples {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}
.semantic__chip {
  padding: var(--space-1) var(--space-3);
  border-radius: var(--radius-md);
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
}
.semantic__link {
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  text-decoration: underline;
}
.semantic__focus {
  align-self: flex-start;
  padding: var(--space-1) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  outline: 2px solid var(--color-focus-ring);
  outline-offset: 2px;
  font-size: var(--text-sm);
}
.semantic__ratio {
  margin-left: var(--space-1);
  font-size: var(--text-xs);
  font-weight: var(--weight-regular);
  opacity: 0.85;
}
.semantic__map {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0 var(--space-3);
  margin: 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}
.semantic__map dd {
  margin: 0;
  color: var(--color-text);
}
</style>
