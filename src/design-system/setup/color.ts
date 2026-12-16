/**
 * Color math for the design setup: hex <-> OKLCH, palette steps and WCAG contrast.
 * Pure functions with no DOM access, used by the Setup tab and by src/__tests__/contrast.test.ts.
 * Palettes are derived here, deterministically, so they never have to be invented by hand.
 */

export interface Oklch {
  l: number
  c: number
  h: number
}

const HEX = /^#([0-9a-f]{6})$/i

export function isHex(value: string): boolean {
  return HEX.test(value.trim())
}

function toLinear(channel: number): number {
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
}

function fromLinear(channel: number): number {
  return channel <= 0.0031308 ? channel * 12.92 : 1.055 * channel ** (1 / 2.4) - 0.055
}

function hexToLinearRgb(hex: string): [number, number, number] {
  const match = HEX.exec(hex.trim())
  if (!match) throw new Error(`Not a #rrggbb color: ${hex}`)
  const n = parseInt(match[1]!, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => toLinear(v / 255)) as [
    number,
    number,
    number,
  ]
}

export function hexToOklch(hex: string): Oklch {
  const [r, g, b] = hexToLinearRgb(hex)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  const c = Math.hypot(A, B)
  const h = ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360
  return { l: L, c, h }
}

function oklchToLinearRgb({ l: L, c, h }: Oklch): [number, number, number] {
  const rad = (h * Math.PI) / 180
  const A = c * Math.cos(rad)
  const B = c * Math.sin(rad)
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
}

const inGamut = (rgb: number[]) => rgb.every((v) => v >= -1e-4 && v <= 1 + 1e-4)

/** OKLCH to #rrggbb. Out-of-gamut colors keep lightness and hue and lose chroma. */
export function oklchToHex(color: Oklch): string {
  const l = Math.min(1, Math.max(0, color.l))
  let lo = 0
  let hi = color.c
  let rgb = oklchToLinearRgb({ ...color, l })
  if (!inGamut(rgb)) {
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2
      if (inGamut(oklchToLinearRgb({ l, c: mid, h: color.h }))) lo = mid
      else hi = mid
    }
    rgb = oklchToLinearRgb({ l, c: lo, h: color.h })
  }
  return (
    '#' +
    rgb
      .map((v) =>
        Math.round(Math.min(1, Math.max(0, fromLinear(v))) * 255)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}

/** Moves a color's lightness by `dl` (and scales its chroma), keeping its hue. */
export function shade(hex: string, dl: number, chromaScale = 1): string {
  const base = hexToOklch(hex)
  return oklchToHex({
    l: Math.min(0.97, Math.max(0.12, base.l + dl)),
    c: base.c * chromaScale,
    h: base.h,
  })
}

/** WCAG 2 relative luminance of a #rrggbb color. */
export function luminance(hex: string): number {
  const [r, g, b] = hexToLinearRgb(hex)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG 2 contrast ratio between two #rrggbb colors (1 to 21). */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}
