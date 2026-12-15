<script setup lang="ts">
import { onMounted, ref } from 'vue'
import PaletteRow from '../parts/PaletteRow.vue'
import SemanticColors from '../parts/SemanticColors.vue'
import TypeSpecimen from '../parts/TypeSpecimen.vue'
import { familyName, fontByStack } from '../setup/fonts'
import {
  paletteScales,
  fontWeights,
  spacingTokens,
  radiusTokens,
  shadowTokens,
  sizeTokens,
  referenceTokens,
  themes,
  noiseRamp,
  mapColors,
} from '../mocks/foundations'

// Resolved values of the reference tokens (the board is dev-only, so it may read the DOM).
const resolved = ref<Record<string, string>>({})
const FAMILIES = [
  { token: '--font-heading', role: 'Headings', className: 'family--heading' },
  { token: '--font-sans', role: 'Body text and interface', className: 'family--body' },
  { token: '--font-mono', role: 'Code', className: 'family--mono' },
]
onMounted(() => {
  const style = getComputedStyle(document.documentElement)
  const tokens = [
    ...referenceTokens.flatMap((g) => g.tokens),
    ...FAMILIES.map((f) => f.token),
    '--leading-normal',
    '--leading-tight',
  ]
  resolved.value = Object.fromEntries(tokens.map((t) => [t, style.getPropertyValue(t).trim()]))
})

const GUIDELINES = [
  'Two families at most: one for headings, one for text (the code font aside).',
  'Pair by contrast (a serif with a sans) or use one family; avoid two similar sans or two similar serifs.',
  'Body text at 16px or more, in lines of 45–75 characters.',
  'Body line height 1.4–1.6; headings tighter (1.1–1.25).',
  'Large sans headings read better slightly tighter: letter-spacing -0.01em to -0.02em.',
  'Build hierarchy with size and weight first, color last.',
]
</script>

<template>
  <div>
    <section class="ds-section">
      <h2>Color palette</h2>
      <p class="ds-muted">
        Raw scales (src/foundations/tokens.css). The chosen color is step 500; "Aa" shows the more
        readable label color on each step, with its contrast ratio.
      </p>
      <PaletteRow
        v-for="row in paletteScales"
        :key="row.name"
        :name="row.name"
        :tokens="row.tokens"
      />
    </section>

    <section class="ds-section">
      <h2>Semantic colors</h2>
      <p class="ds-muted">
        What components use (src/foundations/themes.css): each role in both themes, with the palette
        step every token points to and the contrast of the text it carries (AA needs 4.5).
      </p>
      <SemanticColors />
    </section>

    <section class="ds-section">
      <h2>Map and noise</h2>
      <p class="ds-muted">
        The noise field ramp, faint (pale amber) to strong (dark red), and the map parts: dashed
        reference edges, the map background, aircraft and their outline. Same in both themes.
      </p>
      <div class="noise-ramp">
        <span v-for="token in noiseRamp" :key="token" class="noise-ramp__step">
          <span class="noise-ramp__swatch" :style="{ background: `var(${token})` }" />
          <code>{{ token }}</code>
        </span>
      </div>
      <div class="ds-row">
        <span v-for="token in mapColors" :key="token" class="noise-ramp__step">
          <span class="noise-ramp__swatch" :style="{ background: `var(${token})` }" />
          <code>{{ token }}</code>
        </span>
      </div>
    </section>

    <section class="ds-section">
      <h2>Typography</h2>
      <p class="ds-muted">
        Families, scale and rhythm (src/foundations/typography.css). Change them in the Setup tab,
        which suggests pairings and checks them.
      </p>
      <div class="families">
        <div v-for="f in FAMILIES" :key="f.token" class="ds-card family" :class="f.className">
          <span class="ds-label">{{ f.role }} · {{ f.token }}</span>
          <strong class="family__name">{{
            fontByStack(resolved[f.token] ?? '')?.label ?? familyName(resolved[f.token] ?? '')
          }}</strong>
          <span class="family__aa">Aa</span>
          <span class="family__glyphs">ABCDEFGHIJKLMNOPQRSTUVWXYZ</span>
          <span class="family__glyphs">abcdefghijklmnopqrstuvwxyz 0123456789</span>
        </div>
      </div>

      <h3>In use</h3>
      <div class="ds-card"><TypeSpecimen /></div>

      <h3>Weight, rhythm and spacing</h3>
      <div class="ds-row">
        <span v-for="w in fontWeights" :key="w" :style="{ fontWeight: `var(${w})` }">
          {{ w }}
        </span>
      </div>
      <p class="ds-muted">
        Line height: body {{ resolved['--leading-normal'] }}, headings
        {{ resolved['--leading-tight'] }}. Heading letter-spacing: <code>--tracking-heading</code>.
      </p>

      <h3>Guidelines</h3>
      <ul class="guidelines">
        <li v-for="g in GUIDELINES" :key="g">{{ g }}</li>
      </ul>
    </section>

    <section class="ds-section">
      <h2>Spacing</h2>
      <div v-for="token in spacingTokens" :key="token" class="type-row">
        <span class="ds-label">{{ token }}</span>
        <span class="space-bar" :style="{ width: `var(${token})` }" />
      </div>
    </section>

    <section class="ds-section">
      <h2>Radii</h2>
      <div class="ds-row">
        <div v-for="token in radiusTokens" :key="token" class="radius-box-wrap">
          <div class="radius-box" :style="{ borderRadius: `var(${token})` }" />
          <span class="ds-label">{{ token }}</span>
        </div>
      </div>
    </section>

    <section class="ds-section">
      <h2>Shadows</h2>
      <div class="ds-row">
        <div
          v-for="token in shadowTokens"
          :key="token"
          class="ds-card shadow-box"
          :style="{ boxShadow: `var(${token})` }"
        >
          <span class="ds-label">{{ token }}</span>
        </div>
      </div>
    </section>

    <section class="ds-section">
      <h2>Layout sizes</h2>
      <div v-for="token in sizeTokens" :key="token" class="type-row">
        <span class="ds-label">{{ token }}</span>
        <span class="space-bar" :style="{ width: `var(${token})` }" />
      </div>
    </section>

    <section class="ds-section">
      <h2>Reference tokens</h2>
      <p class="ds-muted">Tokens without a swatch, with their resolved value.</p>
      <div v-for="group in referenceTokens" :key="group.group">
        <h3>{{ group.group }}</h3>
        <div v-for="token in group.tokens" :key="token" class="type-row">
          <span class="ds-label">{{ token }}</span>
          <code>{{ resolved[token] }}</code>
        </div>
      </div>
    </section>

    <section class="ds-section">
      <h2>Themes</h2>
      <p class="ds-muted">Each panel forces a theme via <code>data-theme</code>.</p>
      <div class="ds-row">
        <div v-for="t in themes" :key="t" :data-theme="t" class="ds-card theme-panel">
          <strong>{{ t }}</strong>
          <p class="ds-muted">Muted text on background.</p>
          <span class="theme-panel__primary">Primary</span>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.noise-ramp {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: var(--space-2);
  margin-bottom: var(--space-4);
}
.noise-ramp__step {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  font-size: var(--text-xs);
}
.noise-ramp__swatch {
  display: block;
  min-width: 96px;
  height: 40px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--color-border);
}
.families {
  margin-top: var(--space-3);
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: var(--space-3);
}
.family {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  overflow: hidden;
}
.family--heading {
  font-family: var(--font-heading);
}
.family--body {
  font-family: var(--font-sans);
}
.family--mono {
  font-family: var(--font-mono);
}
.family__name {
  font-size: var(--text-lg);
}
.family__aa {
  font-size: var(--text-2xl);
  line-height: var(--leading-tight);
}
.family__glyphs {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
  overflow-wrap: anywhere;
}
.guidelines {
  margin: 0;
  list-style: disc;
  padding-left: var(--space-6);
  line-height: var(--leading-normal);
}
.type-row {
  display: grid;
  grid-template-columns: 140px 1fr;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-1) 0;
}
.space-bar {
  display: block;
  height: 12px;
  background: var(--color-primary);
  border-radius: var(--radius-sm);
}
.radius-box-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-1);
}
.radius-box {
  width: 64px;
  height: 64px;
  background: var(--color-surface);
  border: 2px solid var(--color-primary);
}
.shadow-box {
  width: 160px;
  height: 80px;
  display: grid;
  place-items: center;
}
.theme-panel {
  min-width: 220px;
  background: var(--color-bg);
  color: var(--color-text);
}
.theme-panel__primary {
  display: inline-block;
  margin-top: var(--space-2);
  padding: var(--space-1) var(--space-3);
  border-radius: var(--radius-md);
  background: var(--color-primary);
  color: var(--color-on-primary);
}
</style>
