/**
 * OpenSky Network state-vector client.
 *
 * Anonymous browser access is credit-limited, so polling stays opt-in.
 * Do not put OpenSky credentials in this file. A later proxy should hold them.
 *
 * State vector indexes follow the public REST docs:
 * 0 icao24, 1 callsign, 2 origin_country, 3 time_position, 4 last_contact,
 * 5 longitude, 6 latitude, 7 baro_altitude (m), 8 on_ground, 9 velocity (m/s),
 * 10 true_track (deg), 11 vertical_rate (m/s), 12 sensors, 13 geo_altitude,
 * 14 squawk, 15 spi, 16 position_source, 17 category.
 * Category is the ADS-B emitter class, not an ICAO type designator.
 */

const STATE_INDEX = {
  icao24: 0,
  callsign: 1,
  originCountry: 2,
  longitude: 5,
  latitude: 6,
  baroAltitudeM: 7,
  onGround: 8,
  velocityMs: 9,
  trueTrack: 10,
  verticalRateMs: 11,
  categoryCode: 17,
};

export function buildStatesUrl(baseUrl, bbox) {
  const url = new URL(baseUrl);
  url.searchParams.set("lamin", String(bbox.lamin));
  url.searchParams.set("lomin", String(bbox.lomin));
  url.searchParams.set("lamax", String(bbox.lamax));
  url.searchParams.set("lomax", String(bbox.lomax));
  return url.toString();
}

export function parseStateVector(vector) {
  if (!Array.isArray(vector)) {
    throw new TypeError("OpenSky state vector must be an array");
  }
  const callsign = vector[STATE_INDEX.callsign];
  const categoryCode = vector[STATE_INDEX.categoryCode];
  return {
    icao24: String(vector[STATE_INDEX.icao24] ?? ""),
    callsign: typeof callsign === "string" && callsign.trim() ? callsign.trim() : "Unknown",
    originCountry: vector[STATE_INDEX.originCountry] || "Unknown",
    longitude: finiteOrNull(vector[STATE_INDEX.longitude]),
    latitude: finiteOrNull(vector[STATE_INDEX.latitude]),
    baroAltitudeM: finiteOrNull(vector[STATE_INDEX.baroAltitudeM]),
    onGround: Boolean(vector[STATE_INDEX.onGround]),
    velocityMs: finiteOrNull(vector[STATE_INDEX.velocityMs]),
    trueTrack: finiteOrNull(vector[STATE_INDEX.trueTrack]),
    verticalRateMs: finiteOrNull(vector[STATE_INDEX.verticalRateMs]),
    categoryCode: Number.isInteger(categoryCode) ? categoryCode : 0,
    typeCode: null,
    typeSource: "unresolved",
  };
}

export function hasPosition(aircraft) {
  return Number.isFinite(aircraft.latitude) && Number.isFinite(aircraft.longitude);
}

export function isInsideBbox(aircraft, bbox) {
  return (
    aircraft.latitude >= bbox.lamin &&
    aircraft.latitude <= bbox.lamax &&
    aircraft.longitude >= bbox.lomin &&
    aircraft.longitude <= bbox.lomax
  );
}

/**
 * ICAO type designators are not in the state vector. This hook is the place
 * to join a hex/type table later. The default resolver leaves live traffic
 * unresolved and keeps type codes that already arrived on a fixture.
 */
export async function enrichAircraftType(aircraft, resolver = unresolvedTypeResolver) {
  const result = await resolver(aircraft);
  const typeCode = normalizeTypeCode(result?.typeCode ?? aircraft.typeCode);
  return {
    ...aircraft,
    typeCode,
    typeSource: result?.typeSource ?? (typeCode ? "fixture" : "unresolved"),
  };
}

export async function unresolvedTypeResolver(aircraft) {
  const typeCode = normalizeTypeCode(aircraft.typeCode);
  if (typeCode) {
    return { typeCode, typeSource: aircraft.typeSource || "fixture" };
  }
  return { typeCode: null, typeSource: "unresolved" };
}

export async function fetchTraffic({
  baseUrl,
  bbox,
  timeoutMs,
  forceSample = false,
  sampleUrl,
  fetchImpl = fetch,
}) {
  if (forceSample) {
    const aircraft = await loadSample(sampleUrl, bbox, fetchImpl);
    return {
      source: "sample",
      aircraft,
      fetchedAt: new Date().toISOString(),
      reason: "sample mode",
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(buildStatesUrl(baseUrl, bbox), {
      signal: controller.signal,
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      throw new Error(`OpenSky responded ${response.status}`);
    }
    const body = await response.json();
    const aircraft = (body.states ?? [])
      .map(parseStateVector)
      .filter(hasPosition)
      .filter((aircraftState) => isInsideBbox(aircraftState, bbox));
    const fetchedAt =
      Number.isFinite(body.time) ? new Date(body.time * 1000).toISOString() : new Date().toISOString();
    return { source: "opensky", aircraft, fetchedAt, reason: null };
  } catch (error) {
    const aircraft = await loadSample(sampleUrl, bbox, fetchImpl);
    const reason = error.name === "AbortError" ? "OpenSky timed out" : error.message;
    return {
      source: "sample",
      aircraft,
      fetchedAt: new Date().toISOString(),
      reason,
    };
  } finally {
    clearTimeout(timer);
  }
}

async function loadSample(sampleUrl, bbox, fetchImpl) {
  const response = await fetchImpl(sampleUrl);
  if (!response.ok) {
    throw new Error(`Sample tracks request failed (${response.status})`);
  }
  const body = await response.json();
  return (body.aircraft ?? []).map(normalizeFixture).filter(hasPosition).filter((aircraft) => isInsideBbox(aircraft, bbox));
}

function normalizeFixture(raw) {
  return {
    icao24: String(raw.icao24 ?? ""),
    callsign: typeof raw.callsign === "string" && raw.callsign.trim() ? raw.callsign.trim() : "Unknown",
    originCountry: raw.originCountry || "Unknown",
    longitude: finiteOrNull(raw.longitude),
    latitude: finiteOrNull(raw.latitude),
    baroAltitudeM: finiteOrNull(raw.baroAltitudeM),
    onGround: Boolean(raw.onGround),
    velocityMs: finiteOrNull(raw.velocityMs),
    trueTrack: finiteOrNull(raw.trueTrack),
    verticalRateMs: finiteOrNull(raw.verticalRateMs),
    categoryCode: Number.isInteger(raw.categoryCode) ? raw.categoryCode : 0,
    typeCode: normalizeTypeCode(raw.typeCode),
    typeSource: normalizeTypeCode(raw.typeCode) ? "fixture" : "unresolved",
  };
}

function normalizeTypeCode(typeCode) {
  if (typeof typeCode !== "string") return null;
  const trimmed = typeCode.trim().toUpperCase();
  return trimmed.length > 0 ? trimmed : null;
}

function finiteOrNull(value) {
  const number = typeof value === "number" ? value : Number.NaN;
  return Number.isFinite(number) ? number : null;
}
