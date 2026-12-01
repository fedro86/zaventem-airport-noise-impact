import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { CONFIG } from "../js/config.js";
import {
  buildStatesUrl,
  enrichAircraftType,
  hasPosition,
  isInsideBbox,
  parseStateVector,
} from "../js/adsb.js";
import { formatAltitude, formatDecibels } from "../js/format.js";
import { noiseBand, resolveNoise } from "../js/noise.js";
import { heatColor, heatSamples, kernelWeight } from "../js/heatmap.js";
import {
  FORECAST_DAYS,
  createForecastPlaceholder,
  createHeatmapModel,
  createWindPlaceholder,
} from "../js/placeholders.js";

const noise = JSON.parse(await readFile(new URL("../data/aircraft-noise.json", import.meta.url), "utf8"));
const regions = JSON.parse(await readFile(new URL("../data/regions.geojson", import.meta.url), "utf8"));
const sample = JSON.parse(await readFile(new URL("../data/sample-aircraft.json", import.meta.url), "utf8"));

assert.equal(noise.meta.unit, "dB(A)");
assert.match(noise.meta.disclaimer, /not measurements/i);
assert.equal(noise.categories.length, 21);
assert.deepEqual(
  noise.categories.map((entry) => entry.openskyCategory),
  [...Array(21).keys()],
);

const categoryIds = new Set(noise.categories.map((entry) => entry.id));
const typeCodes = new Set();
for (const type of noise.types) {
  assert.equal(typeCodes.has(type.typeCode), false, `duplicate type ${type.typeCode}`);
  typeCodes.add(type.typeCode);
  assert.ok(categoryIds.has(type.categoryId), type.typeCode);
  assert.ok(type.referenceDbA >= 40 && type.referenceDbA <= 120, type.typeCode);
}

const heavy = resolveNoise(noise, { categoryCode: 6, typeCode: null });
assert.equal(heavy.matchedBy, "category");
assert.equal(heavy.category.id, "heavy");
assert.equal(heavy.referenceDbA, 93);

const typed = resolveNoise(noise, { categoryCode: 4, typeCode: "b77w" });
assert.equal(typed.matchedBy, "type");
assert.equal(typed.type.typeCode, "B77W");
assert.equal(typed.category.id, "heavy");
assert.equal(typed.referenceDbA, 95);

const neo = resolveNoise(noise, { categoryCode: 4, typeCode: "A20N" });
assert.equal(neo.referenceDbA, 82);
assert.equal(neo.category.id, "large");

const unknown = resolveNoise(noise, { categoryCode: 99, typeCode: null });
assert.equal(unknown.category.id, "unknown");
assert.equal(unknown.referenceDbA, null);
assert.equal(noiseBand(70), "low");
assert.equal(noiseBand(82), "medium");
assert.equal(noiseBand(88), "high");
assert.equal(noiseBand(95), "severe");
assert.equal(noiseBand(null), "unknown");

const vector = [
  "abc123",
  "BEL1   ",
  "Belgium",
  1,
  2,
  4.5,
  50.85,
  1000,
  false,
  80,
  250,
  -3,
  null,
  1100,
  "1000",
  false,
  0,
  4,
];
const parsed = parseStateVector(vector);
assert.equal(parsed.callsign, "BEL1");
assert.equal(parsed.latitude, 50.85);
assert.equal(parsed.longitude, 4.5);
assert.equal(parsed.baroAltitudeM, 1000);
assert.equal(parsed.categoryCode, 4);
assert.equal(parsed.typeCode, null);
assert.equal(parsed.typeSource, "unresolved");
assert.equal(hasPosition(parsed), true);
assert.equal(hasPosition(parseStateVector(["abc", "X", "Belgium", 0, 0, null, null, null, false, null, null, null, null, null, null, false, 0, 0])), false);

const statesUrl = new URL(buildStatesUrl(CONFIG.opensky.baseUrl, CONFIG.opensky.bbox));
assert.equal(statesUrl.searchParams.get("lamin"), String(CONFIG.opensky.bbox.lamin));
assert.equal(statesUrl.searchParams.get("lomax"), String(CONFIG.opensky.bbox.lomax));

const unresolved = await enrichAircraftType(parsed);
assert.equal(unresolved.typeCode, null);
assert.equal(unresolved.typeSource, "unresolved");
const fixture = await enrichAircraftType({ ...parsed, typeCode: "a20n", typeSource: "fixture" });
assert.equal(fixture.typeCode, "A20N");
assert.equal(fixture.typeSource, "fixture");

const wind = createWindPlaceholder();
assert.equal(wind.implemented, false);
assert.equal(wind.directionDeg, null);
assert.equal(wind.speedKt, null);
assert.equal(wind.source, null);

const forecast = createForecastPlaceholder(new Date("2026-06-15T12:00:00Z"), "Europe/Brussels");
assert.equal(forecast.implemented, false);
assert.equal(forecast.days, FORECAST_DAYS);
assert.deepEqual(
  forecast.entries.map((entry) => entry.date),
  ["2026-06-16", "2026-06-17", "2026-06-18"],
);
assert.equal(forecast.entries[0].label, "Tue 16 Jun");
assert.ok(forecast.entries.every((entry) => entry.summary === null && entry.windSpeedKt === null));

const heatmap = createHeatmapModel();
assert.equal(heatmap.implemented, true);
assert.equal(heatmap.enabled, true);
assert.equal(heatmap.metric, "gaussian-kernel");
assert.equal(heatmap.radiusMeters, 8000);

const groundWeight = kernelWeight({ onGround: true, baroAltitudeM: 56 }, 85);
const cruiseWeight = kernelWeight({ onGround: false, baroAltitudeM: 11000 }, 95);
assert.ok(groundWeight > 0.4);
assert.ok(cruiseWeight < 0.05);
assert.ok(groundWeight > cruiseWeight);
assert.equal(kernelWeight({ onGround: true, baroAltitudeM: 0 }, null), 0);
const cold = heatColor(0);
const hot = heatColor(1);
assert.equal(cold[3], 0);
assert.ok(hot[0] > hot[2]);
assert.ok(hot[3] > 180);

const kernels = heatSamples([
  {
    aircraft: {
      latitude: 50.9,
      longitude: 4.48,
      onGround: false,
      trueTrack: 90,
      baroAltitudeM: 800,
    },
    noise: { referenceDbA: 84 },
  },
]);
assert.ok(kernels.length >= 2);
assert.ok(kernels[0].weight > kernels[kernels.length - 1].weight);

assert.equal(regions.type, "FeatureCollection");
assert.equal(regions.features.length, 2);
const byZone = Object.fromEntries(regions.features.map((feature) => [feature.properties.zone, feature]));
for (const feature of regions.features) {
  const ring = feature.geometry.coordinates[0];
  assert.deepEqual(ring[0], ring[ring.length - 1], feature.properties.id);
  assert.equal(feature.properties.precision, "approximate-scaffold");
}
const airport = [CONFIG.airport.lng, CONFIG.airport.lat];
const grandPlace = [4.3525, 50.8467];
assert.equal(ringContains(byZone.flanders.geometry.coordinates[0], airport), true);
assert.equal(ringContains(byZone.brussels.geometry.coordinates[0], airport), false);
assert.equal(ringContains(byZone.brussels.geometry.coordinates[0], grandPlace), true);
assert.equal(ringContains(byZone.flanders.geometry.coordinates[0], grandPlace), false);

assert.ok(sample.aircraft.length >= 5);
for (const aircraft of sample.aircraft) {
  assert.equal(hasPosition(aircraft), true);
  assert.equal(isInsideBbox(aircraft, CONFIG.opensky.bbox), true);
  assert.ok(typeCodes.has(aircraft.typeCode), aircraft.callsign);
  const noiseRow = resolveNoise(noise, aircraft);
  assert.equal(Number.isFinite(noiseRow.referenceDbA), true, aircraft.callsign);
}

assert.match(formatAltitude(820, false), /ft$/);
assert.equal(formatAltitude(56, true), "On ground");
assert.equal(formatDecibels(null), "— dB");
assert.equal(formatDecibels(84), "84 dB");

console.log("Scaffold checks passed.");

function ringContains(ring, point) {
  const [lon, lat] = point;
  let inside = false;
  for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index, index += 1) {
    const [xi, yi] = ring[index];
    const [xj, yj] = ring[previous];
    const crosses = yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (crosses) inside = !inside;
  }
  return inside;
}
