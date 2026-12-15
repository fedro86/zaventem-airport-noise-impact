/**
 * DOMAIN — approximate reference edges, drawn faint and dashed on the map for orientation.
 * Hand-traced, simplified outlines (a few kilometres of error): context, not the noise display
 * and not legal boundaries.
 */

export interface ReferenceEdge {
  id: string
  name: string
  /** One closed ring, [lon, lat] pairs as in GeoJSON. */
  ring: [number, number][]
}

/** Brussels-Capital Region (19 municipalities), simplified. */
export const BRUSSELS_REGION: ReferenceEdge = {
  id: 'brussels',
  name: 'Brussels-Capital Region',
  ring: [
    [4.3337, 50.9136],
    [4.3611, 50.9097],
    [4.3833, 50.9042],
    [4.4031, 50.8975],
    [4.4236, 50.8828],
    [4.4369, 50.8742],
    [4.4536, 50.8667],
    [4.4697, 50.8553],
    [4.4772, 50.8414],
    [4.4689, 50.8269],
    [4.4508, 50.8167],
    [4.4486, 50.8036],
    [4.4369, 50.7914],
    [4.4189, 50.7836],
    [4.4053, 50.7767],
    [4.3858, 50.7708],
    [4.3639, 50.7769],
    [4.3389, 50.7808],
    [4.3197, 50.7894],
    [4.3039, 50.7997],
    [4.2817, 50.8133],
    [4.2581, 50.8233],
    [4.2472, 50.8381],
    [4.2661, 50.8506],
    [4.2822, 50.8628],
    [4.2861, 50.8786],
    [4.2972, 50.8917],
    [4.3133, 50.9036],
    [4.3337, 50.9136],
  ],
}

/**
 * The Flemish municipalities around the airport most exposed to its traffic (Machelen,
 * Vilvoorde east, Steenokkerzeel, Kampenhout south, Kortenberg, Zaventem, Kraainem,
 * Wezembeek-Oppem), as one simplified belt.
 */
export const AIRPORT_BELT: ReferenceEdge = {
  id: 'belt',
  name: 'Flemish airport belt',
  ring: [
    [4.4031, 50.8975],
    [4.4103, 50.9286],
    [4.425, 50.945],
    [4.461, 50.956],
    [4.505, 50.962],
    [4.553, 50.956],
    [4.59, 50.938],
    [4.606, 50.91],
    [4.598, 50.883],
    [4.564, 50.862],
    [4.52, 50.848],
    [4.491, 50.843],
    [4.4772, 50.8414],
    [4.4697, 50.8553],
    [4.4536, 50.8667],
    [4.4369, 50.8742],
    [4.4236, 50.8828],
    [4.4031, 50.8975],
  ],
}

export const REFERENCE_EDGES: ReferenceEdge[] = [BRUSSELS_REGION, AIRPORT_BELT]
