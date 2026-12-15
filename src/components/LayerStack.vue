<script setup lang="ts">
/**
 * COMPONENT (layer 2) — the five layers of the design system drawn as an isometric stack of
 * slabs, with a legend. Pointing at (or focusing) a legend row lifts its slab. On first render
 * the slabs settle one by one, unless the user prefers reduced motion. Pure: props + emit.
 * Showcased in src/design-system/tabs/ComponentsTab.vue.
 */
import { ref } from 'vue'

export type LayerTone = 'base' | 'primary' | 'secondary' | 'accent' | 'ink'

export interface Layer {
  id: string
  name: string
  /** One line on what the layer holds. */
  role: string
  tone: LayerTone
}

const props = withDefaults(
  defineProps<{
    /** Bottom to top. */
    layers: Layer[]
    /** Play the settling animation on mount. */
    animated?: boolean
  }>(),
  { animated: true },
)

const emit = defineEmits<{ highlight: [id: string | null] }>()

const active = ref<string | null>(null)
function highlight(id: string | null) {
  active.value = id
  emit('highlight', id)
}
</script>

<template>
  <div class="layer-stack" :class="{ 'layer-stack--animated': props.animated }">
    <div class="layer-stack__art" aria-hidden="true">
      <template v-for="(layer, i) in layers" :key="layer.id">
        <!-- The edge first, then the face: later (higher) slabs paint over lower ones. -->
        <div
          v-for="part in ['edge', 'face']"
          :key="part"
          class="layer-stack__slab"
          :class="[
            `layer-stack__slab--${part}`,
            `layer-stack__tone--${layer.tone}`,
            { 'layer-stack__slab--active': active === layer.id },
          ]"
          :style="{ '--i': i }"
        >
          <!-- The top slab is the screen: a hint of an interface on its face. -->
          <span v-if="part === 'face' && i === layers.length - 1" class="layer-stack__ui">
            <i /><i /><i />
          </span>
        </div>
      </template>
    </div>

    <ol class="layer-stack__legend" reversed>
      <li
        v-for="layer in [...layers].reverse()"
        :key="layer.id"
        class="layer-stack__row"
        :class="{ 'layer-stack__row--active': active === layer.id }"
        tabindex="0"
        @mouseenter="highlight(layer.id)"
        @mouseleave="highlight(null)"
        @focus="highlight(layer.id)"
        @blur="highlight(null)"
      >
        <span class="layer-stack__swatch" :class="`layer-stack__tone--${layer.tone}`" />
        <span>
          <strong class="layer-stack__name">{{ layer.name }}</strong>
          <span class="layer-stack__role">{{ layer.role }}</span>
        </span>
      </li>
    </ol>
  </div>
</template>

<style scoped>
.layer-stack {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--space-8);
}

/* ── The stack: square slabs turned isometric, each one a step higher ── */
.layer-stack__art {
  position: relative;
  width: 260px;
  height: 300px;
}
.layer-stack__slab {
  --lift: 0px;
  position: absolute;
  left: calc(50% - 75px);
  /* A turned 150px square is about 212 × 106: five steps of 38px plus a lift fit in 300px. */
  bottom: 0;
  width: 150px;
  height: 150px;
  border-radius: var(--radius-lg);
  transform: translateY(calc(var(--i) * -38px - var(--lift) + var(--drop, 0px))) rotateX(60deg)
    rotateZ(-45deg);
  transition: transform 0.25s ease;
}
.layer-stack__slab--active {
  --lift: 14px;
}
/* The slab's edge: a darker copy a few pixels lower, under the face. */
.layer-stack__slab--edge {
  --drop: 8px;
  background: color-mix(in oklab, var(--slab) 62%, var(--color-shade));
}
.layer-stack__slab--face,
.layer-stack__swatch {
  background: var(--slab);
}
.layer-stack__tone--base {
  --slab: color-mix(in oklab, var(--color-text-muted) 35%, var(--color-surface));
}
.layer-stack__tone--primary {
  --slab: var(--color-primary);
}
.layer-stack__tone--secondary {
  --slab: var(--color-secondary);
}
.layer-stack__tone--accent {
  --slab: var(--color-accent);
}
.layer-stack__tone--ink {
  --slab: var(--color-text);
}

/* The interface hint on the top slab: a header bar and two content blocks. */
.layer-stack__ui {
  position: absolute;
  inset: 18px;
  display: grid;
  grid-template-rows: 18px 1fr;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-2);
}
.layer-stack__ui i {
  border-radius: var(--radius-sm);
  background: color-mix(in oklab, var(--color-bg) 22%, var(--slab));
}
.layer-stack__ui i:first-child {
  grid-column: 1 / -1;
  background: var(--color-primary);
}

/* One orchestrated moment: the slabs settle from the bottom up. */
.layer-stack--animated .layer-stack__slab {
  animation: layer-stack-settle 0.6s cubic-bezier(0.2, 0.8, 0.2, 1) both;
  animation-delay: calc(var(--i) * 0.12s);
}
@keyframes layer-stack-settle {
  from {
    opacity: 0;
    transform: translateY(calc(var(--i) * -38px - 60px + var(--drop, 0px))) rotateX(60deg)
      rotateZ(-45deg);
  }
}
@media (prefers-reduced-motion: reduce) {
  .layer-stack__slab {
    transition: none;
  }
  .layer-stack--animated .layer-stack__slab {
    animation: none;
  }
}

/* ── Legend ── */
.layer-stack__legend {
  display: flex;
  text-align: left;
  flex-direction: column;
  gap: var(--space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}
.layer-stack__row {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-md);
  cursor: default;
}
.layer-stack__row--active {
  background: var(--color-surface);
}
.layer-stack__row:focus-visible {
  outline: 2px solid var(--color-focus-ring);
  outline-offset: 2px;
}
.layer-stack__swatch {
  flex: none;
  width: 14px;
  height: 14px;
  border-radius: var(--radius-sm);
}
.layer-stack__name {
  display: block;
  font-size: var(--text-sm);
}
.layer-stack__role {
  display: block;
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}
/* Small screens: the legend becomes a row of names, so the stack does not push the page down. */
@media (max-width: 640px) {
  .layer-stack {
    gap: var(--space-4);
  }
  .layer-stack__legend {
    flex-flow: row wrap;
    justify-content: center;
  }
  .layer-stack__row {
    padding: var(--space-1) var(--space-2);
  }
  .layer-stack__role {
    display: none;
  }
}
</style>
