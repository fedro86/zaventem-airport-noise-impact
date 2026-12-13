/**
 * Open-Meteo forecast client for Brussels Airport (EBBR).
 *
 * Speeds are requested in knots. No API key is required. The runway hint is
 * wind-only: runway 25 is kept when that end has at most 5 kt of tailwind and
 * no other runway has more than 2 kt of extra headwind. Under 3 kt the hint
 * stays with 25. It is not the airport's preferential runway system.
 */

import { formatCardinal } from "./format.js";
import { FORECAST_DAYS, createForecastPlaceholder, createWindPlaceholder } from "./placeholders.js";

const CALM_KT = 3;
const TAILWIND_LIMIT_KT = 5;
const PREFERENCE_MARGIN_KT = 2;

const KNOT_FACTORS = {
  kn: 1,
  kt: 1,
  "km/h": 1 / 1.852,
  "m/s": 1.943844,
  mph: 0.868976,
};

const WEATHER_PHRASES = new Map([
  [0, "clear"],
  [1, "mainly clear"],
  [2, "partly cloudy"],
  [3, "overcast"],
  [45, "fog"],
  [48, "fog"],
  [51, "drizzle"],
  [53, "drizzle"],
  [55, "drizzle"],
  [56, "freezing drizzle"],
  [57, "freezing drizzle"],
  [61, "light rain"],
  [63, "rain"],
  [65, "heavy rain"],
  [66, "freezing rain"],
  [67, "freezing rain"],
  [71, "snow"],
  [73, "snow"],
  [75, "snow"],
  [77, "snow"],
  [80, "light rain"],
  [81, "rain"],
  [82, "heavy rain"],
  [85, "snow"],
  [86, "snow"],
  [95, "thunder"],
  [96, "thunder"],
  [99, "thunder"],
]);

/** Earlier entries win an equal-headwind tie. Runway 25 is also preferred when the margin is small. */
export const EBBR_RUNWAYS = Object.freeze([
  Object.freeze({
    id: "25",
    headingDeg: 250,
    exposure: "Departures on 25 head west-southwest, toward Brussels and the western belt.",
  }),
  Object.freeze({
    id: "07",
    headingDeg: 70,
    exposure: "Departures on 07 head east-northeast over the eastern Flemish belt. Arrivals then come across Brussels.",
  }),
  Object.freeze({
    id: "01",
    headingDeg: 10,
    exposure: "Departures on 01 head north over the Flemish side, away from central Brussels.",
  }),
  Object.freeze({
    id: "19",
    headingDeg: 190,
    exposure: "Departures on 19 head south. This cross runway is used less often than 25 or 07.",
  }),
]);

export function loadingWeather(now = new Date(), timeZone = "Europe/Brussels") {
  const wind = createWindPlaceholder();
  wind.status = "loading";
  wind.source = "open-meteo";
  const forecast = createForecastPlaceholder(now, timeZone);
  forecast.status = "loading";
  forecast.provider = "open-meteo";
  return { wind, forecast };
}

export function unavailableWeather(message, now = new Date(), timeZone = "Europe/Brussels") {
  const wind = createWindPlaceholder();
  wind.status = "error";
  wind.source = "open-meteo";
  wind.message = message;
  const forecast = createForecastPlaceholder(now, timeZone);
  forecast.status = "error";
  forecast.provider = "open-meteo";
  forecast.message = message;
  return { wind, forecast };
}

export function buildOpenMeteoUrl({ baseUrl, latitude, longitude, timeZone, forecastDays = FORECAST_DAYS, windSpeedUnit = "kn" }) {
  const url = new URL(baseUrl);
  url.searchParams.set("latitude", String(latitude));
  url.searchParams.set("longitude", String(longitude));
  url.searchParams.set("timezone", timeZone);
  url.searchParams.set("wind_speed_unit", windSpeedUnit);
  url.searchParams.set("forecast_days", String(forecastDays + 1));
  url.searchParams.set("current", "weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m");
  url.searchParams.set("daily", "weather_code,wind_speed_10m_max,wind_direction_10m_dominant,wind_gusts_10m_max,precipitation_sum");
  return url.toString();
}

export function suggestRunway(directionDeg, speedKt) {
  if (!Number.isFinite(directionDeg) || !Number.isFinite(speedKt) || speedKt < 0) return null;
  const from = ((directionDeg % 360) + 360) % 360;
  const components = EBBR_RUNWAYS.map((runway) => {
    const delta = ((from - runway.headingDeg) * Math.PI) / 180;
    return {
      ...runway,
      headwindKt: speedKt * Math.cos(delta),
      crosswindKt: Math.abs(speedKt * Math.sin(delta)),
    };
  });
  const preferred = components.find((runway) => runway.id === "25");
  if (speedKt < CALM_KT) return presentRunway(preferred, { calm: true });
  const best = components.reduce((winner, runway) => (runway.headwindKt > winner.headwindKt ? runway : winner));
  const prefer25 =
    preferred.headwindKt >= -TAILWIND_LIMIT_KT &&
    best.headwindKt - preferred.headwindKt <= PREFERENCE_MARGIN_KT;
  return presentRunway(prefer25 ? preferred : best, { calm: false });
}

export function parseOpenMeteo(payload, { now = new Date(), timeZone = "Europe/Brussels", forecastDays = FORECAST_DAYS } = {}) {
  if (payload == null || typeof payload !== "object" || Array.isArray(payload)) {
    return unavailableWeather("Open-Meteo returned an unreadable forecast.", now, timeZone);
  }
  if (payload.error === true) {
    return unavailableWeather(
      cleanMessage(payload.reason, "Open-Meteo rejected the forecast request."),
      now,
      timeZone,
    );
  }
  return {
    wind: mapCurrent(payload, timeZone),
    forecast: mapDaily(payload, { now, timeZone, forecastDays }),
  };
}

export async function fetchWeather({
  baseUrl,
  latitude,
  longitude,
  timeZone,
  timeoutMs,
  forecastDays = FORECAST_DAYS,
  windSpeedUnit = "kn",
  now = new Date(),
  fetchImpl = fetch,
} = {}) {
  const zone = timeZone || "Europe/Brussels";
  if (typeof baseUrl !== "string" || !Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return unavailableWeather("Open-Meteo is not configured for EBBR.", now, zone);
  }

  let url;
  try {
    url = buildOpenMeteoUrl({ baseUrl, latitude, longitude, timeZone: zone, forecastDays, windSpeedUnit });
  } catch {
    return unavailableWeather("Open-Meteo is not configured for EBBR.", now, zone);
  }

  const timeout = Number.isFinite(timeoutMs) ? timeoutMs : 8000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetchImpl(url, {
      signal: controller.signal,
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    if (!response || response.ok !== true) {
      const status = response && Number.isInteger(response.status) ? response.status : "unknown";
      return unavailableWeather(`Open-Meteo responded ${status}.`, now, zone);
    }
    let body;
    try {
      body = await response.json();
    } catch (error) {
      const malformed = error instanceof SyntaxError || error?.name === "SyntaxError";
      return unavailableWeather(
        malformed ? "Open-Meteo returned malformed JSON." : cleanMessage(error?.message, "Open-Meteo returned an unreadable forecast."),
        now,
        zone,
      );
    }
    return parseOpenMeteo(body, { now, timeZone: zone, forecastDays });
  } catch (error) {
    const timedOut = error?.name === "AbortError";
    return unavailableWeather(
      timedOut ? "Open-Meteo timed out." : cleanMessage(error?.message, "Open-Meteo could not be reached."),
      now,
      zone,
    );
  } finally {
    clearTimeout(timer);
  }
}

function mapCurrent(payload, timeZone) {
  const wind = createWindPlaceholder();
  wind.source = "open-meteo";
  wind.timeZone = timeZone;
  const current = payload.current;
  if (current == null || typeof current !== "object" || Array.isArray(current)) {
    wind.status = "empty";
    wind.message = "Open-Meteo returned no current wind for EBBR.";
    return wind;
  }

  const units = payload.current_units && typeof payload.current_units === "object" ? payload.current_units : {};
  const directionDeg = normalizeDegrees(current.wind_direction_10m);
  const speedKt = toKnots(current.wind_speed_10m, units.wind_speed_10m);
  const gustKt = toKnots(current.wind_gusts_10m, units.wind_gusts_10m ?? units.wind_speed_10m);
  const weatherCode = weatherCodeValue(current.weather_code);
  wind.directionDeg = directionDeg;
  wind.speedKt = speedKt;
  wind.gustKt = gustKt;
  wind.weatherCode = weatherCode;
  wind.sky = skyLabel(weatherCode);
  wind.observedAt = openMeteoTimeToIso(current.time, payload.utc_offset_seconds);
  wind.runway = suggestRunway(directionDeg, speedKt);
  if (directionDeg == null && speedKt == null) {
    wind.status = "empty";
    wind.message = "Open-Meteo returned no usable wind speed or direction for EBBR.";
    return wind;
  }
  wind.status = "ready";
  wind.implemented = true;
  wind.message = null;
  return wind;
}

function mapDaily(payload, { now, timeZone, forecastDays }) {
  const forecast = createForecastPlaceholder(now, timeZone, forecastDays);
  forecast.provider = "open-meteo";
  const daily = payload.daily;
  if (daily == null || typeof daily !== "object" || !Array.isArray(daily.time)) {
    forecast.status = "empty";
    forecast.message = "Open-Meteo returned no daily forecast for EBBR.";
    return forecast;
  }

  const units = payload.daily_units && typeof payload.daily_units === "object" ? payload.daily_units : {};
  const speedUnit = units.wind_speed_10m_max;
  const gustUnit = units.wind_gusts_10m_max ?? speedUnit;
  const precipUnit = units.precipitation_sum;
  const byDate = new Map();
  daily.time.forEach((date, index) => {
    if (typeof date === "string") byDate.set(date, index);
  });

  let filled = 0;
  for (const entry of forecast.entries) {
    const index = byDate.get(entry.date);
    if (index == null) continue;
    const directionDeg = normalizeDegrees(seriesValue(daily.wind_direction_10m_dominant, index));
    const speedKt = toKnots(seriesValue(daily.wind_speed_10m_max, index), speedUnit);
    const gustKt = toKnots(seriesValue(daily.wind_gusts_10m_max, index), gustUnit);
    const precipMm = toMillimetres(seriesValue(daily.precipitation_sum, index), precipUnit);
    const weatherCode = weatherCodeValue(seriesValue(daily.weather_code, index));
    const runway = suggestRunway(directionDeg, speedKt);
    entry.windDirectionDeg = directionDeg;
    entry.windSpeedKt = speedKt;
    entry.windGustKt = gustKt;
    entry.precipMm = precipMm;
    entry.weatherCode = weatherCode;
    entry.summary = describeDay({ directionDeg, speedKt, gustKt, weatherCode, precipMm });
    entry.runwayId = runway?.id ?? null;
    entry.runwayHint = runway?.exposure ?? null;
    if (directionDeg != null || speedKt != null) filled += 1;
  }

  if (filled === 0) {
    forecast.status = "empty";
    forecast.message = "Open-Meteo did not include a usable 3-day wind forecast for EBBR.";
    return forecast;
  }
  forecast.status = "ready";
  forecast.implemented = true;
  forecast.message = null;
  return forecast;
}

function describeDay({ directionDeg, speedKt, gustKt, weatherCode, precipMm }) {
  const parts = [];
  const cardinal = formatCardinal(directionDeg);
  if (cardinal && Number.isFinite(speedKt)) parts.push(`${cardinal} ${speedKt} kt`);
  else if (Number.isFinite(speedKt)) parts.push(`${speedKt} kt`);
  if (Number.isFinite(gustKt) && Number.isFinite(speedKt) && gustKt > speedKt) parts.push(`gust ${gustKt} kt`);
  const sky = weatherPhrase(weatherCode);
  if (sky) parts.push(sky);
  const rain = formatMillimetres(precipMm);
  if (rain) parts.push(rain);
  return parts.length > 0 ? parts.join(" · ") : null;
}

function presentRunway(runway, { calm }) {
  const headwindKt = Math.round(runway.headwindKt);
  const crosswindKt = Math.round(runway.crosswindKt);
  let summary;
  if (calm) {
    summary = `Wind is calm, so the usual daytime preference is runway ${runway.id}. ${runway.exposure}`;
  } else {
    summary = `Wind favours runway ${runway.id} (${componentPhrase(headwindKt)}). ${runway.exposure}`;
    if (crosswindKt >= 15) summary += ` Crosswind on that runway is about ${crosswindKt} kt.`;
  }
  return {
    id: runway.id,
    headingDeg: runway.headingDeg,
    headwindKt,
    crosswindKt,
    calm,
    exposure: runway.exposure,
    summary,
  };
}

function componentPhrase(headwindKt) {
  if (headwindKt > 0) return `about ${headwindKt} kt headwind`;
  if (headwindKt < 0) return `about ${Math.abs(headwindKt)} kt tailwind`;
  return "little wind along the runway";
}

function weatherPhrase(code) {
  if (!Number.isInteger(code)) return null;
  return WEATHER_PHRASES.get(code) ?? null;
}

function skyLabel(code) {
  const phrase = weatherPhrase(code);
  if (!phrase) return null;
  return phrase.replace(/(^|\s)\S/g, (chunk) => chunk.toUpperCase());
}

function openMeteoTimeToIso(localTime, utcOffsetSeconds) {
  if (typeof localTime !== "string") return null;
  const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(?::\d{2})?$/.exec(localTime);
  if (!match) return null;
  if (typeof utcOffsetSeconds !== "number" || !Number.isFinite(utcOffsetSeconds)) return null;
  const sign = utcOffsetSeconds >= 0 ? "+" : "-";
  const abs = Math.abs(Math.trunc(utcOffsetSeconds));
  const hours = String(Math.floor(abs / 3600)).padStart(2, "0");
  const minutes = String(Math.floor((abs % 3600) / 60)).padStart(2, "0");
  const iso = `${match[1]}:00${sign}${hours}:${minutes}`;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

function toKnots(value, unit) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return null;
  const factor = unit == null ? 1 : KNOT_FACTORS[unit];
  if (factor == null) return null;
  return Math.round(value * factor);
}

function toMillimetres(value, unit) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return null;
  const factor = unit == null || unit === "mm" ? 1 : unit === "inch" ? 25.4 : null;
  if (factor == null) return null;
  return Math.round(value * factor * 10) / 10;
}

function formatMillimetres(mm) {
  if (!Number.isFinite(mm) || mm <= 0) return null;
  const rounded = Math.round(mm * 10) / 10;
  if (rounded <= 0) return null;
  return Number.isInteger(rounded) ? `${rounded} mm` : `${rounded.toFixed(1)} mm`;
}

function normalizeDegrees(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return ((Math.round(value) % 360) + 360) % 360;
}

function weatherCodeValue(value) {
  if (!Number.isInteger(value) || value < 0 || value > 99) return null;
  return value;
}

function seriesValue(series, index) {
  if (!Array.isArray(series) || index < 0 || index >= series.length) return null;
  return series[index];
}

function cleanMessage(value, fallback) {
  if (typeof value !== "string") return fallback;
  const trimmed = value.replace(/\s+/g, " ").trim();
  if (!trimmed) return fallback;
  return trimmed.length > 180 ? `${trimmed.slice(0, 177)}...` : trimmed;
}
