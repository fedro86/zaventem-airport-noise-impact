<script setup lang="ts">
/**
 * LAYOUT (layer 4) — spatial skeleton built with slots only. No business data.
 * For a product that is one working surface (a map, an editor, a viewer, a board): the canvas
 * fills the page edge to edge, with a side panel beside it. On small screens the canvas keeps
 * most of the height and the panel follows below it, and the whole page scrolls.
 * The alternative is AppShellLayout, for products with several screens and a navigation.
 * Slots:
 * - header: optional slim bar across the top (brand, title, actions).
 * - default: the canvas. It gets the whole cell, with no padding: size the content to 100%.
 * - overlay: floats over the canvas (legend, status badge). Only its children take pointer
 *   events, so the canvas stays usable around them.
 * - panel: the side panel, scrolling on its own on wide screens.
 * Showcased in src/design-system/tabs/LayoutsTab.vue.
 */
defineSlots<{
  header?: () => unknown
  default?: () => unknown
  overlay?: () => unknown
  panel?: () => unknown
}>()
</script>

<template>
  <!-- The outer box is a size container, so the layout follows its own box (the page, or a
       board frame), not the window. It needs a definite height: give its parent one. -->
  <div class="canvas-layout">
    <div class="canvas-layout__grid" :class="{ 'canvas-layout__grid--with-panel': $slots.panel }">
      <header v-if="$slots.header" class="canvas-layout__header"><slot name="header" /></header>
      <main class="canvas-layout__canvas">
        <slot />
        <div v-if="$slots.overlay" class="canvas-layout__overlay"><slot name="overlay" /></div>
      </main>
      <aside v-if="$slots.panel" class="canvas-layout__panel"><slot name="panel" /></aside>
    </div>
  </div>
</template>

<style scoped>
.canvas-layout {
  /* size, not inline-size: the stacked canvas height is a share of the layout's own height. */
  container-type: size;
  height: 100%;
  overflow-y: auto;
}
.canvas-layout__grid {
  display: grid;
  grid-template-areas:
    'header'
    'canvas';
  grid-template-rows: auto minmax(0, 1fr);
  grid-template-columns: minmax(0, 1fr);
  height: 100%;
  background: var(--color-bg);
}
.canvas-layout__grid--with-panel {
  grid-template-areas:
    'header header'
    'canvas panel';
  grid-template-columns: minmax(0, 1fr) var(--size-panel);
}
.canvas-layout__header {
  grid-area: header;
  display: flex;
  gap: var(--space-3);
  align-items: center;
  padding: var(--space-2) var(--space-4);
  border-bottom: 1px solid var(--color-border);
}
.canvas-layout__canvas {
  grid-area: canvas;
  position: relative;
  min-height: 0;
  overflow: hidden;
}
.canvas-layout__overlay {
  position: absolute;
  inset: 0;
  z-index: var(--z-sticky);
  pointer-events: none;
}
.canvas-layout__overlay > :deep(*) {
  pointer-events: auto;
}
.canvas-layout__panel {
  grid-area: panel;
  min-height: 0;
  overflow-y: auto;
  border-left: 1px solid var(--color-border);
  background: var(--color-surface);
}

/* --bp-md, with a panel: the canvas first at most of the height, the panel below it, and the
   layout scrolls. Without a panel the canvas keeps the whole height. */
@container (max-width: 768px) {
  .canvas-layout__grid--with-panel {
    align-content: start;
    grid-template-areas:
      'header'
      'canvas'
      'panel';
    grid-template-rows: auto var(--size-canvas-mobile) auto;
    grid-template-columns: minmax(0, 1fr);
    height: auto;
    min-height: 100%;
  }
  .canvas-layout__panel {
    overflow-y: visible;
    border-top: 1px solid var(--color-border);
    border-left: 0;
  }
}
</style>
