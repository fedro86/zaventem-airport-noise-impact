/**
 * DOMAIN — the wind-only runway hint: which runway direction the wind favours at EBBR, so that
 * departure noise toward Brussels (25) can be told apart from the eastern Flemish belt (07) or
 * the cross runway (01/19). Wind only: no traffic, no schedule, no noise rules, no ATC.
 *
 * The rule, as the product states it:
 * - under CALM_KT the hint stays with 25;
 * - 25 is kept while it has at most MAX_TAILWIND_KT of tailwind and no other runway has more
 *   than HEADWIND_MARGIN_KT of extra headwind;
 * - otherwise the runway with the most headwind.
 */
import { PREFERRED_RUNWAY, RUNWAYS, type RunwayId } from '@/domain/airport'

/** Below this wind speed the hint stays with the preferential runway. */
export const CALM_KT = 3
/** The most tailwind runway 25 is kept with. */
export const MAX_TAILWIND_KT = 5
/** How much more headwind another runway may offer before 25 gives way. */
export const HEADWIND_MARGIN_KT = 2

export type HintReason =
  /** Wind under CALM_KT: 25. */
  | 'calm'
  /** 25 within its limits. */
  | 'preferred'
  /** 25 has too much tailwind. */
  | 'tailwind'
  /** Another runway has much more headwind than 25. */
  | 'headwind'

export interface RunwayHint {
  runway: RunwayId
  reason: HintReason
  /** Headwind on each runway in knots (negative: tailwind). */
  headwindKt: Record<RunwayId, number>
  /** Tailwind on 25 in knots (negative: headwind). */
  tailwind25Kt: number
  /** The other runway with the most headwind, and how much more it has than 25. */
  rival: RunwayId
  extraHeadwindKt: number
}

/** The wind component along a runway: positive is headwind, negative tailwind. */
export function headwindKt(windFromDeg: number, speedKt: number, runwayHeadingDeg: number): number {
  return speedKt * Math.cos(((windFromDeg - runwayHeadingDeg) * Math.PI) / 180)
}

/** The hint for a wind blowing from `windFromDeg` (degrees true) at `speedKt` knots. */
export function runwayHint(windFromDeg: number, speedKt: number): RunwayHint {
  const speed = Math.max(0, speedKt)
  // One way of writing each direction, so ties between runways break the same way.
  const from = ((windFromDeg % 360) + 360) % 360
  const headwind = Object.fromEntries(
    RUNWAYS.map((runway) => [runway.id, headwindKt(from, speed, runway.headingDeg)]),
  ) as Record<RunwayId, number>
  const preferred = headwind[PREFERRED_RUNWAY]
  const others = RUNWAYS.filter((runway) => runway.id !== PREFERRED_RUNWAY)
  const rival = others.reduce((best, runway) =>
    headwind[runway.id] > headwind[best.id] ? runway : best,
  ).id
  const base = {
    headwindKt: headwind,
    tailwind25Kt: -preferred,
    rival,
    extraHeadwindKt: headwind[rival] - preferred,
  }

  if (speed < CALM_KT) return { ...base, runway: PREFERRED_RUNWAY, reason: 'calm' }
  const tailwindOk = -preferred <= MAX_TAILWIND_KT
  const marginOk = headwind[rival] - preferred <= HEADWIND_MARGIN_KT
  if (tailwindOk && marginOk) return { ...base, runway: PREFERRED_RUNWAY, reason: 'preferred' }
  return { ...base, runway: rival, reason: tailwindOk ? 'headwind' : 'tailwind' }
}

/** One decimal: enough to agree with the thresholds near them. */
const kt = (value: number) => `${(Math.round(value * 10) / 10).toFixed(1)} kt`

/** The numbers behind a hint, in one sentence, with the thresholds they are compared with. */
export function explainHint(hint: RunwayHint): string {
  switch (hint.reason) {
    case 'calm':
      return `Wind under ${CALM_KT} kt: the hint stays with ${PREFERRED_RUNWAY}.`
    case 'preferred':
      return `${kt(Math.max(0, hint.tailwind25Kt))} of tailwind on ${PREFERRED_RUNWAY} (limit ${MAX_TAILWIND_KT} kt); ${hint.rival} would add ${kt(Math.max(0, hint.extraHeadwindKt))} of headwind (margin ${HEADWIND_MARGIN_KT} kt).`
    case 'tailwind':
      return `${kt(hint.tailwind25Kt)} of tailwind on ${PREFERRED_RUNWAY}, over the ${MAX_TAILWIND_KT} kt limit; ${hint.runway} has the most headwind.`
    case 'headwind':
      return `${hint.runway} has ${kt(hint.extraHeadwindKt)} more headwind than ${PREFERRED_RUNWAY}, over the ${HEADWIND_MARGIN_KT} kt margin.`
  }
}
