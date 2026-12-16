/** Brussels Airport (EBBR) aerodrome reference point. */
export const EBBR = { lat: 50.9014, lon: 4.4844 } as const

/** Study window used for the OpenSky query and the noise field. */
export const STUDY_BOUNDS = { lamin: 50.65, lomin: 4.1, lamax: 51.15, lomax: 4.9 } as const

/**
 * Nominal runway directions in degrees (true, rounded). Used by the runway hint and to
 * draw approximate runway lines on the map.
 */
export const RUNWAYS = [
  { id: '25', heading: 245 },
  { id: '07', heading: 65 },
  { id: '01', heading: 15 },
  { id: '19', heading: 195 }
] as const

/** Approximate runway centrelines (hand-placed, for orientation only). */
export const RUNWAY_LINES: Array<{ name: string, coords: [number, number][] }> = [
  { name: '07L/25R', coords: [[50.8960, 4.4560], [50.9085, 4.5040]] },
  { name: '07R/25L', coords: [[50.8870, 4.4660], [50.8985, 4.5080]] },
  { name: '01/19', coords: [[50.8830, 4.4720], [50.9095, 4.4810]] }
]

type Ring = [number, number][]

function polygon(name: string, ring: Ring) {
  return {
    type: 'Feature' as const,
    properties: { name },
    geometry: { type: 'Polygon' as const, coordinates: [[...ring, ring[0]!]] }
  }
}

/**
 * Approximate reference outlines ([lon, lat]). They are hand-simplified and meant only as
 * faint context on the map, not as administrative boundaries.
 */
export const REFERENCE_AREAS = {
  type: 'FeatureCollection' as const,
  features: [
    polygon('Brussels-Capital Region (approx.)', [
      [4.370, 50.914], [4.402, 50.913], [4.432, 50.894], [4.430, 50.872], [4.457, 50.866],
      [4.480, 50.848], [4.471, 50.822], [4.452, 50.804], [4.425, 50.786], [4.383, 50.764],
      [4.335, 50.772], [4.312, 50.790], [4.282, 50.808], [4.244, 50.818], [4.262, 50.840],
      [4.292, 50.860], [4.300, 50.880], [4.326, 50.898], [4.346, 50.906]
    ]),
    polygon('Flemish airport belt (approx.)', [
      [4.346, 50.906], [4.370, 50.914], [4.402, 50.913], [4.432, 50.894], [4.430, 50.872],
      [4.457, 50.866], [4.480, 50.848], [4.520, 50.838], [4.585, 50.858], [4.620, 50.892],
      [4.600, 50.935], [4.540, 50.965], [4.460, 50.975], [4.395, 50.962], [4.355, 50.940]
    ])
  ]
}
