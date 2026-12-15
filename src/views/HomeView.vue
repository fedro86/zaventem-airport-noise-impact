<script setup lang="ts">
/**
 * VIEW (layer 5) — the start page: what almost-a-cms is, drawn as its five layers, and the
 * three things to do next. The board links appear only in development (the board is dev-only).
 * Previewed in src/design-system/tabs/ViewsTab.vue.
 */
import LayerStack, { type Layer } from '@/components/LayerStack.vue'

const isDev = import.meta.env.DEV

const layers: Layer[] = [
  { id: 'foundations', name: 'Foundations', role: 'Tokens: color, type, space', tone: 'base' },
  { id: 'components', name: 'Components', role: 'Nuxt UI, plus what it lacks', tone: 'primary' },
  { id: 'patterns', name: 'Patterns', role: 'Composed blocks: search, menus', tone: 'secondary' },
  { id: 'layouts', name: 'Layouts', role: 'Page skeletons built with slots', tone: 'accent' },
  { id: 'views', name: 'Views', role: 'Routed screens with real data', tone: 'ink' },
]

/** The logo's three placed tiles, in its reading order; the fourth (outlined) is the product. */
const tiles = [
  {
    tone: 'primary',
    title: 'Choose the look',
    text: 'Colors, fonts, corners and density, previewed live in both themes.',
    link: isDev ? { label: 'Open Setup', href: '/design-system?tab=setup' } : undefined,
    command: isDev ? undefined : 'npm run dev',
  },
  {
    tone: 'secondary',
    title: 'Add a screen',
    text: 'Scaffolds the view, its route, its menu entry and its board preview.',
    command: 'npm run new -- view ReportsView',
  },
  {
    tone: 'accent',
    title: 'Keep it green',
    text: 'Layers, tokens, contrast and the board, checked before every commit.',
    command: 'npm run check',
  },
]
</script>

<template>
  <div class="home">
    <section class="home__hero">
      <LayerStack :layers="layers" />

      <h1 class="home__title">It works. Now make it yours.</h1>
      <p class="home__lead">
        almost-a-cms is running: one design system in five layers, from tokens to screens, kept in
        order by the rules every agent follows.
      </p>

      <div v-if="isDev" class="home__actions">
        <UButton size="lg" icon="i-lucide-palette" href="/design-system?tab=setup">
          Choose your colors
        </UButton>
        <UButton
          size="lg"
          color="neutral"
          variant="outline"
          icon="i-lucide-layout-grid"
          href="/design-system"
        >
          Open the design board
        </UButton>
      </div>
    </section>

    <section class="home__next" aria-labelledby="home-next">
      <div class="home__next-intro">
        <h2 id="home-next" class="home__next-title">Finish the set</h2>
        <p class="home__next-text">
          Three tiles are in place. Lay them down in order: the fourth one is yours.
        </p>
      </div>

      <!-- The logo, scaled up: three placed tiles and the outlined slot of the product. -->
      <ol class="home__tiles">
        <li
          v-for="tile in tiles"
          :key="tile.title"
          class="home__tile"
          :class="`home__tile--${tile.tone}`"
        >
          <h3 class="home__tile-title">{{ tile.title }}</h3>
          <p class="home__tile-text">{{ tile.text }}</p>
          <a v-if="tile.link" class="home__tile-link" :href="tile.link.href">{{
            tile.link.label
          }}</a>
          <code v-if="tile.command" class="home__tile-code">{{ tile.command }}</code>
        </li>
        <li class="home__tile home__tile--slot">
          <h3 class="home__tile-title">Your product</h3>
          <p class="home__tile-text">Rename it, replace this page, ship what you build.</p>
        </li>
      </ol>
    </section>
  </div>
</template>

<style scoped>
.home {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-12);
  max-width: 72rem;
  margin: 0 auto;
  padding: var(--space-6) var(--space-4) var(--space-12);
}
/* The hero sits on a drafting table: a primary tint with a dot grid, like the board it builds. */
.home__hero {
  --dot: color-mix(in oklab, var(--color-primary) 28%, transparent);
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  padding: var(--space-8) var(--space-6) var(--space-12);
  border: 1px solid color-mix(in oklab, var(--color-primary) 18%, var(--color-border));
  border-radius: var(--radius-lg);
  position: relative;
  background-color: color-mix(in oklab, var(--color-primary) var(--tint-strength), var(--color-bg));
  text-align: center;
}
/* The dot grid fades out where the text is. Content is positioned so it paints above it. */
.home__hero::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background-image: radial-gradient(circle, var(--dot) 1px, transparent 1.5px);
  background-size: 22px 22px;
  mask-image: radial-gradient(ellipse 58% 62% at 50% 50%, transparent 62%, black 100%);
}
.home__hero > * {
  position: relative;
}
.home__title {
  max-width: 14ch;
  margin: var(--space-6) 0 var(--space-4);
  font-size: var(--text-display);
  line-height: 1.05;
  text-wrap: balance;
}
.home__lead {
  max-width: 38rem;
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--text-lg);
  text-wrap: pretty;
}
.home__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-3);
  margin-top: var(--space-8);
}

.home__next {
  display: grid;
  grid-template-columns: minmax(14rem, 1fr) 2fr;
  gap: var(--space-8);
  align-items: start;
  width: 100%;
}
.home__next-intro {
  position: sticky;
  top: var(--space-6);
}
.home__next-title {
  margin: 0 0 var(--space-3);
  font-size: var(--text-2xl);
}
.home__next-text {
  margin: 0;
  max-width: 24ch;
  color: var(--color-text-muted);
  font-size: var(--text-lg);
}

/* Tiles: the mark's geometry (2 × 2, a narrow gap, generous corners), in solid brand fills. */
.home__tiles {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}
.home__tile {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
  min-height: 13rem;
  padding: var(--space-6);
  border-radius: var(--radius-lg);
}
.home__tile--primary {
  background: var(--color-primary);
  color: var(--color-on-primary);
}
.home__tile--secondary {
  background: var(--color-secondary);
  color: var(--color-on-secondary);
}
.home__tile--accent {
  background: var(--color-accent);
  color: var(--color-on-accent);
}
.home__tile--slot {
  /* As in the mark, the empty slot sits a little inset: not placed yet. */
  margin: var(--space-2);
  justify-content: center;
  border: 2px dashed var(--color-text-muted);
  color: var(--color-text);
}
.home__tile-title {
  margin: 0;
  font-size: var(--text-xl);
}
.home__tile-text {
  margin: 0;
  max-width: 30ch;
}
.home__tile--slot .home__tile-text {
  color: var(--color-text-muted);
}
.home__tile-link,
.home__tile-code {
  margin-top: auto;
}
.home__tile-link {
  color: inherit;
  font-weight: var(--weight-bold);
  text-decoration: underline;
  text-underline-offset: 3px;
}
.home__tile-link:focus-visible {
  outline: 2px solid currentcolor;
  outline-offset: 3px;
  border-radius: var(--radius-sm);
}
.home__tile-code {
  padding: var(--space-1) var(--space-2);
  border: 1px solid color-mix(in oklab, currentcolor 45%, transparent);
  border-radius: var(--radius-sm);
  font-family: var(--font-mono);
  font-size: var(--text-sm);
}

@media (max-width: 860px) {
  .home__next {
    grid-template-columns: 1fr;
  }
  .home__next-intro {
    position: static;
  }
}
@media (max-width: 560px) {
  .home__tiles {
    grid-template-columns: 1fr;
  }
  .home__tile {
    min-height: 0;
  }
}
@media (max-width: 640px) {
  .home__title {
    font-size: var(--text-2xl);
  }
}
</style>
