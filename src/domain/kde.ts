/**
 * DOMAIN — Gaussian kernel density on a pixel grid. Pure functions, no DOM: the map component
 * projects the noise sources to pixels and paints the returned intensities.
 */

export interface PixelKernel {
  /** Centre, in pixels of the drawing surface. */
  x: number
  y: number
  weight: number
  /** One standard deviation, in pixels. */
  sigmaPx: number
}

export interface DensityGrid {
  cols: number
  rows: number
  /** Size of one cell in pixels. */
  cell: number
  /** Summed kernel values at each cell centre, row by row. */
  values: Float32Array
}

/** Kernels are cut off at this many standard deviations (exp(-4.5) ≈ 1 %). */
export const CUTOFF_SIGMAS = 3

/**
 * Sums unnormalised Gaussian kernels (peak = weight) on a grid of `cell`-pixel cells. The peak
 * does not depend on sigma, so the colours do not change with the zoom level.
 */
export function densityGrid(
  width: number,
  height: number,
  cell: number,
  kernels: PixelKernel[],
): DensityGrid {
  const cols = Math.max(0, Math.ceil(width / cell))
  const rows = Math.max(0, Math.ceil(height / cell))
  const values = new Float32Array(cols * rows)
  for (const k of kernels) {
    if (!(k.weight > 0) || !(k.sigmaPx > 0)) continue
    const reach = k.sigmaPx * CUTOFF_SIGMAS
    const c0 = Math.max(0, Math.floor((k.x - reach) / cell))
    const c1 = Math.min(cols - 1, Math.ceil((k.x + reach) / cell))
    const r0 = Math.max(0, Math.floor((k.y - reach) / cell))
    const r1 = Math.min(rows - 1, Math.ceil((k.y + reach) / cell))
    const twoSigma2 = 2 * k.sigmaPx * k.sigmaPx
    for (let r = r0; r <= r1; r++) {
      const dy = (r + 0.5) * cell - k.y
      for (let c = c0; c <= c1; c++) {
        const dx = (c + 0.5) * cell - k.x
        const d2 = dx * dx + dy * dy
        if (d2 > reach * reach) continue
        values[r * cols + c]! += k.weight * Math.exp(-d2 / twoSigma2)
      }
    }
  }
  return { cols, rows, cell, values }
}

/** Density at which the field reaches about 63 % of full colour. */
export const SATURATION = 1.6

/** Maps a summed density to 0..1 smoothly: never clips, always rises. */
export function intensity(density: number): number {
  return density > 0 ? 1 - Math.exp(-density / SATURATION) : 0
}

export type Rgb = [number, number, number]

/** #rgb or #rrggbb to [r, g, b]; null when the string is not a hex colour. */
export function hexToRgb(value: string): Rgb | null {
  const hex = value.trim().replace(/^#/, '')
  const full =
    hex.length === 3
      ? hex
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : hex
  if (!/^[0-9a-f]{6}$/i.test(full)) return null
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as Rgb
}

/**
 * Colour and opacity for an intensity in 0..1, on a ramp of colours from faint (first) to strong
 * (last). Below `floor` the cell stays transparent, so the base map shows through.
 */
export function rampColor(
  value: number,
  ramp: Rgb[],
  floor = 0.04,
): { rgb: Rgb; alpha: number } | null {
  if (value < floor || ramp.length === 0) return null
  const v = Math.min(1, value)
  const position = v * (ramp.length - 1)
  const i = Math.min(ramp.length - 2, Math.floor(position))
  const t = ramp.length === 1 ? 0 : position - i
  const a = ramp[Math.max(0, i)]!
  const b = ramp[Math.min(ramp.length - 1, i + 1)]!
  const rgb = a.map((channel, n) => Math.round(channel + (b[n]! - channel) * t)) as Rgb
  return { rgb, alpha: Math.min(0.85, 0.15 + v * 0.75) }
}
