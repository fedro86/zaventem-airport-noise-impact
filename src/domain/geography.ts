/**
 * DOMAIN — reference geography drawn under the noise field: approximate outlines, traced by
 * hand at a few hundred metres' accuracy. Context only: they are not the noise display and
 * not administrative data. Constants only.
 */

/** A ring of [lat, lon] pairs. */
export type Ring = readonly (readonly [number, number])[]

export interface ReferenceArea {
  id: string
  name: string
  ring: Ring
}

export const AIRPORT = { lat: 50.9014, lon: 4.4844, code: 'EBBR', name: 'Brussels Airport' }

/** The map's starting view: Zaventem, with Brussels and the belt in sight. */
export const MAP_CENTER = { lat: 50.88, lon: 4.44 }
export const MAP_ZOOM = 11

export const REFERENCE_AREAS: readonly ReferenceArea[] = [
  {
    id: 'brussels',
    name: 'Brussels-Capital Region (approximate)',
    ring: [
      [50.9136, 4.3906],
      [50.903, 4.42],
      [50.89, 4.435],
      [50.88, 4.44],
      [50.867, 4.465],
      [50.858, 4.48],
      [50.842, 4.472],
      [50.824, 4.481],
      [50.81, 4.455],
      [50.796, 4.438],
      [50.78, 4.43],
      [50.765, 4.4],
      [50.77, 4.375],
      [50.785, 4.34],
      [50.795, 4.315],
      [50.812, 4.29],
      [50.825, 4.255],
      [50.842, 4.25],
      [50.86, 4.275],
      [50.875, 4.295],
      [50.885, 4.315],
      [50.9, 4.33],
      [50.91, 4.355],
      [50.913, 4.375],
    ],
  },
  {
    id: 'belt',
    name: 'Flemish airport belt (approximate)',
    ring: [
      [50.975, 4.36],
      [50.985, 4.45],
      [50.975, 4.55],
      [50.945, 4.62],
      [50.9, 4.62],
      [50.855, 4.6],
      [50.84, 4.53],
      [50.845, 4.48],
      [50.858, 4.48],
      [50.867, 4.465],
      [50.88, 4.44],
      [50.89, 4.435],
      [50.903, 4.42],
      [50.9136, 4.3906],
      [50.913, 4.375],
      [50.91, 4.355],
      [50.93, 4.33],
      [50.955, 4.33],
    ],
  },
]
