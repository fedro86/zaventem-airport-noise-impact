<script setup lang="ts">
/**
 * Sample: a working surface on CanvasLayout. The canvas is a site map drawn in SVG with token
 * colors (no map or diagram library); click a page, or focus it and press Enter, to see it in
 * the side panel. The legend floats in the overlay slot; on a phone, where it would hide the
 * canvas, a button opens it instead (`npm run shot -- --check` measures what the overlay hides).
 */
import { computed, ref } from 'vue'
import CanvasLayout from '@/layouts/CanvasLayout.vue'
import { siteMap, statusColor, type MapNode, type PageStatus } from '../mocks/catalogue'

const WIDTH = 560
const HEIGHT = 400
const NODE = { w: 112, h: 40 }

const zoom = ref(1)
const selectedId = ref('pricing')
const inNav = ref(true)

const byId = new Map(siteMap.map((node) => [node.id, node]))
const edges = siteMap.flatMap((node) => {
  const parent = node.parent ? byId.get(node.parent) : undefined
  return parent ? [{ id: node.id, from: parent, to: node }] : []
})
const selected = computed(() => byId.get(selectedId.value))
const children = computed(() => siteMap.filter((node) => node.parent === selectedId.value))
const viewBox = computed(() => {
  const w = WIDTH / zoom.value
  const h = HEIGHT / zoom.value
  return `${(WIDTH - w) / 2} ${(HEIGHT - h) / 2} ${w} ${h}`
})

const legend: { status: PageStatus; label: string }[] = [
  { status: 'published', label: 'Published' },
  { status: 'review', label: 'In review' },
  { status: 'draft', label: 'Draft' },
  { status: 'archived', label: 'Archived' },
]

function select(node: MapNode) {
  selectedId.value = node.id
}
</script>

<template>
  <CanvasLayout>
    <template #header>
      <strong class="sample-canvas__title">Site map</strong>
      <span class="ds-muted">{{ siteMap.length }} pages</span>
      <UFieldGroup class="sample-canvas__zoom" size="sm">
        <UButton
          color="neutral"
          variant="outline"
          icon="i-lucide-minus"
          aria-label="Zoom out"
          :disabled="zoom <= 0.75"
          @click="zoom -= 0.25"
        />
        <UButton color="neutral" variant="outline" :label="`${zoom * 100}%`" @click="zoom = 1" />
        <UButton
          color="neutral"
          variant="outline"
          icon="i-lucide-plus"
          aria-label="Zoom in"
          :disabled="zoom >= 1.5"
          @click="zoom += 0.25"
        />
      </UFieldGroup>
    </template>

    <svg class="sample-canvas__svg" :viewBox="viewBox" role="group" aria-label="Site map">
      <defs>
        <pattern id="catalogue-dots" width="20" height="20" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="1" class="sample-canvas__dot" />
        </pattern>
      </defs>
      <rect
        x="-400"
        y="-400"
        :width="WIDTH + 800"
        :height="HEIGHT + 800"
        fill="url(#catalogue-dots)"
      />
      <path
        v-for="edge in edges"
        :key="edge.id"
        class="sample-canvas__edge"
        :d="`M ${edge.from.x} ${edge.from.y + NODE.h / 2} V ${(edge.from.y + edge.to.y) / 2} H ${edge.to.x} V ${edge.to.y - NODE.h / 2}`"
      />
      <g
        v-for="node in siteMap"
        :key="node.id"
        class="sample-canvas__node"
        :class="[`is-${node.status}`, { 'is-selected': node.id === selectedId }]"
        role="button"
        tabindex="0"
        :aria-label="`${node.title}, ${node.status}`"
        :aria-pressed="node.id === selectedId"
        @click="select(node)"
        @keydown.enter="select(node)"
      >
        <rect
          :x="node.x - NODE.w / 2"
          :y="node.y - NODE.h / 2"
          :width="NODE.w"
          :height="NODE.h"
          rx="8"
        />
        <circle :cx="node.x - NODE.w / 2 + 14" :cy="node.y" r="4" class="sample-canvas__status" />
        <text :x="node.x - NODE.w / 2 + 26" :y="node.y + 4">{{ node.title }}</text>
      </g>
    </svg>

    <template #overlay>
      <ul class="sample-canvas__legend sample-canvas__wide" aria-label="Legend">
        <li v-for="item in legend" :key="item.status" :class="`is-${item.status}`">
          <svg width="8" height="8" aria-hidden="true">
            <circle cx="4" cy="4" r="4" class="sample-canvas__status" />
          </svg>
          {{ item.label }}
        </li>
      </ul>
      <UPopover :content="{ side: 'top', align: 'start' }">
        <UButton
          class="sample-canvas__legend-button sample-canvas__narrow"
          icon="i-lucide-info"
          label="Legend"
          color="neutral"
          variant="outline"
          size="sm"
        />
        <template #content>
          <ul class="sample-canvas__legend-list" aria-label="Legend">
            <li v-for="item in legend" :key="item.status" :class="`is-${item.status}`">
              <svg width="8" height="8" aria-hidden="true">
                <circle cx="4" cy="4" r="4" class="sample-canvas__status" />
              </svg>
              {{ item.label }}
            </li>
          </ul>
        </template>
      </UPopover>
    </template>

    <template #panel>
      <div v-if="selected" class="ds-stack sample-canvas__panel">
        <div class="ds-row">
          <h3 class="sample-canvas__page">{{ selected.title }}</h3>
          <UBadge :color="statusColor[selected.status]" variant="soft" :label="selected.status" />
        </div>
        <UFormField label="Address">
          <UInput :model-value="`/${selected.id}`" icon="i-lucide-link" readonly class="w-full" />
        </UFormField>
        <USwitch v-model="inNav" label="Show in navigation" />
        <USeparator />
        <p class="ds-label">Child pages</p>
        <ul v-if="children.length" class="sample-canvas__children">
          <li v-for="child in children" :key="child.id">
            <UButton color="neutral" variant="link" :label="child.title" @click="select(child)" />
          </li>
        </ul>
        <p v-else class="ds-muted">None yet.</p>
        <UButton
          icon="i-lucide-file-plus"
          color="neutral"
          variant="outline"
          label="Add a child page"
          block
        />
      </div>
    </template>
  </CanvasLayout>
</template>

<style scoped>
.sample-canvas__title {
  font-family: var(--font-heading);
}
.sample-canvas__zoom {
  margin-left: auto;
}
.sample-canvas__svg {
  display: block;
  width: 100%;
  height: 100%;
  background: var(--color-bg);
}
.sample-canvas__dot {
  fill: var(--color-border);
}
.sample-canvas__edge {
  fill: none;
  stroke: var(--color-text-muted);
  stroke-width: 1.5;
}
.sample-canvas__node {
  cursor: pointer;
  outline: none;
}
.sample-canvas__node rect {
  fill: var(--color-surface);
  stroke: var(--color-border);
  stroke-width: 1.5;
}
.sample-canvas__node:hover rect {
  stroke: var(--color-text-muted);
}
.sample-canvas__node.is-selected rect,
.sample-canvas__node:focus-visible rect {
  stroke: var(--color-primary);
  stroke-width: 3;
}
.sample-canvas__node text {
  fill: var(--color-text);
  font-family: var(--font-sans);
  font-size: var(--text-xs);
}
.is-published .sample-canvas__status {
  fill: var(--color-success);
}
.is-review .sample-canvas__status {
  fill: var(--color-warning);
}
.is-draft .sample-canvas__status {
  fill: var(--color-text-muted);
}
.is-archived .sample-canvas__status {
  fill: var(--color-secondary);
}
.sample-canvas__legend {
  position: absolute;
  left: var(--space-3);
  bottom: var(--space-3);
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin: 0;
  padding: var(--space-2) var(--space-3);
  list-style: none;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  font-size: var(--text-xs);
}
.sample-canvas__legend li,
.sample-canvas__legend-list li {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
}
.sample-canvas__legend-button {
  position: absolute;
  left: var(--space-3);
  bottom: var(--space-3);
  background: var(--color-surface);
}
.sample-canvas__legend-list {
  display: grid;
  gap: var(--space-2);
  margin: 0;
  padding: var(--space-3);
  list-style: none;
  font-size: var(--text-xs);
}

/* --bp-md, CanvasLayout's own breakpoint: the full legend from there, the button below it. */
@container (max-width: 768px) {
  .sample-canvas__wide {
    display: none;
  }
}
@container (min-width: 769px) {
  .sample-canvas__narrow {
    display: none;
  }
}
.sample-canvas__panel {
  padding: var(--space-4);
}
.sample-canvas__page {
  margin: 0;
  font-family: var(--font-heading);
  font-size: var(--text-lg);
  font-weight: var(--weight-heading);
}
.sample-canvas__children {
  margin: 0;
  padding: 0;
  list-style: none;
}
</style>
