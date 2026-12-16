/**
 * DOMAIN — a wind-only hint of which runway Brussels Airport (EBBR) is likely to use.
 *
 * Runway 25 (departures climbing west toward Brussels) is the preferential runway. It is kept
 * while its tailwind is at most 5 kt and no other runway would get more than 2 kt of extra
 * headwind. Below 3 kt the wind is too light to matter and the hint stays on 25. Otherwise the
 * runway with the most headwind is hinted. Wind only: no schedule, no night regime, no
 * visibility. Tested in windRunway.test.ts.
 */
import { normalizeDegrees } from '@/domain/geo'

export type RunwayId = '25' | '07' | '01' | '19'

export interface Runway {
  id: RunwayId
  /** Magnetic heading rounded to the runway number's direction, degrees. */
  headingDeg: number
  /** The tag shown in the forecast. */
  tag: string
  /** Where the departure noise of this runway goes. */
  description: string
}

/** In preference order: ties go to the first. */
export const RUNWAYS: readonly Runway[] = [
  {
    id: '25',
    headingDeg: 245,
    tag: '25',
    description: 'Departures climb out west, toward Brussels.',
  },
  {
    id: '07',
    headingDeg: 65,
    tag: '07',
    description: 'Departures head east, over the Flemish belt (Kortenberg, Kampenhout).',
  },
  {
    id: '01',
    headingDeg: 15,
    tag: '01/19',
    description: 'Cross runway: departures head north, over the northern belt.',
  },
  {
    id: '19',
    headingDeg: 195,
    tag: '01/19',
    description: 'Cross runway: departures head south, over the north-east of Brussels.',
  },
]

export const PREFERRED: RunwayId = '25'
/** Below this wind speed (kt) the hint stays on the preferred runway. */
export const CALM_BELOW_KT = 3
/** Most tailwind (kt) the preferred runway is kept with. */
export const MAX_TAILWIND_KT = 5
/** Extra headwind (kt) another runway must offer before it is hinted instead. */
export const HEADWIND_MARGIN_KT = 2

/** Headwind (positive) or tailwind (negative) component in kt, for wind from `fromDeg`. */
export function headwindKt(fromDeg: number, speedKt: number, runwayHeadingDeg: number): number {
  const angle = ((fromDeg - runwayHeadingDeg) * Math.PI) / 180
  return speedKt * Math.cos(angle)
}

export type RunwayReason = 'calm' | 'preferred' | 'wind'

export interface RunwayHint {
  runway: Runway
  reason: RunwayReason
  /** Headwind (kt, negative for tailwind) on each runway. */
  headwinds: Record<RunwayId, number>
}

const runway = (id: RunwayId) => RUNWAYS.find((r) => r.id === id)!

/** The runway the wind alone points to; see the module comment for the rule. */
export function runwayHint(fromDeg: number, speedKt: number): RunwayHint {
  const from = normalizeDegrees(fromDeg)
  const speed = Math.max(0, speedKt)
  const headwinds = Object.fromEntries(
    RUNWAYS.map((r) => [r.id, headwindKt(from, speed, r.headingDeg)]),
  ) as Record<RunwayId, number>
  if (speed < CALM_BELOW_KT) return { runway: runway(PREFERRED), reason: 'calm', headwinds }
  const preferred = headwinds[PREFERRED]
  const othersBetter = RUNWAYS.some(
    (r) => r.id !== PREFERRED && headwinds[r.id] > preferred + HEADWIND_MARGIN_KT,
  )
  if (-preferred <= MAX_TAILWIND_KT && !othersBetter)
    return { runway: runway(PREFERRED), reason: 'preferred', headwinds }
  const best = RUNWAYS.reduce((a, b) => (headwinds[b.id] > headwinds[a.id] ? b : a))
  return { runway: best, reason: 'wind', headwinds }
}
