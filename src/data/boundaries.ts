export interface BoundaryProperties {
  id: 'brussels-capital-region' | 'flemish-airport-belt'
  name: string
  subtitle: string
  role: 'context-reference'
}

export interface BoundaryFeature {
  type: 'Feature'
  properties: BoundaryProperties
  geometry: {
    type: 'Polygon'
    coordinates: [number, number][][]
  }
}

export interface BoundaryFeatureCollection {
  type: 'FeatureCollection'
  features: BoundaryFeature[]
}

/**
 * Approximate reference GeoJSON boundaries for geographic context only
 * (not acoustic contours or official cadastral borders).
 * GeoJSON coordinate order is [longitude, latitude].
 */
export const REFERENCE_BOUNDARIES: BoundaryFeatureCollection = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: {
        id: 'brussels-capital-region',
        name: 'Brussels-Capital Region',
        subtitle: 'Approximate 19-commune reference edge (context only)',
        role: 'context-reference'
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [4.395, 50.913], // Neder-Over-Heembeek / Haren North
            [4.428, 50.903], // Haren East (bordering Machelen/Zaventem)
            [4.426, 50.878], // Evere
            [4.456, 50.858], // Woluwe-Saint-Lambert
            [4.482, 50.835], // Woluwe-Saint-Pierre East
            [4.462, 50.808], // Auderghem
            [4.436, 50.790], // Watermael-Boitsfort
            [4.398, 50.774], // Uccle SE
            [4.355, 50.764], // Uccle South
            [4.316, 50.785], // Uccle West / Forest South
            [4.286, 50.808], // Anderlecht South
            [4.250, 50.822], // Anderlecht West (Neerpede)
            [4.268, 50.855], // Molenbeek / Berchem-Sainte-Agathe
            [4.286, 50.883], // Ganshoren / Jette
            [4.335, 50.899], // Laeken North
            [4.370, 50.911], // Neder-Over-Heembeek NW
            [4.395, 50.913]
          ]
        ]
      }
    },
    {
      type: 'Feature',
      properties: {
        id: 'flemish-airport-belt',
        name: 'Flemish Airport Belt (Vlaamse Rand)',
        subtitle: 'Approximate Noordrand / Zaventem / Oostrand context edge',
        role: 'context-reference'
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [4.355, 50.962], // Grimbergen / Eppegem North
            [4.435, 50.978], // Vilvoorde / Zemst / Perk
            [4.535, 50.974], // Kampenhout / Steenokkerzeel North
            [4.632, 50.946], // Kortenberg / Herent East
            [4.668, 50.896], // Leuven West / Bertem
            [4.622, 50.842], // Huldenberg / Vossem
            [4.542, 50.812], // Tervuren / Duisburg
            [4.482, 50.835], // Kraainem / Wezembeek-Oppem (joins Brussels east)
            [4.456, 50.858], // Sint-Stevens-Woluwe
            [4.426, 50.878], // Zaventem / Diegem West
            [4.428, 50.903], // Machelen
            [4.395, 50.913], // Vilvoorde South
            [4.355, 50.928], // Strombeek-Bever / Grimbergen South
            [4.355, 50.962]
          ]
        ]
      }
    }
  ]
}
