<script setup lang="ts">
/**
 * PATTERN (layer 3) — navigation list on Nuxt UI's UNavigationMenu; props + emit only.
 * It renders plain links and emits `navigate`: the view decides what navigating means
 * (vue-router, analytics, ...). Modified clicks (cmd/ctrl/shift/alt, middle button) keep the
 * browser default so "open in new tab" still works. Plain left-clicks are always
 * intercepted, so consumers must listen to `@navigate`: without a listener the links are inert.
 * Showcased in src/design-system/tabs/PatternsTab.vue.
 */
import { computed } from 'vue'
import type { NavigationMenuItem } from '@nuxt/ui'

export interface NavItem {
  id: string
  label: string
  href: string
  icon?: string
  active?: boolean
}

const props = withDefaults(
  defineProps<{
    items: NavItem[]
    label?: string
    /** `vertical` for a sidebar (frame "shell"), `horizontal` for a header (frame "canvas"). */
    orientation?: 'vertical' | 'horizontal'
  }>(),
  { label: 'Main', orientation: 'vertical' },
)

const emit = defineEmits<{ navigate: [id: string] }>()

function onSelect(event: Event, item: NavItem) {
  const click = (event as CustomEvent<{ originalEvent?: MouseEvent }>).detail?.originalEvent
  if (click) {
    if (click.defaultPrevented || click.button !== 0) return
    if (click.metaKey || click.ctrlKey || click.shiftKey || click.altKey) return
    click.preventDefault()
  }
  event.preventDefault()
  emit('navigate', item.id)
}

const menu = computed<NavigationMenuItem[]>(() =>
  props.items.map((item) => ({
    label: item.label,
    icon: item.icon,
    to: item.href,
    active: item.active,
    // Without the router, Nuxt UI only styles the active link: tell assistive tech (and the
    // Bombadil spec in bombadil/spec.ts) which page is the current one.
    'aria-current': item.active ? ('page' as const) : undefined,
    onSelect: (event: Event) => onSelect(event, item),
  })),
)
</script>

<template>
  <UNavigationMenu :items="menu" :orientation="orientation" :aria-label="label" />
</template>
