import { describe, expect, it } from 'vitest'
import { densityGrid, hexToRgb, intensity, rampColor, type Rgb } from '@/domain/kde'

const at = (grid: ReturnType<typeof densityGrid>, col: number, row: number) =>
  grid.values[row * grid.cols + col]!

describe('densityGrid', () => {
  it('sizes the grid by cells', () => {
    const grid = densityGrid(101, 40, 10, [])
    expect([grid.cols, grid.rows, grid.values.length]).toEqual([11, 4, 44])
  })

  it('peaks at the kernel weight and falls as a Gaussian', () => {
    const grid = densityGrid(100, 100, 1, [{ x: 50.5, y: 50.5, weight: 2, sigmaPx: 10 }])
    expect(at(grid, 50, 50)).toBeCloseTo(2)
    expect(at(grid, 60, 50)).toBeCloseTo(2 * Math.exp(-0.5), 4)
    expect(at(grid, 70, 50)).toBeCloseTo(2 * Math.exp(-2), 4)
  })

  it('cuts kernels off at three sigmas', () => {
    const grid = densityGrid(100, 100, 1, [{ x: 50.5, y: 50.5, weight: 1, sigmaPx: 10 }])
    expect(at(grid, 50 + 31, 50)).toBe(0)
    expect(at(grid, 50 + 29, 50)).toBeGreaterThan(0)
  })

  it('sums overlapping kernels and ignores invalid ones', () => {
    const k = { x: 5, y: 5, weight: 1, sigmaPx: 3 }
    const one = densityGrid(10, 10, 1, [k])
    const two = densityGrid(10, 10, 1, [
      k,
      k,
      { ...k, weight: 0 },
      { ...k, sigmaPx: 0 },
      { ...k, weight: Number.NaN },
    ])
    expect(at(two, 4, 4)).toBeCloseTo(2 * at(one, 4, 4))
  })

  it('handles kernels outside the surface', () => {
    const grid = densityGrid(10, 10, 1, [{ x: -500, y: 5, weight: 1, sigmaPx: 2 }])
    expect(grid.values.every((v) => v === 0)).toBe(true)
  })
})

describe('intensity and colour', () => {
  const ramp: Rgb[] = [
    [255, 230, 200],
    [90, 0, 0],
  ]

  it('maps density to 0..1, always rising', () => {
    expect(intensity(0)).toBe(0)
    expect(intensity(-1)).toBe(0)
    expect(intensity(0.5)).toBeLessThan(intensity(1))
    expect(intensity(100)).toBeLessThanOrEqual(1)
  })

  it('is transparent below the floor, pale where faint and dark red where strong', () => {
    expect(rampColor(0.01, ramp)).toBeNull()
    expect(rampColor(0.05, ramp)!.rgb[0]).toBeGreaterThan(240)
    const strong = rampColor(1, ramp)!
    expect(strong.rgb).toEqual([90, 0, 0])
    expect(strong.alpha).toBeGreaterThan(rampColor(0.2, ramp)!.alpha)
    expect(rampColor(0.5, [])).toBeNull()
  })

  it('parses hex colours', () => {
    expect(hexToRgb('#fdddc6')).toEqual([253, 221, 198])
    expect(hexToRgb(' #abc ')).toEqual([170, 187, 204])
    expect(hexToRgb('oklch(0.5 0.1 30)')).toBeNull()
  })
})
