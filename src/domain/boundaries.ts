/**
 * Brussels Airport (EBBR / Zaventem) reference geometry and approximate GeoJSON reference edges:
 * - Brussels-Capital Region (19 municipalities)
 * - Flemish airport belt (Vlaamse Rand around Zaventem / Vilvoorde / Kortenberg / Tervuren / Grimbergen)
 * - EBBR runway vectors (25R/07L, 25L/07R, 01/19)
 *
 * Reference edges provide geographic context only and are NOT regulatory noise zones.
 */
import type { RunwayGroup, StudyBounds } from './types'

export const EBBR_CENTER = {
  lat: 50.9014,
  lon: 4.4844,
  name: 'Brussels Airport (EBBR)',
} as const

/** OpenSky Network bounding box (~30 km study window centred on EBBR). */
export const EBBR_STUDY_BOUNDS: StudyBounds = {
  lamin: 50.62,
  lamax: 51.18,
  lomin: 4.02,
  lomax: 4.95,
}

export interface RunwayGeometry {
  id: string
  label: string
  groups: RunwayGroup[]
  coordinates: [[number, number], [number, number]]
}

/** Approximate threshold-to-threshold coordinates of EBBR's three runways ([lat, lon]). */
export const EBBR_RUNWAYS: RunwayGeometry[] = [
  {
    id: '25R-07L',
    label: '25R / 07L',
    groups: ['25', '07'],
    coordinates: [
      [50.9078, 4.4608],
      [50.9163, 4.5096],
    ],
  },
  {
    id: '25L-07R',
    label: '25L / 07R',
    groups: ['25', '07'],
    coordinates: [
      [50.8884, 4.4776],
      [50.896, 4.521],
    ],
  },
  {
    id: '01-19',
    label: '01 / 19',
    groups: ['01/19'],
    coordinates: [
      [50.8858, 4.4792],
      [50.9121, 4.4912],
    ],
  },
]

export interface SimpleGeoJsonFeature {
  type: 'Feature'
  properties: {
    id: 'brussels-capital' | 'flemish-airport-belt'
    name: string
    subtitle: string
  }
  geometry: {
    type: 'Polygon'
    coordinates: [number, number][][]
  }
}

export interface SimpleGeoJsonCollection {
  type: 'FeatureCollection'
  features: SimpleGeoJsonFeature[]
}

/**
 * Approximate boundary of the Brussels-Capital Region ([lon, lat] per GeoJSON RFC 7946).
 */
export const BRUSSELS_CAPITAL_GEOJSON: SimpleGeoJsonFeature = {
  type: 'Feature',
  properties: {
    id: 'brussels-capital',
    name: 'Brussels-Capital Region',
    subtitle: 'Approximate reference boundary',
  },
  geometry: {
    type: 'Polygon',
    coordinates: [
      [
        [4.315, 50.898],
        [4.355, 50.91],
        [4.395, 50.914],
        [4.426, 50.906],
        [4.434, 50.886],
        [4.453, 50.865],
        [4.481, 50.84],
        [4.469, 50.818],
        [4.435, 50.799],
        [4.395, 50.784],
        [4.355, 50.77],
        [4.322, 50.785],
        [4.294, 50.805],
        [4.265, 50.822],
        [4.248, 50.84],
        [4.268, 50.866],
        [4.29, 50.885],
        [4.315, 50.898],
      ],
    ],
  },
}

/**
 * Approximate outer envelope of the Flemish airport belt (Vlaamse Rand / Zaventem /
 * Vilvoorde / Machelen / Grimbergen / Steenokkerzeel / Kortenberg / Tervuren / Kraainem).
 */
export const FLEMISH_BELT_GEOJSON: SimpleGeoJsonFeature = {
  type: 'Feature',
  properties: {
    id: 'flemish-airport-belt',
    name: 'Flemish airport belt',
    subtitle: 'Approximate reference perimeter (Vlaamse Rand)',
  },
  geometry: {
    type: 'Polygon',
    coordinates: [
      [
        [4.31, 50.968],
        [4.38, 50.985],
        [4.46, 50.982],
        [4.54, 50.972],
        [4.615, 50.95],
        [4.645, 50.912],
        [4.63, 50.868],
        [4.585, 50.832],
        [4.525, 50.802],
        [4.465, 50.785],
        [4.43, 50.804],
        [4.469, 50.818],
        [4.481, 50.84],
        [4.453, 50.865],
        [4.434, 50.886],
        [4.426, 50.906],
        [4.395, 50.914],
        [4.355, 50.91],
        [4.315, 50.898],
        [4.285, 50.922],
        [4.292, 50.952],
        [4.31, 50.968],
      ],
    ],
  },
}

export const REFERENCE_BOUNDARIES: SimpleGeoJsonCollection = {
  type: 'FeatureCollection',
  features: [FLEMISH_BELT_GEOJSON, BRUSSELS_CAPITAL_GEOJSON],
}
