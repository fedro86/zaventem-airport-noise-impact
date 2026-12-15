<script setup lang="ts">
/**
 * Board helper: the type system in use. A short article (headings, lead, body, code, small
 * text) and the scale with each step's role and resolved size. Used by the Foundations and
 * Setup tabs; bump `version` to re-read sizes after a live preview changed them.
 */
import { nextTick, onMounted, ref, watch } from 'vue'

const props = defineProps<{ version?: number }>()

const SCALE = [
  { token: '--text-display', role: 'Hero headline', heading: true },
  { token: '--text-2xl', role: 'Page title (h1)', heading: true },
  { token: '--text-xl', role: 'Section title (h2)', heading: true },
  { token: '--text-lg', role: 'Subsection (h3), lead', heading: true },
  { token: '--text-md', role: 'Body', heading: false },
  { token: '--text-sm', role: 'Secondary, controls', heading: false },
  { token: '--text-xs', role: 'Caption, badge', heading: false },
]

const root = ref<HTMLElement | null>(null)
const px = ref<Record<string, number>>({})
function read() {
  if (!root.value) return
  px.value = Object.fromEntries(
    [...root.value.querySelectorAll<HTMLElement>('[data-token]')].map((el) => [
      el.dataset.token!,
      Math.round(parseFloat(getComputedStyle(el).fontSize) * 10) / 10,
    ]),
  )
}
onMounted(read)
watch(
  () => props.version,
  () => void nextTick(read),
)
</script>

<template>
  <div ref="root" class="type-specimen">
    <article class="type-specimen__article">
      <h1>Design that reads well</h1>
      <p class="type-specimen__lead">
        A lead paragraph sets the tone: a little larger, a few lines at most.
      </p>
      <h2>Pairing and hierarchy</h2>
      <p>
        Body text is where people spend their time. Keep lines between 45 and 75 characters, give
        them room to breathe, and let the headings do the shouting. Inline
        <code>code</code> uses the monospace font.
      </p>
      <h3>A smaller heading</h3>
      <p class="type-specimen__small">Secondary text and captions use the small sizes.</p>
    </article>

    <div class="type-specimen__scale">
      <div v-for="step in SCALE" :key="step.token" class="type-specimen__row">
        <span class="ds-label">{{ step.role }}</span>
        <span class="ds-label">{{ step.token }} · {{ px[step.token] ?? '' }}px</span>
        <span
          class="type-specimen__sample"
          :class="{ 'type-specimen__sample--heading': step.heading }"
          :data-token="step.token"
          :style="{ fontSize: `var(${step.token})` }"
        >
          Ag Hamburgefonstiv
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.type-specimen__article {
  max-width: 65ch;
  font-family: var(--font-sans);
  font-size: var(--text-md);
  line-height: var(--leading-normal);
}
.type-specimen__article h1 {
  margin: 0 0 var(--space-2);
  font-size: var(--text-2xl);
}
.type-specimen__article h2 {
  margin: var(--space-6) 0 var(--space-2);
  font-size: var(--text-xl);
}
.type-specimen__article h3 {
  margin: var(--space-4) 0 var(--space-1);
  font-size: var(--text-lg);
}
.type-specimen__article p {
  margin: 0 0 var(--space-3);
}
.type-specimen__lead {
  font-size: var(--text-lg);
  color: var(--color-text-muted);
}
.type-specimen__small {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}
.type-specimen__scale {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin-top: var(--space-6);
  padding-top: var(--space-4);
  border-top: 1px solid var(--color-border);
}
.type-specimen__row {
  display: grid;
  grid-template-columns: 10rem 10rem 1fr;
  align-items: baseline;
  gap: var(--space-3);
}
.type-specimen__sample {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-family: var(--font-sans);
  line-height: var(--leading-tight);
}
.type-specimen__sample--heading {
  font-family: var(--font-heading);
  font-weight: var(--weight-heading);
  letter-spacing: var(--tracking-heading);
}
</style>
