import { describe, expect, it } from 'vitest'
import { productColors } from './productColors'

describe('productColors', () => {
  it('lists the colors themes.css adds beyond the curated rows, once, in order', () => {
    const css = `
      :root, [data-theme='light'] { --color-bg: #fff; --color-noise-strong: var(--color-danger-800); --tint-strength: 8%; }
      [data-theme='dark'] { --color-bg: #000; --color-noise-strong: var(--color-danger-700); --color-map-edge: gray; }
      /* --color-commented: red; */
      :root { --color-primary-500: #123456; }
    `
    expect(productColors(css)).toEqual(['--color-noise-strong', '--color-map-edge'])
  })
})
