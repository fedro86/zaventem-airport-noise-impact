<script setup lang="ts">
/**
 * COMPONENT (layer 2) — one tile of the mark, standing for one piece of content: placed (solid
 * primary, live), almost (dashed outline, the mark's unfinished tile) or faded (put away).
 * Decorative: whoever uses it says the state in words. Showcased in ComponentsTab.vue.
 */
export type ContentTileState = 'placed' | 'almost' | 'faded'
/** `fill` takes the width it is given, and stays square. */
export type ContentTileSize = 'sm' | 'md' | 'lg' | 'fill'

withDefaults(defineProps<{ state: ContentTileState; size?: ContentTileSize }>(), { size: 'md' })
</script>

<template>
  <span
    class="content-tile"
    :class="[`content-tile--${state}`, `content-tile--${size}`]"
    aria-hidden="true"
  />
</template>

<style scoped>
.content-tile {
  display: inline-block;
  flex-shrink: 0;
  box-sizing: border-box;
}
.content-tile--md {
  width: calc(var(--space-8) + var(--space-2));
  height: calc(var(--space-8) + var(--space-2));
  border-radius: var(--radius-md);
}
.content-tile--lg {
  width: var(--space-12);
  height: var(--space-12);
  border-radius: var(--radius-md);
}
.content-tile--fill {
  display: block;
  width: 100%;
  aspect-ratio: 1;
  border-radius: var(--radius-md);
}
.content-tile--sm {
  width: var(--space-3);
  height: var(--space-3);
  border-radius: var(--radius-sm);
}
.content-tile--placed {
  background: var(--color-primary);
}
.content-tile--almost {
  border: 2px dashed var(--color-text-muted);
}
.content-tile--sm.content-tile--almost {
  border-width: 1.5px;
}
.content-tile--faded {
  background: var(--color-border);
}
</style>
