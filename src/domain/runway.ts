/**
 * DOMAIN — a wind-only runway hint for Brussels Airport. Pure functions, no Vue, no I/O.
 *
 * It is NOT the runway in use: the preferential runway system, noise rules, works, traffic and
 * the tower decide that. It only says which way the wind pushes: departures toward Brussels
 * (runway 25), toward the eastern Flemish belt (runway 07) or on the cross runway (01/19).
 */

export type RunwayId = '25' | '07' | '01' | '19'

export interface Runway {
  id: RunwayId
  /** Approximate true heading of the runway direction, degrees. */
  headingDeg: number
  /** Where departure noise mostly goes. */
  noiseToward: string
}

/** 25L/25R, 07L/07R and the cross runway 01/19, true headings rounded. */
export const RUNWAYS: Runway[] = [
  { id: '25', headingDeg: 245, noiseToward: 'Brussels (west)' },
  { id: '07', headingDeg: 65, noiseToward: 'Flemish belt (east)' },
  { id: '01', headingDeg: 15, noiseToward: 'north (Vilvoorde, Mechelen)' },
  { id: '19', headingDeg: 195, noiseToward: 'south (Brussels east, Kraainem)' },
]

/** Under this wind speed (kt) the hint stays with the preferred runway 25. */
export const CALM_KT = 3
/** Runway 25 is kept with up to this much tailwind (kt)... */
export const MAX_TAILWIND_25_KT = 5
/** ...unless another runway offers more than this much extra headwind (kt). */
export const MAX_EXTRA_HEADWIND_KT = 2

/** Headwind component (kt) of a wind blowing FROM `windFromDeg` on a runway; negative = tailwind. */
export function headwindKt(runwayHeadingDeg: number, windFromDeg: number, speedKt: number): number {
  return speedKt * Math.cos(((windFromDeg - runwayHeadingDeg) * Math.PI) / 180)
}

export interface RunwayHint {
  runway: RunwayId
  /** Why this runway, in one sentence. */
  reason: string
  /** Headwind (kt, negative = tailwind) on each runway direction. */
  headwinds: Record<RunwayId, number>
}

const round1 = (n: number) => Math.round(n * 10) / 10

/**
 * The wind-only hint. Runway 25 is kept when the wind is under 3 kt, or when it has at most
 * 5 kt of tailwind and no other runway has more than 2 kt of extra headwind. Otherwise the
 * runway with the most headwind.
 */
export function runwayHint(windFromDeg: number | null, speedKt: number | null): RunwayHint | null {
  if (windFromDeg === null || speedKt === null) return null
  if (!Number.isFinite(windFromDeg) || !Number.isFinite(speedKt) || speedKt < 0) return null
  const headwinds = Object.fromEntries(
    RUNWAYS.map((r) => [r.id, round1(headwindKt(r.headingDeg, windFromDeg, speedKt))]),
  ) as Record<RunwayId, number>

  if (speedKt < CALM_KT) {
    return {
      runway: '25',
      reason: `Light wind (under ${CALM_KT} kt): preferred runway 25.`,
      headwinds,
    }
  }

  const head25 = headwindKt(245, windFromDeg, speedKt)
  const others = RUNWAYS.filter((r) => r.id !== '25').map((r) => ({
    id: r.id,
    head: headwindKt(r.headingDeg, windFromDeg, speedKt),
  }))
  const best = others.reduce((a, b) => (b.head > a.head ? b : a))
  const tail25 = Math.max(0, -head25)

  if (tail25 <= MAX_TAILWIND_25_KT && best.head - head25 <= MAX_EXTRA_HEADWIND_KT) {
    const what = tail25 > 0 ? `${round1(tail25)} kt tailwind` : `${round1(head25)} kt headwind`
    return { runway: '25', reason: `Runway 25 holds: ${what}.`, headwinds }
  }
  const why =
    tail25 > MAX_TAILWIND_25_KT
      ? `${round1(tail25)} kt tailwind on 25 (over ${MAX_TAILWIND_25_KT} kt)`
      : `${round1(best.head - head25)} kt more headwind than on 25`
  return { runway: best.id, reason: `Runway ${best.id}: ${why}.`, headwinds }
}

export function runwayById(id: RunwayId): Runway {
  return RUNWAYS.find((r) => r.id === id)!
}
