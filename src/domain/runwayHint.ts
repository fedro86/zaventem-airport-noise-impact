/**
 * DOMAIN — a wind-only runway hint for EBBR. Runway 25 (departures toward Brussels) is kept
 * while its tailwind is at most `MAX_TAILWIND_KT` and no other runway has more than
 * `HEADWIND_MARGIN_KT` of extra headwind; under `CALM_KT` it stays with 25. Otherwise the runway
 * with the most headwind. Wind only: no traffic, no runway works, no noise rules of the day.
 */
import { PREFERRED_RUNWAY, RUNWAYS, type RunwayId } from '@/domain/airport'

/** Under this wind speed the hint stays with the preferred runway. */
export const CALM_KT = 3
/** The most tailwind the preferred runway keeps. */
export const MAX_TAILWIND_KT = 5
/** Extra headwind another runway needs over the preferred one to take over. */
export const HEADWIND_MARGIN_KT = 2

/** Headwind component (negative: tailwind) of a wind blowing FROM `fromDeg` on a heading. */
export function headwindKt(fromDeg: number, speedKt: number, headingDeg: number): number {
  return speedKt * Math.cos(((fromDeg - headingDeg) * Math.PI) / 180)
}

export type HintReason = 'calm' | 'preferred' | 'tailwind' | 'headwind'

export interface RunwayHint {
  runway: RunwayId
  reason: HintReason
  /** Headwind on each runway direction (negative: tailwind), knots. */
  headwinds: Record<RunwayId, number>
}

export function runwayHint(fromDeg: number, speedKt: number): RunwayHint {
  const headwinds = Object.fromEntries(
    RUNWAYS.map((runway) => [runway.id, headwindKt(fromDeg, speedKt, runway.headingDeg)]),
  ) as Record<RunwayId, number>
  if (speedKt < CALM_KT) return { runway: PREFERRED_RUNWAY, reason: 'calm', headwinds }
  const preferred = headwinds[PREFERRED_RUNWAY]
  const best = RUNWAYS.reduce((a, b) => (headwinds[b.id] > headwinds[a.id] ? b : a)).id
  const tailwindOk = -preferred <= MAX_TAILWIND_KT
  const othersClose = headwinds[best] - preferred <= HEADWIND_MARGIN_KT
  if (tailwindOk && othersClose) return { runway: PREFERRED_RUNWAY, reason: 'preferred', headwinds }
  return { runway: best, reason: tailwindOk ? 'headwind' : 'tailwind', headwinds }
}
