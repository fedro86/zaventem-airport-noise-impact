import type { AircraftRecord } from '../domain/noiseKernel'

/**
 * Bundled sample snapshot of typical EBBR (Brussels Airport) traffic for fallback
 * and `?sample=1` mode. Runs through the exact same Gaussian KDE & track pipeline
 * as live OpenSky positions.
 */
export const SAMPLE_AIRCRAFT: readonly AircraftRecord[] = [
  // Departure off 25R turning south-west over Evere / Brussels ring
  {
    icao24: '44ccc1',
    callsign: 'BEL247',
    originCountry: 'Belgium',
    lat: 50.878,
    lon: 4.410,
    altitudeM: 540,
    onGround: false,
    velocityMs: 84,
    headingDeg: 242,
    verticalRateMs: 11.2,
    emitterCategory: 4,
    icaoType: 'A320',
    track: [
      { lat: 50.903, lon: 4.486, altitudeM: 60 },
      { lat: 50.897, lon: 4.463, altitudeM: 190 },
      { lat: 50.890, lon: 4.442, altitudeM: 330 },
      { lat: 50.884, lon: 4.425, altitudeM: 440 },
      { lat: 50.878, lon: 4.410, altitudeM: 540 }
    ]
  },
  // Heavy widebody departure just lifting off 25R over Diegem / Machelen
  {
    icao24: '44d019',
    callsign: 'BEL501',
    originCountry: 'Belgium',
    lat: 50.894,
    lon: 4.455,
    altitudeM: 220,
    onGround: false,
    velocityMs: 79,
    headingDeg: 248,
    verticalRateMs: 9.8,
    emitterCategory: 6,
    icaoType: 'A333',
    track: [
      { lat: 50.908, lon: 4.506, altitudeM: 15 },
      { lat: 50.904, lon: 4.491, altitudeM: 45 },
      { lat: 50.900, lon: 4.475, altitudeM: 110 },
      { lat: 50.897, lon: 4.464, altitudeM: 165 },
      { lat: 50.894, lon: 4.455, altitudeM: 220 }
    ]
  },
  // Heavy cargo 747-400F climbing west-northwest past Vilvoorde / Grimbergen
  {
    icao24: '48413a',
    callsign: 'TAY802',
    originCountry: 'Belgium',
    lat: 50.916,
    lon: 4.388,
    altitudeM: 760,
    onGround: false,
    velocityMs: 92,
    headingDeg: 282,
    verticalRateMs: 8.5,
    emitterCategory: 6,
    icaoType: 'B744',
    track: [
      { lat: 50.898, lon: 4.462, altitudeM: 210 },
      { lat: 50.896, lon: 4.438, altitudeM: 390 },
      { lat: 50.902, lon: 4.418, altitudeM: 540 },
      { lat: 50.909, lon: 4.403, altitudeM: 650 },
      { lat: 50.916, lon: 4.388, altitudeM: 760 }
    ]
  },
  // Final approach to 25L over Nossegem / Kortenberg
  {
    icao24: '3c6671',
    callsign: 'DLH3VA',
    originCountry: 'Germany',
    lat: 50.908,
    lon: 4.558,
    altitudeM: 290,
    onGround: false,
    velocityMs: 71,
    headingDeg: 248,
    verticalRateMs: -3.8,
    emitterCategory: 4,
    icaoType: 'A20N',
    track: [
      { lat: 50.926, lon: 4.630, altitudeM: 610 },
      { lat: 50.921, lon: 4.611, altitudeM: 520 },
      { lat: 50.916, lon: 4.591, altitudeM: 435 },
      { lat: 50.912, lon: 4.574, altitudeM: 360 },
      { lat: 50.908, lon: 4.558, altitudeM: 290 }
    ]
  },
  // Second aircraft on approach to 25L passing Erps-Kwerps / Leuven west
  {
    icao24: '40768b',
    callsign: 'BAW392',
    originCountry: 'United Kingdom',
    lat: 50.929,
    lon: 4.642,
    altitudeM: 680,
    onGround: false,
    velocityMs: 78,
    headingDeg: 248,
    verticalRateMs: -4.1,
    emitterCategory: 4,
    icaoType: 'A319',
    track: [
      { lat: 50.946, lon: 4.712, altitudeM: 980 },
      { lat: 50.941, lon: 4.691, altitudeM: 890 },
      { lat: 50.936, lon: 4.671, altitudeM: 805 },
      { lat: 50.932, lon: 4.655, altitudeM: 740 },
      { lat: 50.929, lon: 4.642, altitudeM: 680 }
    ]
  },
  // Departure curving south over Woluwe / Kraainem toward Charleroi VOR
  {
    icao24: '4ca7b2',
    callsign: 'RYR44K',
    originCountry: 'Ireland',
    lat: 50.842,
    lon: 4.462,
    altitudeM: 880,
    onGround: false,
    velocityMs: 96,
    headingDeg: 185,
    verticalRateMs: 12.1,
    emitterCategory: 4,
    icaoType: 'B738',
    track: [
      { lat: 50.888, lon: 4.476, altitudeM: 280 },
      { lat: 50.876, lon: 4.463, altitudeM: 460 },
      { lat: 50.864, lon: 4.461, altitudeM: 620 },
      { lat: 50.853, lon: 4.462, altitudeM: 760 },
      { lat: 50.842, lon: 4.462, altitudeM: 880 }
    ]
  },
  // Heavy 777F freighter on short final for 25R over Steenokkerzeel
  {
    icao24: '06a14f',
    callsign: 'QTR8152',
    originCountry: 'Qatar',
    lat: 50.916,
    lon: 4.540,
    altitudeM: 180,
    onGround: false,
    velocityMs: 74,
    headingDeg: 248,
    verticalRateMs: -3.5,
    emitterCategory: 6,
    icaoType: 'B77L',
    track: [
      { lat: 50.934, lon: 4.614, altitudeM: 520 },
      { lat: 50.929, lon: 4.593, altitudeM: 420 },
      { lat: 50.924, lon: 4.573, altitudeM: 325 },
      { lat: 50.920, lon: 4.556, altitudeM: 250 },
      { lat: 50.916, lon: 4.540, altitudeM: 180 }
    ]
  },
  // Regional E190 climbing out over central/northern Brussels
  {
    icao24: '4851b4',
    callsign: 'KLM1724',
    originCountry: 'Netherlands',
    lat: 50.866,
    lon: 4.345,
    altitudeM: 1120,
    onGround: false,
    velocityMs: 108,
    headingDeg: 262,
    verticalRateMs: 10.4,
    emitterCategory: 3,
    icaoType: 'E190',
    track: [
      { lat: 50.880, lon: 4.414, altitudeM: 640 },
      { lat: 50.876, lon: 4.396, altitudeM: 760 },
      { lat: 50.872, lon: 4.377, altitudeM: 890 },
      { lat: 50.869, lon: 4.361, altitudeM: 1010 },
      { lat: 50.866, lon: 4.345, altitudeM: 1120 }
    ]
  },
  // Turboprop Dash-8 downwind north of Kampenhout turning toward 25R ILS
  {
    icao24: '4783c0',
    callsign: 'LGL8412',
    originCountry: 'Luxembourg',
    lat: 50.958,
    lon: 4.585,
    altitudeM: 1250,
    onGround: false,
    velocityMs: 88,
    headingDeg: 118,
    verticalRateMs: -2.6,
    emitterCategory: 3,
    icaoType: 'DH8D',
    track: [
      { lat: 50.976, lon: 4.516, altitudeM: 1460 },
      { lat: 50.972, lon: 4.534, altitudeM: 1400 },
      { lat: 50.967, lon: 4.552, altitudeM: 1350 },
      { lat: 50.963, lon: 4.569, altitudeM: 1300 },
      { lat: 50.958, lon: 4.585, altitudeM: 1250 }
    ]
  },
  // Narrowbody B38M descending south-east near Tervuren / Overijse
  {
    icao24: '4409a2',
    callsign: 'TUI618',
    originCountry: 'Belgium',
    lat: 50.818,
    lon: 4.572,
    altitudeM: 1620,
    onGround: false,
    velocityMs: 116,
    headingDeg: 28,
    verticalRateMs: -5.2,
    emitterCategory: 4,
    icaoType: 'B38M',
    track: [
      { lat: 50.774, lon: 4.542, altitudeM: 1980 },
      { lat: 50.786, lon: 4.550, altitudeM: 1890 },
      { lat: 50.797, lon: 4.558, altitudeM: 1800 },
      { lat: 50.808, lon: 4.565, altitudeM: 1710 },
      { lat: 50.818, lon: 4.572, altitudeM: 1620 }
    ]
  },
  // Business jet C56X departing south-west over Forest / Anderlecht
  {
    icao24: '4b19e1',
    callsign: 'NJE408C',
    originCountry: 'Portugal',
    lat: 50.814,
    lon: 4.302,
    altitudeM: 1480,
    onGround: false,
    velocityMs: 124,
    headingDeg: 224,
    verticalRateMs: 13.0,
    emitterCategory: 3,
    icaoType: 'C56X',
    track: [
      { lat: 50.854, lon: 4.354, altitudeM: 940 },
      { lat: 50.844, lon: 4.341, altitudeM: 1080 },
      { lat: 50.834, lon: 4.328, altitudeM: 1210 },
      { lat: 50.824, lon: 4.315, altitudeM: 1350 },
      { lat: 50.814, lon: 4.302, altitudeM: 1480 }
    ]
  },
  // Taxiing aircraft holding short of 25R on EBBR apron
  {
    icao24: '44cc88',
    callsign: 'BEL118',
    originCountry: 'Belgium',
    lat: 50.904,
    lon: 4.496,
    altitudeM: 0,
    onGround: true,
    velocityMs: 7,
    headingDeg: 248,
    verticalRateMs: 0,
    emitterCategory: 4,
    icaoType: 'A321'
  },
  // High-altitude cruise overflight (demonstrates altitude attenuation in KDE field)
  {
    icao24: '394a12',
    callsign: 'AFR1180',
    originCountry: 'France',
    lat: 50.985,
    lon: 4.320,
    altitudeM: 9450,
    onGround: false,
    velocityMs: 228,
    headingDeg: 44,
    verticalRateMs: 0,
    emitterCategory: 4,
    icaoType: 'A320',
    track: [
      { lat: 50.946, lon: 4.262, altitudeM: 9450 },
      { lat: 50.966, lon: 4.291, altitudeM: 9450 },
      { lat: 50.985, lon: 4.320, altitudeM: 9450 }
    ]
  },
  // Second high-altitude widebody overflight
  {
    icao24: 'a1b2c3',
    callsign: 'UAL951',
    originCountry: 'United States',
    lat: 50.768,
    lon: 4.420,
    altitudeM: 10600,
    onGround: false,
    velocityMs: 242,
    headingDeg: 294,
    verticalRateMs: 0,
    emitterCategory: 6,
    icaoType: 'B789',
    track: [
      { lat: 50.748, lon: 4.482, altitudeM: 10600 },
      { lat: 50.758, lon: 4.451, altitudeM: 10600 },
      { lat: 50.768, lon: 4.420, altitudeM: 10600 }
    ]
  }
]
