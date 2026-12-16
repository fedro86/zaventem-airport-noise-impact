/**
 * DOMAIN — a wind-only runway hint for Brussels Airport, to tell departure noise toward
 * Brussels (runway 25) from the eastern Flemish belt (07) or the cross runway (01/19).
 *
 * The rule, from the brief:
 * - under 3 kt the hint stays with 25 (calm);
 * - 25 is kept while its tailwind is at most 5 kt and no other runway has more than 2 kt of
 *   extra headwind over it;
 * - otherwise, the runway with the most headwind.
 * Wind only: the real choice also depends on gusts, wet runways, works, traffic and the
 * published preferential scheme, so this is a hint, not a forecast of runway use.
 */
import { RUNWAYS, RUNWAY_HEADING, type Runway } from '@/domain/airport'

/** Under this speed (kt) the hint stays with 25. */
export const CALM_KT = 3
/** The most tailwind (kt) 25 keeps. */
export const MAX_TAILWIND_25_KT = 5
/** The extra headwind (kt) another runway needs over 25 to take over. */
export const MAX_EXTRA_HEADWIND_KT = 2

/** Headwind (positive) or tailwind (negative) on a runway, in the wind's unit. */
export function headwind(speed: number, fromDeg: number, headingDeg: number): number {
  return speed * Math.cos(((fromDeg - headingDeg) * Math.PI) / 180)
}

export type RunwayHintReason = 'calm' | 'preferential' | 'wind'

export interface RunwayHint {
  runway: Runway
  reason: RunwayHintReason
  /** Headwind per runway end, kt (negative is tailwind). */
  headwinds: Record<Runway, number>
}

/** The hint for a wind blowing from `fromDeg` (true) at `speedKt`. */
export function runwayHint(fromDeg: number, speedKt: number): RunwayHint {
  const speed = Math.max(0, speedKt)
  const headwinds = Object.fromEntries(
    RUNWAYS.map((r) => [r, headwind(speed, fromDeg, RUNWAY_HEADING[r])]),
  ) as Record<Runway, number>
  if (speed < CALM_KT) return { runway: '25', reason: 'calm', headwinds }
  const tailwind25 = -headwinds['25']
  const extra = Math.max(
    ...RUNWAYS.filter((r) => r !== '25').map((r) => headwinds[r] - headwinds['25']),
  )
  if (tailwind25 <= MAX_TAILWIND_25_KT && extra <= MAX_EXTRA_HEADWIND_KT)
    return { runway: '25', reason: 'preferential', headwinds }
  // RUNWAYS is in tie-break order, so the first of equals wins.
  const runway = RUNWAYS.reduce((best, r) => (headwinds[r] > headwinds[best] ? r : best))
  return { runway, reason: 'wind', headwinds }
}
