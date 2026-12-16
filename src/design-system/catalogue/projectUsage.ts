/**
 * The project's own UI files, read as text at dev time, scanned for `<U*` tags.
 * Layers 2-5 only: the board itself and tests don't count as "in use".
 */
import { scanUsage } from './usage'

const sources = import.meta.glob<string>(
  [
    '/src/components/**/*.vue',
    '/src/patterns/**/*.vue',
    '/src/layouts/**/*.vue',
    '/src/views/**/*.vue',
  ],
  { query: '?raw', import: 'default', eager: true },
)

export const projectUsage: Record<string, string[]> = scanUsage(sources)
