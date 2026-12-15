/**
 * Wind-only runway hint for EBBR. It ignores the official preferential runway
 * scheme (day of week, time of day, weekend/night rules), visibility, runway
 * works and ATC choices; it only answers "which way does the wind push departures?".
 */

export type RunwayId = '25' | '07' | '01' | '19'

/** Approximate true headings of the EBBR runways. 25L/25R and 07L/07R are parallel. */
export const RUNWAY_HEADINGS: Readonly<Record<RunwayId, number>> = {
  25: 245,
  '07': 65,
  '01': 15,
  19: 195
}

/** 25 is kept with up to this much tailwind… */
export const MAX_TAILWIND_25_KT = 5
/** …as long as no other runway offers more than this much extra headwind. */
export const MAX_EXTRA_HEADWIND_KT = 2
/** Below this wind speed the hint always stays with 25. */
export const CALM_KT = 3

export interface RunwayHint {
  runway: RunwayId
  /** Short tag for the UI. */
  tag: string
  /** Where departure noise mostly goes with this runway. */
  area: string
  reason: string
  /** Headwind component (kt, negative = tailwind) for each runway. */
  headwinds: Record<RunwayId, number>
}

/** Headwind component in knots for a runway heading. Negative means tailwind. */
export function headwindComponent(windFromDeg: number, speedKt: number, runwayHeadingDeg: number): number {
  return speedKt * Math.cos(((windFromDeg - runwayHeadingDeg) * Math.PI) / 180)
}

export const RUNWAY_INFO: Readonly<Record<RunwayId, { tag: string, area: string }>> = {
  25: { tag: 'RWY 25', area: 'Departures west, toward Brussels' },
  '07': { tag: 'RWY 07', area: 'Departures east, over the Flemish belt' },
  '01': { tag: 'RWY 01', area: 'Cross runway, departures north' },
  19: { tag: 'RWY 19', area: 'Cross runway, departures south' }
}

function round1(x: number): number {
  return Math.round(x * 10) / 10 || 0
}

export function runwayHint(windFromDeg: number | null, speedKt: number | null): RunwayHint | null {
  if (speedKt === null || !Number.isFinite(speedKt) || speedKt < 0) return null
  const ids = Object.keys(RUNWAY_HEADINGS) as RunwayId[]
  const dir = windFromDeg !== null && Number.isFinite(windFromDeg) ? windFromDeg : null
  const headwinds = Object.fromEntries(
    ids.map(id => [id, dir === null ? 0 : round1(headwindComponent(dir, speedKt, RUNWAY_HEADINGS[id]))])
  ) as Record<RunwayId, number>

  const make = (runway: RunwayId, reason: string): RunwayHint => ({ runway, ...RUNWAY_INFO[runway], reason, headwinds })

  if (speedKt < CALM_KT || dir === null) {
    return make('25', dir === null && speedKt >= CALM_KT ? 'No wind direction; default runway' : `Light wind (< ${CALM_KT} kt); default runway`)
  }

  const head25 = headwindComponent(dir, speedKt, RUNWAY_HEADINGS[25])
  const tail25 = -head25
  let best: RunwayId = '25'
  let bestHead = head25
  for (const id of ids) {
    const h = headwindComponent(dir, speedKt, RUNWAY_HEADINGS[id])
    if (h > bestHead) {
      best = id
      bestHead = h
    }
  }
  const extra = bestHead - head25
  if (tail25 <= MAX_TAILWIND_25_KT && extra <= MAX_EXTRA_HEADWIND_KT) {
    return make('25', tail25 > 0 ? `Tailwind ${round1(tail25)} kt is within the ${MAX_TAILWIND_25_KT} kt limit` : `Headwind ${round1(head25)} kt on 25`)
  }
  if (tail25 > MAX_TAILWIND_25_KT) {
    return make(best, `Tailwind ${round1(tail25)} kt on 25 exceeds ${MAX_TAILWIND_25_KT} kt`)
  }
  return make(best, `${RUNWAY_INFO[best].tag} has ${round1(extra)} kt more headwind than 25`)
}
