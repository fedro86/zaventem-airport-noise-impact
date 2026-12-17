<script setup lang="ts">
/**
 * Renders every cases file of one layer (src/design-system/cases/<layer>/*.ts, see ../cases.ts)
 * as a board section: the file name as title, the description, then each case with its label.
 * Every event the component declares is logged under its section; `update:x` also writes `x`
 * into that case's props, so v-model components stay interactive.
 */
import { camelize, h, reactive, ref, toHandlerKey, type Component } from 'vue'
import type { BoardCases } from '../cases'

const props = defineProps<{ layer: 'components' | 'patterns' }>()

const files = {
  components: import.meta.glob<BoardCases>('../cases/components/*.ts', {
    eager: true,
    import: 'default',
  }),
  patterns: import.meta.glob<BoardCases>('../cases/patterns/*.ts', {
    eager: true,
    import: 'default',
  }),
}

/** Events a compiled SFC declares (defineEmits / defineModel). */
function declaredEvents(component: unknown): string[] {
  const emits = (component as { emits?: string[] | Record<string, unknown> }).emits
  return Array.isArray(emits) ? emits : Object.keys(emits ?? {})
}

const format = (value: unknown) => {
  try {
    return JSON.stringify(value) ?? String(value)
  } catch {
    return String(value)
  }
}

/** One case: the component with its props and listeners, and a default slot only if given. */
const RenderCase = (attrs: { of: Component; bindings: Record<string, unknown>; text?: string }) =>
  h(attrs.of, attrs.bindings, attrs.text === undefined ? undefined : { default: () => attrs.text })

const sections = Object.entries(files[props.layer])
  .map(([path, spec]) => {
    const title = path.slice(path.lastIndexOf('/') + 1, -'.ts'.length)
    const log = ref<string[]>([])
    const events = declaredEvents(spec.component)
    const cases = spec.cases.map((item) => {
      const state = reactive({ ...(item.props as Record<string, unknown>) })
      const listeners = Object.fromEntries(
        events.map((event) => [
          toHandlerKey(camelize(event)),
          (...args: unknown[]) => {
            log.value = [`${item.name}: ${event}(${args.map(format).join(', ')})`, ...log.value]
            if (event.startsWith('update:')) state[event.slice('update:'.length)] = args[0]
          },
        ]),
      )
      return { name: item.name, slot: item.slot, state, listeners }
    })
    return { title, spec, cases, log }
  })
  .sort((a, b) => a.title.localeCompare(b.title))
</script>

<template>
  <section
    v-for="section in sections"
    :key="section.title"
    class="ds-section"
    :data-case-section="section.title"
  >
    <h2>{{ section.title }}</h2>
    <p class="ds-muted">{{ section.spec.description }}</p>
    <div :class="section.spec.arrange === 'stack' ? 'ds-stack' : 'ds-row case-sections__row'">
      <div v-for="item in section.cases" :key="item.name" class="ds-card case-sections__case">
        <span class="ds-label">{{ item.name }}</span>
        <RenderCase
          :of="section.spec.component"
          :bindings="{ ...item.state, ...item.listeners }"
          :text="item.slot"
        />
      </div>
    </div>
    <p v-if="section.log.value.length" class="ds-event-log" aria-live="polite">
      {{ section.log.value.slice(0, 3).join(' · ') }}
    </p>
  </section>
</template>

<style scoped>
.case-sections__row {
  align-items: flex-start;
}
.case-sections__case {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
  max-width: 100%;
}
</style>
