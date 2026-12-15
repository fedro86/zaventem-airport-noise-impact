export interface IcaoNoiseEntry {
  code: string
  label: string
  group: 'Heavy / Widebody' | 'Narrowbody' | 'Regional / Turboprop' | 'Light / Business'
  placeholderDbA: number
}

export interface EmitterCategoryNoiseEntry {
  category: number
  label: string
  placeholderDbA: number
}

export interface NoiseEstimate {
  dbA: number
  source: 'icao_type' | 'emitter_category' | 'default'
  matchedCode: string
  label: string
}

export const NOISE_TABLE_DISCLAIMER =
  'Placeholder dB(A) reference levels for relative weighting only — these are not acoustic measurements or certified EPNdB values.'

export const DEFAULT_PLACEHOLDER_DBA = 78

/**
 * Small lookup table mapping common ICAO aircraft type designators seen at EBBR
 * to relative placeholder dB(A) levels (not measurements).
 */
export const ICAO_TYPE_NOISE_TABLE: readonly IcaoNoiseEntry[] = [
  // Heavy / Widebody & Cargo
  { code: 'B744', label: 'Boeing 747-400', group: 'Heavy / Widebody', placeholderDbA: 93 },
  { code: 'B748', label: 'Boeing 747-8', group: 'Heavy / Widebody', placeholderDbA: 90 },
  { code: 'MD11', label: 'McDonnell Douglas MD-11F', group: 'Heavy / Widebody', placeholderDbA: 94 },
  { code: 'B77W', label: 'Boeing 777-300ER', group: 'Heavy / Widebody', placeholderDbA: 90 },
  { code: 'B77L', label: 'Boeing 777F / 200LR', group: 'Heavy / Widebody', placeholderDbA: 90 },
  { code: 'A333', label: 'Airbus A330-300', group: 'Heavy / Widebody', placeholderDbA: 88 },
  { code: 'A332', label: 'Airbus A330-200', group: 'Heavy / Widebody', placeholderDbA: 87 },
  { code: 'A306', label: 'Airbus A300-600F', group: 'Heavy / Widebody', placeholderDbA: 89 },
  { code: 'B763', label: 'Boeing 767-300F', group: 'Heavy / Widebody', placeholderDbA: 88 },
  { code: 'B789', label: 'Boeing 787-9 Dreamliner', group: 'Heavy / Widebody', placeholderDbA: 85 },
  { code: 'A359', label: 'Airbus A350-900', group: 'Heavy / Widebody', placeholderDbA: 84 },
  { code: 'A388', label: 'Airbus A380-800', group: 'Heavy / Widebody', placeholderDbA: 91 },

  // Narrowbody
  { code: 'B752', label: 'Boeing 757-200', group: 'Narrowbody', placeholderDbA: 85 },
  { code: 'A321', label: 'Airbus A321ceo', group: 'Narrowbody', placeholderDbA: 83 },
  { code: 'A320', label: 'Airbus A320ceo', group: 'Narrowbody', placeholderDbA: 82 },
  { code: 'A319', label: 'Airbus A319', group: 'Narrowbody', placeholderDbA: 81 },
  { code: 'B738', label: 'Boeing 737-800', group: 'Narrowbody', placeholderDbA: 82 },
  { code: 'B737', label: 'Boeing 737-700', group: 'Narrowbody', placeholderDbA: 81 },
  { code: 'A21N', label: 'Airbus A321neo', group: 'Narrowbody', placeholderDbA: 78 },
  { code: 'A20N', label: 'Airbus A320neo', group: 'Narrowbody', placeholderDbA: 77 },
  { code: 'B38M', label: 'Boeing 737 MAX 8', group: 'Narrowbody', placeholderDbA: 78 },
  { code: 'BCS3', label: 'Airbus A220-300', group: 'Narrowbody', placeholderDbA: 76 },

  // Regional / Turboprop
  { code: 'E195', label: 'Embraer E195', group: 'Regional / Turboprop', placeholderDbA: 77 },
  { code: 'E190', label: 'Embraer E190', group: 'Regional / Turboprop', placeholderDbA: 76 },
  { code: 'CRJ9', label: 'Bombardier CRJ-900', group: 'Regional / Turboprop', placeholderDbA: 77 },
  { code: 'DH8D', label: 'De Havilland Dash 8-400', group: 'Regional / Turboprop', placeholderDbA: 75 },
  { code: 'AT76', label: 'ATR 72-600', group: 'Regional / Turboprop', placeholderDbA: 73 },

  // Light / Business
  { code: 'C56X', label: 'Cessna Citation Excel', group: 'Light / Business', placeholderDbA: 74 },
  { code: 'PC12', label: 'Pilatus PC-12', group: 'Light / Business', placeholderDbA: 68 },
  { code: 'C172', label: 'Cessna 172 Skyhawk', group: 'Light / Business', placeholderDbA: 65 }
] as const

/**
 * OpenSky ADS-B emitter category codes (0–20) mapped to placeholder dB(A) levels.
 */
export const EMITTER_CATEGORY_NOISE_TABLE: readonly EmitterCategoryNoiseEntry[] = [
  { category: 0, label: 'No information at all', placeholderDbA: DEFAULT_PLACEHOLDER_DBA },
  { category: 1, label: 'No ADS-B emitter category info', placeholderDbA: DEFAULT_PLACEHOLDER_DBA },
  { category: 2, label: 'Light (< 15,500 lbs)', placeholderDbA: 67 },
  { category: 3, label: 'Small (15,500–75,000 lbs)', placeholderDbA: 74 },
  { category: 4, label: 'Large (75,000–300,000 lbs)', placeholderDbA: 81 },
  { category: 5, label: 'High Vortex Large (e.g., B757)', placeholderDbA: 85 },
  { category: 6, label: 'Heavy (> 300,000 lbs)', placeholderDbA: 90 },
  { category: 7, label: 'High Performance (> 5g / 400 kt)', placeholderDbA: 92 },
  { category: 8, label: 'Rotorcraft', placeholderDbA: 79 },
  { category: 9, label: 'Glider / Sailplane', placeholderDbA: 55 },
  { category: 10, label: 'Lighter-than-air', placeholderDbA: 58 },
  { category: 11, label: 'Parachutist / Skydiver', placeholderDbA: 55 },
  { category: 12, label: 'Ultralight / Hang-glider', placeholderDbA: 62 },
  { category: 14, label: 'Unmanned Aerial Vehicle', placeholderDbA: 60 }
] as const

const ICAO_BY_CODE = new Map<string, IcaoNoiseEntry>(
  ICAO_TYPE_NOISE_TABLE.map(entry => [entry.code, entry])
)

const EMITTER_BY_CODE = new Map<number, EmitterCategoryNoiseEntry>(
  EMITTER_CATEGORY_NOISE_TABLE.map(entry => [entry.category, entry])
)

export function lookupIcaoTypeNoise(icaoType?: string | null): IcaoNoiseEntry | null {
  if (!icaoType) return null
  const normalized = icaoType.trim().toUpperCase()
  if (!normalized) return null
  return ICAO_BY_CODE.get(normalized) ?? null
}

export function lookupEmitterCategoryNoise(category?: number | null): EmitterCategoryNoiseEntry | null {
  if (typeof category !== 'number' || !Number.isInteger(category)) return null
  return EMITTER_BY_CODE.get(category) ?? null
}

/**
 * Resolves a placeholder dB(A) estimate using ICAO aircraft type first,
 * then OpenSky ADS-B emitter category (when informative, i.e. >= 2),
 * falling back to a default placeholder level.
 */
export function resolveNoiseEstimate(input: {
  icaoType?: string | null
  emitterCategory?: number | null
}): NoiseEstimate {
  const icaoMatch = lookupIcaoTypeNoise(input.icaoType)
  if (icaoMatch) {
    return {
      dbA: icaoMatch.placeholderDbA,
      source: 'icao_type',
      matchedCode: icaoMatch.code,
      label: icaoMatch.label
    }
  }

  const emitterMatch = lookupEmitterCategoryNoise(input.emitterCategory)
  if (emitterMatch && emitterMatch.category >= 2) {
    return {
      dbA: emitterMatch.placeholderDbA,
      source: 'emitter_category',
      matchedCode: `CAT ${emitterMatch.category}`,
      label: emitterMatch.label
    }
  }

  return {
    dbA: DEFAULT_PLACEHOLDER_DBA,
    source: 'default',
    matchedCode: emitterMatch ? `CAT ${emitterMatch.category}` : 'DEFAULT',
    label: 'Unclassified aircraft (default placeholder)'
  }
}
