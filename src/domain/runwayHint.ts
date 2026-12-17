/**
 * DOMAIN — a wind-only runway hint for Brussels Airport. It does not know the night rules, the
 * runway works or the traffic: it says which runway the wind alone favours, so departure noise
 * toward Brussels (25) can be told apart from the eastern Flemish belt (07) or the cross runway
 * (01/19).
 *
 * The rule: under CALM_KT the hint stays on the preferential runway, 25. Otherwise 25 is kept
 * while its tailwind is at most MAX_TAILWIND_KT and no other runway gets more than
 * HEADWIND_MARGIN_KT of extra headwind; else the runway with the most headwind wins.
 */
import { PREFERRED_RUNWAY, RUNWAYS, type RunwayId } from '@/domain/airport'

/** Below this wind speed the hint stays on 25, whatever the direction. */
export const CALM_KT = 3
/** The most tailwind 25 may have and still be kept. */
export const MAX_TAILWIND_KT = 5
/** How much more headwind another runway needs before it takes over from 25. */
export const HEADWIND_MARGIN_KT = 2

/** Why the hint names its runway. */
export type HintReason =
  /** Under CALM_KT: the preferential runway. */
  | 'calm'
  /** 25 is within both limits. */
  | 'preferred'
  /** 25 has more than MAX_TAILWIND_KT of tailwind. */
  | 'tailwind'
  /** Another runway has more than HEADWIND_MARGIN_KT of extra headwind. */
  | 'headwind'

export interface RunwayHint {
  runway: RunwayId
  reason: HintReason
  /** Headwind on each runway in knots (negative: tailwind). */
  headwindKt: Record<RunwayId, number>
  /** The runway (other than 25) with the most headwind, and how much more it has than 25. */
  bestOther: { runway: RunwayId; extraKt: number }
}

/** Headwind along `headingDeg` from a wind blowing from `fromDeg` at `speedKt` (negative: tail). */
export function headwindKt(fromDeg: number, speedKt: number, headingDeg: number): number {
  return speedKt * Math.cos(((fromDeg - headingDeg) * Math.PI) / 180)
}

export function runwayHint(fromDeg: number, speedKt: number): RunwayHint {
  const headwind = Object.fromEntries(
    RUNWAYS.map((rwy) => [rwy.id, headwindKt(fromDeg, speedKt, rwy.headingDeg)]),
  ) as Record<RunwayId, number>
  const others = RUNWAYS.filter((rwy) => rwy.id !== PREFERRED_RUNWAY).map((rwy) => rwy.id)
  const best = others.reduce((a, b) => (headwind[b] > headwind[a] ? b : a))
  const bestOther = { runway: best, extraKt: headwind[best] - headwind[PREFERRED_RUNWAY] }
  const result = (runway: RunwayId, reason: HintReason): RunwayHint => ({
    runway,
    reason,
    headwindKt: headwind,
    bestOther,
  })

  if (speedKt < CALM_KT) return result(PREFERRED_RUNWAY, 'calm')
  const tailwind = -headwind[PREFERRED_RUNWAY]
  if (tailwind > MAX_TAILWIND_KT) return result(best, 'tailwind')
  if (bestOther.extraKt > HEADWIND_MARGIN_KT) return result(best, 'headwind')
  return result(PREFERRED_RUNWAY, 'preferred')
}
