/**
 * DOMAIN — the wind-only runway hint. It tells departure noise toward Brussels (runway 25)
 * apart from the eastern Flemish belt (runway 07) or the cross runway (01/19). Wind only: the
 * real choice also weighs traffic, works, time of day and the preferential runway scheme.
 *
 * Rule: below CALM_KT the hint stays with 25. Otherwise 25 is kept when it has at most
 * MAX_TAILWIND_KT of tailwind and no other runway has more than HEADWIND_MARGIN_KT of extra
 * headwind; else the runway with the most headwind.
 */

export const CALM_KT = 3
export const MAX_TAILWIND_KT = 5
export const HEADWIND_MARGIN_KT = 2

export type RunwayId = '25' | '07' | '01' | '19'

/** Departure headings of each runway direction (true, degrees, rounded). */
export const RUNWAY_HEADINGS: Record<RunwayId, number> = {
  '25': 245,
  '07': 65,
  '01': 15,
  '19': 195,
}

/** The order the hint weighs the others in, when two have the same headwind. */
const OTHERS: RunwayId[] = ['07', '19', '01']

/** Where departures from each runway send their noise first. */
export const RUNWAY_TOWARD: Record<RunwayId, string> = {
  '25': 'west, toward Brussels',
  '07': 'east, over the Flemish belt',
  '01': 'north, toward Vilvoorde and Mechelen',
  '19': 'south, toward the east of Brussels',
}

export type RunwayReason = 'calm' | 'preferred' | 'tailwind' | 'headwind'

export interface RunwayHint {
  runway: RunwayId
  reason: RunwayReason
  /** Headwind on each runway in knots (negative: tailwind). */
  headwindKt: Record<RunwayId, number>
}

/** Headwind component (knots, negative for a tailwind) of a wind from `fromDeg` on a heading. */
export function headwind(fromDeg: number, speedKt: number, headingDeg: number): number {
  return speedKt * Math.cos(((fromDeg - headingDeg) * Math.PI) / 180)
}

/** The runway the wind alone favours, for a wind from `fromDeg` at `speedKt`. */
export function runwayHint(fromDeg: number, speedKt: number): RunwayHint {
  const speed = Math.max(0, speedKt)
  const headwindKt = Object.fromEntries(
    (Object.keys(RUNWAY_HEADINGS) as RunwayId[]).map((id) => [
      id,
      // Rounded to a millionth of a knot, so two runways at the same angle tie exactly.
      Math.round(headwind(fromDeg, speed, RUNWAY_HEADINGS[id]) * 1e6) / 1e6,
    ]),
  ) as Record<RunwayId, number>

  if (speed < CALM_KT) return { runway: '25', reason: 'calm', headwindKt }

  const on25 = headwindKt['25']
  const tailwindOk = -on25 <= MAX_TAILWIND_KT
  const marginOk = OTHERS.every((id) => headwindKt[id] - on25 <= HEADWIND_MARGIN_KT)
  if (tailwindOk && marginOk) return { runway: '25', reason: 'preferred', headwindKt }

  const best = OTHERS.reduce((a, b) => (headwindKt[b] > headwindKt[a] ? b : a))
  return { runway: best, reason: tailwindOk ? 'headwind' : 'tailwind', headwindKt }
}
