/**
 * Guard: `npm run frame -- canvas|shell` (scripts/frame.mjs) switches ShellView between the two
 * frames without losing the brand or the screens added with `npm run new -- view`, and the board
 * says which frame the app is on (AGENTS.md > Pick the frame first).
 */
import { describe, expect, it } from 'vitest'
import { read } from '@/__tests__/helpers'
import { applyFrame, describeFrame, frameOf, FRAMES } from '../../scripts/frame.mjs'

const frames = Object.fromEntries(
  FRAMES.map((frame) => [frame, read(`scripts/frames/${frame}/ShellView.vue`)]),
) as Record<(typeof FRAMES)[number], string>

/** A project's ShellView: named, with one screen added by the scaffolder. */
const project = applyFrame(frames.shell, frames.shell)
  .replace('__BRAND__', 'Runway Watch')
  .replace(
    '  // @scaffold:nav',
    "  { id: 'method', label: 'Method', icon: 'i-lucide-book-open' },\n  // @scaffold:nav",
  )

describe('frames', () => {
  it.each(FRAMES)('%s keeps the markers and slots the switch relies on', (frame) => {
    const text = frames[frame]
    expect(frameOf(text)).toBe(frame)
    expect(text).toContain('<span class="shell__brand">__BRAND__</span>')
    expect(text).toMatch(/^const sections = \[$/m)
    expect(text).toContain('// @scaffold:nav')
    expect(text).toContain('data-shell')
    expect(text).toContain('<RouterView />')
    expect(text).not.toContain('@demo:')
  })

  it('carries the brand and the screens over, both ways', () => {
    const canvas = applyFrame(project, frames.canvas)
    expect(frameOf(canvas)).toBe('canvas')
    expect(canvas).toContain('<span class="shell__brand">Runway Watch</span>')
    expect(canvas).toContain("{ id: 'method', label: 'Method', icon: 'i-lucide-book-open' },")
    expect(applyFrame(canvas, frames.shell)).toBe(project)
  })

  it('refuses a ShellView that still holds the demo, or lost its markers', () => {
    expect(() => applyFrame(`// @demo:start\n${project}`, frames.canvas)).toThrow(/init-project/)
    expect(() => applyFrame(project.replace('shell__brand', 'brand'), frames.canvas)).toThrow(
      /shell__brand/,
    )
    expect(() => applyFrame(project.replace('// @scaffold:nav', '//'), frames.canvas)).toThrow(
      /@scaffold:nav/,
    )
  })

  it('describes the frame on the board', () => {
    const mocks =
      "export const shellViews = [\n  {\n    name: 'ShellView',\n    description: 'Old.',\n  },\n]\n"
    const canvas = describeFrame(mocks, 'canvas')
    expect(canvas).toContain('CanvasLayout header')
    expect(describeFrame(canvas, 'shell')).toContain('AppShellLayout + AppNav + theme toggle')
    expect(canvas).not.toContain('Old.')
  })
})
