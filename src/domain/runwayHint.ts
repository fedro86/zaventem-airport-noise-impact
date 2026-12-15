/**
 * Wind-only runway hint for Brussels Airport (EBBR / Zaventem).
 *
 * Rule:
 * - Under 3 kt, the hint stays with Runway 25 (preferential configuration).
 * - Runway 25 is kept when it has at most 5 kt of tailwind AND no other runway
 *   (07, 01, 19) has more than 2 kt of extra headwind compared to Runway 25.
 * - Otherwise, the runway with the strongest headwind component is selected.
 */
import { normalizeDegrees, roundTo } from './units'
import type { RunwayGroup, RunwayHint, RunwayId } from './types'

const DEG_TO_RAD = Math.PI / 180

/** Nominal runway takeoff/landing headings for EBBR. */
export const EBBR_RUNWAY_HEADINGS: Record<RunwayId, number> = {
  '25': 250,
  '07': 70,
  '01': 10,
  '19': 190,
}

export const RUNWAY_CORRIDORS: Record<RunwayId, { group: RunwayGroup; corridor: string }> = {
  '25': { group: '25', corridor: 'Departures toward Brussels & west' },
  '07': { group: '07', corridor: 'Departures toward eastern Flemish belt' },
  '01': { group: '01/19', corridor: 'Cross-runway (north corridor)' },
  '19': { group: '01/19', corridor: 'Cross-runway (south corridor)' },
}

export const CALM_WIND_THRESHOLD_KT = 3
export const RWY25_MAX_TAILWIND_KT = 5
export const OTHER_RUNWAY_EXTRA_HEADWIND_KT = 2

/**
 * Wind component along a runway heading (positive = headwind, negative = tailwind).
 * `windFromDeg` is the meteorological direction the wind is blowing FROM.
 */
export function headwindComponentKt(
  windFromDeg: number,
  windSpeedKt: number,
  runwayHeadingDeg: number,
): number {
  const angleRad = (normalizeDegrees(windFromDeg) - normalizeDegrees(runwayHeadingDeg)) * DEG_TO_RAD
  return windSpeedKt * Math.cos(angleRad)
}

/**
 * Crosswind magnitude (always non-negative) relative to a runway heading.
 */
export function crosswindComponentKt(
  windFromDeg: number,
  windSpeedKt: number,
  runwayHeadingDeg: number,
): number {
  const angleRad = (normalizeDegrees(windFromDeg) - normalizeDegrees(runwayHeadingDeg)) * DEG_TO_RAD
  return Math.abs(windSpeedKt * Math.sin(angleRad))
}

function buildHint(
  runway: RunwayId,
  windFromDeg: number,
  windSpeedKt: number,
  reason: string,
): RunwayHint {
  const heading = EBBR_RUNWAY_HEADINGS[runway]
  const hw = headwindComponentKt(windFromDeg, windSpeedKt, heading)
  const cw = crosswindComponentKt(windFromDeg, windSpeedKt, heading)
  const meta = RUNWAY_CORRIDORS[runway]

  return {
    runway,
    group: meta.group,
    tag: `RWY ${runway}`,
    corridor: meta.corridor,
    headwindKt: roundTo(Math.max(0, hw), 1),
    tailwindKt: roundTo(Math.max(0, -hw), 1),
    crosswindKt: roundTo(cw, 1),
    reason,
  }
}

/**
 * Computes the wind-only runway hint at EBBR from wind direction (degrees FROM) and speed (knots).
 */
export function computeRunwayHint(windFromDeg: number, windSpeedKt: number): RunwayHint {
  const speed = Number.isFinite(windSpeedKt) ? Math.max(0, windSpeedKt) : 0
  const dir = Number.isFinite(windFromDeg) ? normalizeDegrees(windFromDeg) : 250

  if (speed < CALM_WIND_THRESHOLD_KT) {
    return buildHint(
      '25',
      dir,
      speed,
      `Light wind (${roundTo(speed, 1)} kt < 3 kt) — stays with preferential Runway 25.`,
    )
  }

  const hw25 = headwindComponentKt(dir, speed, EBBR_RUNWAY_HEADINGS['25'])
  const tailwind25 = Math.max(0, -hw25)

  const others: RunwayId[] = ['07', '01', '19']
  let bestOther: { id: RunwayId; headwind: number } = {
    id: '07',
    headwind: headwindComponentKt(dir, speed, EBBR_RUNWAY_HEADINGS['07']),
  }
  for (const id of others) {
    const hw = headwindComponentKt(dir, speed, EBBR_RUNWAY_HEADINGS[id])
    if (hw > bestOther.headwind) {
      bestOther = { id, headwind: hw }
    }
  }

  const extraHeadwind = bestOther.headwind - hw25
  if (tailwind25 <= RWY25_MAX_TAILWIND_KT && extraHeadwind <= OTHER_RUNWAY_EXTRA_HEADWIND_KT) {
    const reason =
      tailwind25 > 0
        ? `Runway 25 kept (${roundTo(tailwind25, 1)} kt tailwind ≤ 5 kt; no runway > 2 kt ahead).`
        : `Runway 25 kept (${roundTo(hw25, 1)} kt headwind; no other runway > 2 kt ahead).`
    return buildHint('25', dir, speed, reason)
  }

  const reason =
    tailwind25 > RWY25_MAX_TAILWIND_KT
      ? `Runway 25 tailwind (${roundTo(tailwind25, 1)} kt > 5 kt) — wind favors Runway ${bestOther.id}.`
      : `Runway ${bestOther.id} gains ${roundTo(extraHeadwind, 1)} kt extra headwind over Runway 25.`
  return buildHint(bestOther.id, dir, speed, reason)
}
