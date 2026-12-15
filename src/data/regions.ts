/**
 * APPROXIMATE reference outlines, hand-traced at roughly 1 km accuracy. They are
 * drawn as faint dashed edges for orientation only and are not legal boundaries.
 * Coordinates are GeoJSON order: [longitude, latitude].
 */

export interface RegionFeature {
  type: 'Feature'
  properties: { name: string, note: string }
  geometry: { type: 'Polygon', coordinates: [number, number][][] }
}

export const BRUSSELS_CAPITAL_REGION: RegionFeature = {
  type: 'Feature',
  properties: { name: 'Brussels-Capital Region', note: 'Approximate outline' },
  geometry: {
    type: 'Polygon',
    coordinates: [[
      [4.3500, 50.9130], [4.3800, 50.9135], [4.4100, 50.9040], [4.4330, 50.8930],
      [4.4480, 50.8790], [4.4700, 50.8650], [4.4810, 50.8470], [4.4720, 50.8300],
      [4.4580, 50.8150], [4.4350, 50.7960], [4.4020, 50.7830], [4.3650, 50.7710],
      [4.3300, 50.7810], [4.3050, 50.7990], [4.2800, 50.8110], [4.2500, 50.8210],
      [4.2560, 50.8420], [4.2780, 50.8600], [4.2930, 50.8790], [4.3150, 50.8950],
      [4.3300, 50.9060], [4.3500, 50.9130]
    ]]
  }
}

/**
 * The Flemish municipalities around the airport that carry most of the runway
 * 07 / 01-19 noise (Zaventem, Machelen, Vilvoorde, Steenokkerzeel, Kampenhout,
 * Kortenberg, Herent, Kraainem, Wezembeek-Oppem…), as one rough envelope.
 */
export const FLEMISH_AIRPORT_BELT: RegionFeature = {
  type: 'Feature',
  properties: { name: 'Flemish airport belt', note: 'Approximate envelope of the neighbouring Flemish municipalities' },
  geometry: {
    type: 'Polygon',
    coordinates: [[
      [4.3650, 50.9450], [4.4200, 50.9700], [4.4900, 50.9800], [4.5600, 50.9700],
      [4.6300, 50.9400], [4.6600, 50.9000], [4.6300, 50.8650], [4.5600, 50.8450],
      [4.5000, 50.8350], [4.4810, 50.8470], [4.4700, 50.8650], [4.4480, 50.8790],
      [4.4330, 50.8930], [4.4100, 50.9040], [4.3800, 50.9135], [4.3650, 50.9450]
    ]]
  }
}

export const REFERENCE_REGIONS: readonly RegionFeature[] = [BRUSSELS_CAPITAL_REGION, FLEMISH_AIRPORT_BELT]
