/**
 * Board cases: how one component or pattern shows on the board, written as data next to the
 * board instead of as a hand-made section in a tab (AGENTS.md > Keep the board in sync).
 *
 *   // src/design-system/cases/patterns/WindNow.ts
 *   export default defineCases(WindNow, {
 *     description: 'The wind now and the runway it favours.',
 *     cases: [
 *       { name: 'westerly', props: { directionDeg: 240, speedKt: 14 } },
 *       { name: 'calm', props: { directionDeg: 0, speedKt: 2 } },
 *     ],
 *   })
 *
 * Each file in `cases/components/` or `cases/patterns/` becomes a section of that tab, titled
 * with the file name (CaseSections.vue). The props are type-checked against the component; its
 * events are logged under the section, and `update:x` writes `x` back, so a v-model works.
 * A section that needs more (a live switcher, a mock search) stays hand-written in the tab.
 */
import type { Component } from 'vue'

/** The props a component accepts, as a template would pass them. */
export type PropsOf<C> = C extends abstract new (...args: never) => { $props: infer P }
  ? P
  : Record<string, unknown>

export interface BoardCase<P> {
  /** What this case shows: a variant, a state, an edge ("calm, no gust"). */
  name: string
  props: P
  /** Text for the default slot, when the component has one. */
  slot?: string
}

export interface BoardCases<P = Record<string, unknown>> {
  component: Component
  /** One or two sentences: what it is for, its events, what to notice between the cases. */
  description: string
  /** 'row' (default) puts the cases side by side; 'stack' gives each the full width (tables, maps). */
  arrange?: 'row' | 'stack'
  cases: BoardCase<P>[]
}

export function defineCases<C extends Component>(
  component: C,
  spec: Omit<BoardCases<PropsOf<C>>, 'component'>,
): BoardCases {
  return { component, ...spec } as BoardCases
}
