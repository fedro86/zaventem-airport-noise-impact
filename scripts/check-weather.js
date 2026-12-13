import assert from "node:assert/strict";
import { CONFIG } from "../js/config.js";
import { formatCardinal, formatDegrees, formatKnots, formatWindDirection } from "../js/format.js";
import { FORECAST_DAYS, createForecastPlaceholder, createWindPlaceholder } from "../js/placeholders.js";
import { renderForecast, renderWind } from "../js/panels.js";
import {
  EBBR_RUNWAYS,
  buildOpenMeteoUrl,
  fetchWeather,
  loadingWeather,
  parseOpenMeteo,
  suggestRunway,
} from "../js/weather.js";

installDocument();
globalThis.fetch = async () => {
  throw new Error("live network is not allowed in checks");
};

const SAMPLE_NOW = new Date("2026-12-13T16:45:00.000Z");
const SUMMER_NOON = new Date("2026-06-15T12:00:00Z");

assert.deepEqual(
  EBBR_RUNWAYS.map((runway) => [runway.id, runway.headingDeg]),
  [
    ["25", 250],
    ["07", 70],
    ["01", 10],
    ["19", 190],
  ],
);

assert.equal(formatCardinal(0), "N");
assert.equal(formatCardinal(11.24), "N");
assert.equal(formatCardinal(11.25), "NNE");
assert.equal(formatCardinal(272), "W");
assert.equal(formatCardinal(253), "WSW");
assert.equal(formatCardinal(233), "SW");
assert.equal(formatCardinal(219), "SW");
assert.equal(formatCardinal(202), "SSW");
assert.equal(formatCardinal(348.75), "N");
assert.equal(formatCardinal(-10), "N");
assert.equal(formatCardinal(Number.NaN), null);
assert.equal(formatDegrees(272), "272°");
assert.equal(formatDegrees(0), "000°");
assert.equal(formatDegrees(360), "000°");
assert.equal(formatDegrees(-1), "359°");
assert.equal(formatDegrees(null), "—");
assert.equal(formatWindDirection(272), "272° W");
assert.equal(formatWindDirection(null), "—");
assert.equal(formatKnots(9.5), "10 kt");
assert.equal(formatKnots(0), "0 kt");
assert.equal(formatKnots(null), "—");

const west = suggestRunway(250, 15);
assert.equal(west.id, "25");
assert.equal(west.calm, false);
assert.equal(west.headwindKt, 15);
assert.equal(west.crosswindKt, 0);
assert.match(west.summary, /runway 25/i);
assert.match(west.exposure, /Brussels/);

assert.equal(suggestRunway(70, 12).id, "07");
assert.equal(suggestRunway(70, 12).headwindKt, 12);
assert.match(suggestRunway(70, 12).exposure, /Flemish/);
assert.equal(suggestRunway(10, 20).id, "01");
assert.equal(suggestRunway(190, 14).id, "19");
assert.equal(suggestRunway(220, 18).id, "25");
assert.equal(suggestRunway(70, 2).id, "25");
assert.equal(suggestRunway(70, 2).calm, true);
assert.match(suggestRunway(90, 0).summary, /calm/i);
assert.equal(suggestRunway(70, 3).id, "07");
assert.equal(suggestRunway(70, 3).calm, false);

const cross = suggestRunway(310, 20);
assert.equal(cross.id, "25");
assert.equal(cross.crosswindKt, 17);
assert.match(cross.summary, /Crosswind on that runway is about 17 kt/);

assert.equal(suggestRunway(null, 10), null);
assert.equal(suggestRunway(10, Number.NaN), null);
assert.equal(suggestRunway(10, -1), null);
assert.equal(suggestRunway(undefined, undefined), null);

const sample = parseOpenMeteo(brusselsSample(), { now: SAMPLE_NOW, timeZone: "Europe/Brussels" });
assert.equal(sample.wind.status, "ready");
assert.equal(sample.wind.implemented, true);
assert.equal(sample.wind.source, "open-meteo");
assert.equal(sample.wind.directionDeg, 272);
assert.equal(sample.wind.speedKt, 10);
assert.equal(sample.wind.gustKt, 16);
assert.equal(sample.wind.sky, "Overcast");
assert.equal(sample.wind.weatherCode, 3);
assert.equal(sample.wind.observedAt, "2026-12-13T16:45:00.000Z");
assert.equal(sample.wind.timeZone, "Europe/Brussels");
assert.equal(sample.wind.runway.id, "25");
assert.equal(sample.wind.runway.headwindKt, 9);
assert.match(sample.wind.runway.summary, /Brussels/);
assert.equal(sample.forecast.status, "ready");
assert.equal(sample.forecast.implemented, true);
assert.equal(sample.forecast.provider, "open-meteo");
assert.equal(sample.forecast.days, FORECAST_DAYS);
assert.deepEqual(
  sample.forecast.entries.map((entry) => entry.date),
  ["2026-12-14", "2026-12-15", "2026-12-16"],
);
assert.deepEqual(
  sample.forecast.entries.map((entry) => entry.label),
  ["Mon 14 Dec", "Tue 15 Dec", "Wed 16 Dec"],
);
assert.deepEqual(
  sample.forecast.entries.map((entry) => entry.summary),
  [
    "SW 12 kt · gust 21 kt · drizzle · 0.6 mm",
    "SW 12 kt · gust 21 kt · overcast",
    "SSW 12 kt · gust 26 kt · overcast",
  ],
);
assert.deepEqual(
  sample.forecast.entries.map((entry) => entry.runwayId),
  ["25", "25", "19"],
);
assert.deepEqual(
  sample.forecast.entries.map((entry) => entry.precipMm),
  [0.6, 0, 0],
);
assert.match(sample.forecast.entries[0].runwayHint, /Brussels/);
assert.match(sample.forecast.entries[2].runwayHint, /south/i);
assert.equal(sample.forecast.entries.some((entry) => entry.date === "2026-12-13"), false);

const summer = parseOpenMeteo(
  {
    utc_offset_seconds: 7200,
    current: { time: "2026-06-15T14:00", wind_speed_10m: 12, wind_direction_10m: 250 },
  },
  { now: SUMMER_NOON, timeZone: "Europe/Brussels" },
);
assert.equal(summer.wind.observedAt, "2026-06-15T12:00:00.000Z");
assert.equal(summer.forecast.status, "empty");

const converted = parseOpenMeteo(
  {
    current_units: { wind_speed_10m: "km/h", wind_gusts_10m: "km/h" },
    current: { wind_speed_10m: 18.52, wind_direction_10m: 360.6, wind_gusts_10m: 37.04, weather_code: 0 },
    daily_units: { wind_speed_10m_max: "km/h", wind_gusts_10m_max: "km/h", precipitation_sum: "inch" },
    daily: {
      time: ["2026-06-16", "2026-06-17", "2026-06-18"],
      weather_code: [61, 4, null],
      wind_speed_10m_max: [18.52, 0, 10],
      wind_direction_10m_dominant: [70, 10, "east"],
      wind_gusts_10m_max: [20, 0, 10],
      precipitation_sum: [0.2, 0, -1],
    },
  },
  { now: SUMMER_NOON, timeZone: "Europe/Brussels" },
);
assert.equal(converted.wind.directionDeg, 1);
assert.equal(converted.wind.speedKt, 10);
assert.equal(converted.wind.gustKt, 20);
assert.equal(converted.wind.sky, "Clear");
assert.equal(converted.wind.runway.id, "01");
assert.equal(converted.forecast.entries[0].windSpeedKt, 10);
assert.equal(converted.forecast.entries[0].precipMm, 5.1);
assert.equal(converted.forecast.entries[0].summary, "ENE 10 kt · gust 11 kt · light rain · 5.1 mm");
assert.equal(converted.forecast.entries[0].runwayId, "07");
assert.equal(converted.forecast.entries[1].summary, "N 0 kt");
assert.equal(converted.forecast.entries[1].runwayId, "25");
assert.equal(converted.forecast.entries[2].windDirectionDeg, null);
assert.equal(converted.forecast.entries[2].windSpeedKt, 5);
assert.equal(converted.forecast.entries[2].runwayId, null);
assert.equal(converted.forecast.entries[2].precipMm, null);

const unknownUnit = parseOpenMeteo(
  {
    current_units: { wind_speed_10m: "beaufort" },
    current: { wind_speed_10m: 4, wind_direction_10m: -10, wind_gusts_10m: 5, weather_code: 4 },
  },
  { now: SUMMER_NOON, timeZone: "Europe/Brussels" },
);
assert.equal(unknownUnit.wind.status, "ready");
assert.equal(unknownUnit.wind.directionDeg, 350);
assert.equal(unknownUnit.wind.speedKt, null);
assert.equal(unknownUnit.wind.gustKt, null);
assert.equal(unknownUnit.wind.sky, null);
assert.equal(unknownUnit.wind.runway, null);
assert.equal(unknownUnit.wind.observedAt, null);

const ignored = parseOpenMeteo(
  { current: { wind_speed_10m: "12", wind_direction_10m: "250" }, daily: { time: [] } },
  { now: SUMMER_NOON, timeZone: "Europe/Brussels" },
);
assert.equal(ignored.wind.status, "empty");
assert.match(ignored.wind.message, /no usable wind/i);
assert.equal(ignored.forecast.status, "empty");
assert.equal(ignored.wind.implemented, false);

const partial = parseOpenMeteo(
  {
    current: {},
    daily: {
      time: ["2026-06-16", "2026-06-17", "2026-06-18"],
      wind_speed_10m_max: [10],
      wind_direction_10m_dominant: [180],
      precipitation_sum: [null, "5", -1],
    },
  },
  { now: SUMMER_NOON, timeZone: "Europe/Brussels" },
);
assert.equal(partial.wind.status, "empty");
assert.equal(partial.forecast.status, "ready");
assert.equal(partial.forecast.entries[0].summary, "S 10 kt");
assert.equal(partial.forecast.entries[0].runwayId, "19");
assert.equal(partial.forecast.entries[1].summary, null);
assert.equal(partial.forecast.entries[2].summary, null);

const overnight = parseOpenMeteo(
  {
    daily: {
      time: ["2026-06-16", "2026-06-17", "2026-06-18", "2026-06-19"],
      wind_speed_10m_max: [4, 8, 9, 11],
      wind_direction_10m_dominant: [10, 20, 30, 40],
    },
  },
  { now: new Date("2026-06-15T22:30:00Z"), timeZone: "Europe/Brussels" },
);
assert.deepEqual(
  overnight.forecast.entries.map((entry) => entry.date),
  ["2026-06-17", "2026-06-18", "2026-06-19"],
);

for (const payload of [null, [], "nope", 4]) {
  const failed = parseOpenMeteo(payload, { now: SUMMER_NOON, timeZone: "Europe/Brussels" });
  assert.equal(failed.wind.status, "error");
  assert.equal(failed.forecast.status, "error");
  assert.match(failed.wind.message, /unreadable/i);
  assert.deepEqual(
    failed.forecast.entries.map((entry) => entry.date),
    ["2026-06-16", "2026-06-17", "2026-06-18"],
  );
}

const rejected = parseOpenMeteo(
  { error: true, reason: "  latitude out of range  " },
  { now: SUMMER_NOON, timeZone: "Europe/Brussels" },
);
assert.equal(rejected.wind.message, "latitude out of range");
assert.equal(rejected.forecast.message, "latitude out of range");
const blankReason = parseOpenMeteo({ error: true, reason: "   " }, { now: SUMMER_NOON, timeZone: "Europe/Brussels" });
assert.match(blankReason.wind.message, /rejected/i);
const longReason = parseOpenMeteo({ error: true, reason: "x".repeat(400) }, { now: SUMMER_NOON, timeZone: "Europe/Brussels" });
assert.equal(longReason.wind.message.length, 180);
assert.match(longReason.wind.message, /\.\.\.$/);

const calls = [];
const fetched = await fetchWeather({
  baseUrl: CONFIG.openMeteo.baseUrl,
  latitude: CONFIG.airport.lat,
  longitude: CONFIG.airport.lng,
  timeZone: CONFIG.timeZone,
  timeoutMs: CONFIG.openMeteo.timeoutMs,
  windSpeedUnit: CONFIG.openMeteo.windSpeedUnit,
  forecastDays: FORECAST_DAYS,
  now: SAMPLE_NOW,
  fetchImpl: async (url) => {
    calls.push(url);
    return jsonResponse(brusselsSample());
  },
});
assert.equal(calls.length, 1);
const requestUrl = new URL(calls[0]);
assert.equal(`${requestUrl.origin}${requestUrl.pathname}`, "https://api.open-meteo.com/v1/forecast");
assert.equal(requestUrl.searchParams.get("latitude"), "50.901389");
assert.equal(requestUrl.searchParams.get("longitude"), "4.484444");
assert.equal(requestUrl.searchParams.get("timezone"), "Europe/Brussels");
assert.equal(requestUrl.searchParams.get("wind_speed_unit"), "kn");
assert.equal(requestUrl.searchParams.get("forecast_days"), "4");
assert.equal(requestUrl.searchParams.get("current"), "weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m");
assert.equal(
  requestUrl.searchParams.get("daily"),
  "weather_code,wind_speed_10m_max,wind_direction_10m_dominant,wind_gusts_10m_max,precipitation_sum",
);
assert.equal(fetched.wind.directionDeg, 272);
assert.equal(fetched.forecast.entries.length, 3);
assert.equal(buildOpenMeteoUrl({
  baseUrl: CONFIG.openMeteo.baseUrl,
  latitude: CONFIG.airport.lat,
  longitude: CONFIG.airport.lng,
  timeZone: CONFIG.timeZone,
  forecastDays: FORECAST_DAYS,
  windSpeedUnit: "kn",
}), calls[0]);

const blocked = await fetchWeather({
  baseUrl: CONFIG.openMeteo.baseUrl,
  latitude: CONFIG.airport.lat,
  longitude: CONFIG.airport.lng,
  timeZone: CONFIG.timeZone,
  timeoutMs: 50,
  now: SUMMER_NOON,
});
assert.equal(blocked.wind.status, "error");
assert.match(blocked.wind.message, /live network is not allowed/);
assert.equal(blocked.forecast.entries.length, FORECAST_DAYS);

const missing = await fetchWeather({
  baseUrl: CONFIG.openMeteo.baseUrl,
  latitude: CONFIG.airport.lat,
  longitude: CONFIG.airport.lng,
  timeZone: CONFIG.timeZone,
  timeoutMs: 50,
  now: SUMMER_NOON,
  fetchImpl: async () => jsonResponse({}, { ok: false, status: 503 }),
});
assert.equal(missing.wind.message, "Open-Meteo responded 503.");
assert.equal(missing.forecast.implemented, false);

const unknownStatus = await fetchWeather({
  baseUrl: CONFIG.openMeteo.baseUrl,
  latitude: CONFIG.airport.lat,
  longitude: CONFIG.airport.lng,
  timeZone: CONFIG.timeZone,
  timeoutMs: 50,
  now: SUMMER_NOON,
  fetchImpl: async () => ({ ok: false }),
});
assert.equal(unknownStatus.wind.message, "Open-Meteo responded unknown.");

const malformed = await fetchWeather({
  baseUrl: CONFIG.openMeteo.baseUrl,
  latitude: CONFIG.airport.lat,
  longitude: CONFIG.airport.lng,
  timeZone: CONFIG.timeZone,
  timeoutMs: 50,
  now: SUMMER_NOON,
  fetchImpl: async () => ({
    ok: true,
    status: 200,
    json: async () => {
      throw new SyntaxError("Unexpected token");
    },
  }),
});
assert.equal(malformed.wind.message, "Open-Meteo returned malformed JSON.");

const timedOut = await fetchWeather({
  baseUrl: CONFIG.openMeteo.baseUrl,
  latitude: CONFIG.airport.lat,
  longitude: CONFIG.airport.lng,
  timeZone: CONFIG.timeZone,
  timeoutMs: 20,
  now: SUMMER_NOON,
  fetchImpl: (_url, init) => new Promise((_resolve, reject) => {
    const fail = () => {
      const error = new Error("The operation was aborted");
      error.name = "AbortError";
      reject(error);
    };
    if (init?.signal?.aborted) {
      fail();
      return;
    }
    init?.signal?.addEventListener("abort", fail);
  }),
});
assert.equal(timedOut.wind.status, "error");
assert.equal(timedOut.wind.message, "Open-Meteo timed out.");
assert.equal(timedOut.forecast.message, "Open-Meteo timed out.");

const offline = await fetchWeather({
  baseUrl: CONFIG.openMeteo.baseUrl,
  latitude: CONFIG.airport.lat,
  longitude: CONFIG.airport.lng,
  timeZone: CONFIG.timeZone,
  timeoutMs: 50,
  now: SUMMER_NOON,
  fetchImpl: async () => {
    throw new TypeError("network down");
  },
});
assert.equal(offline.wind.message, "network down");

const blankFailure = await fetchWeather({
  baseUrl: CONFIG.openMeteo.baseUrl,
  latitude: CONFIG.airport.lat,
  longitude: CONFIG.airport.lng,
  timeZone: CONFIG.timeZone,
  timeoutMs: 50,
  now: SUMMER_NOON,
  fetchImpl: async () => {
    throw new Error("   ");
  },
});
assert.equal(blankFailure.wind.message, "Open-Meteo could not be reached.");

let fetchedDespiteConfig = false;
const unconfigured = await fetchWeather({
  baseUrl: "not a url",
  latitude: CONFIG.airport.lat,
  longitude: CONFIG.airport.lng,
  timeZone: CONFIG.timeZone,
  timeoutMs: 20,
  now: SUMMER_NOON,
  fetchImpl: async () => {
    fetchedDespiteConfig = true;
    return jsonResponse({});
  },
});
assert.equal(fetchedDespiteConfig, false);
assert.match(unconfigured.wind.message, /not configured/i);

const badCoordinates = await fetchWeather({
  baseUrl: CONFIG.openMeteo.baseUrl,
  latitude: Number.NaN,
  longitude: CONFIG.airport.lng,
  timeZone: CONFIG.timeZone,
  timeoutMs: 20,
  now: SUMMER_NOON,
  fetchImpl: async () => {
    fetchedDespiteConfig = true;
    return jsonResponse({});
  },
});
assert.equal(fetchedDespiteConfig, false);
assert.match(badCoordinates.wind.message, /not configured/i);

const windPanel = createElement("section");
renderWind(windPanel, createWindPlaceholder());
assert.equal(windPanel.dataset.state, "scaffold");
assert.equal(windPanel.attributes["aria-busy"], "false");
assert.match(textOf(windPanel), /Scaffold/);
assert.match(textOf(windPanel), /Wind feed is not connected/);
assert.match(compassOf(windPanel).innerHTML, /Unset/);
assert.equal(/compass-needle/.test(compassOf(windPanel).innerHTML), false);
assert.equal(findAll(windPanel, (node) => node.tagName === "A").length, 0);

const loading = loadingWeather(SUMMER_NOON, "Europe/Brussels");
const loadingWind = createElement("section");
const loadingForecast = createElement("section");
renderWind(loadingWind, loading.wind);
renderForecast(loadingForecast, loading.forecast);
assert.match(textOf(loadingWind), /Reading the Open-Meteo wind observation for EBBR/);
assert.match(textOf(loadingForecast), /Reading the 3-day Open-Meteo forecast for EBBR/);
assert.equal(loadingWind.attributes["aria-busy"], "true");
assert.equal(loadingForecast.attributes["aria-busy"], "true");
assert.equal(loadingWind.dataset.state, "loading");
assert.match(compassOf(loadingWind).innerHTML, /Unset/);

const errorWind = createElement("section");
const errorForecast = createElement("section");
renderWind(errorWind, blocked.wind);
renderForecast(errorForecast, blocked.forecast);
const errorText = `${textOf(errorWind)} ${textOf(errorForecast)}`;
assert.match(errorText, /Unavailable/);
assert.match(errorText, /live network is not allowed/);
assert.match(errorText, /The map is unaffected/);
assert.match(errorText, /Tue 16 Jun/);
assert.match(errorText, /Wed 17 Jun/);
assert.match(errorText, /Thu 18 Jun/);
assert.match(compassOf(errorWind).innerHTML, /Unset/);
assert.equal(/rotate\(/.test(compassOf(errorWind).innerHTML), false);
assert.equal(findAll(errorWind, (node) => node.className === "pill pill-warn").length, 1);
assert.equal(findAll(errorForecast, (node) => node.className === "pill pill-warn").length, 1);

renderWind(windPanel, sample.wind);
const readyWindText = textOf(windPanel);
assert.match(readyWindText, /Rwy 25/);
assert.match(readyWindText, /272° W/);
assert.match(readyWindText, /10 kt/);
assert.match(readyWindText, /16 kt/);
assert.match(readyWindText, /Overcast/);
assert.match(readyWindText, /17:45:00/);
assert.match(readyWindText, /From/);
assert.match(readyWindText, /Brussels/);
assert.match(readyWindText, /wind-only hint/);
assert.equal(/Wind feed is not connected/.test(readyWindText), false);
assert.equal(/Unset/.test(compassOf(windPanel).innerHTML), false);
assert.match(compassOf(windPanel).innerHTML, /rotate\(272 80 80\)/);
assert.equal(compassOf(windPanel).dataset.direction, "272");
assert.match(compassOf(windPanel).attributes["aria-label"], /Wind from 272° W, 10 knots/);
assert.equal(windPanel.dataset.state, "ready");
const windLink = findAll(windPanel, (node) => node.tagName === "A")[0];
assert.equal(windLink.href, "https://open-meteo.com/");
assert.equal(windLink.rel, "noreferrer");
assert.equal(windLink.target, "_blank");
assert.equal(findAll(windPanel, (node) => node.tagName === "H2").length, 1);

const forecastPanel = createElement("section");
renderForecast(forecastPanel, createForecastPlaceholder(SUMMER_NOON, "Europe/Brussels"));
assert.match(textOf(forecastPanel), /Scaffold/);
assert.match(textOf(forecastPanel), /No weather provider is connected/);
assert.match(textOf(forecastPanel), /Tue 16 Jun/);

renderForecast(forecastPanel, sample.forecast);
const forecastText = textOf(forecastPanel);
assert.match(forecastText, /3-day/);
assert.match(forecastText, /Mon 14 Dec/);
assert.match(forecastText, /SW 12 kt · gust 21 kt · drizzle · 0\.6 mm/);
assert.match(forecastText, /SSW 12 kt · gust 26 kt · overcast/);
assert.match(forecastText, /not the airport's choice/);
assert.equal(/No weather provider/.test(forecastText), false);
const tags = findAll(forecastPanel, (node) => node.className === "runway-tag");
assert.deepEqual(tags.map((tag) => tag.textContent), ["Rwy 25", "Rwy 25", "Rwy 19"]);
assert.match(tags[0].attributes["aria-label"], /Brussels/);
assert.match(tags[2].attributes["aria-label"], /south/i);
const forecastLink = findAll(forecastPanel, (node) => node.tagName === "A")[0];
assert.equal(forecastLink.href, "https://open-meteo.com/");
assert.equal(findAll(forecastPanel, (node) => node.className === "forecast-value").length, 3);
assert.equal(findAll(forecastPanel, (node) => node.tagName === "H2").length, 1);

assert.doesNotThrow(() => {
  renderWind(createElement("section"), null);
  renderWind(createElement("section"), undefined);
  renderWind(createElement("section"), { status: "ready" });
  renderForecast(createElement("section"), null);
  renderForecast(createElement("section"), { status: "ready", entries: null });
  renderForecast(createElement("section"), { status: "ready", days: 3, entries: [null, "bad", { label: "Mon" }] });
});

const sparse = createElement("section");
renderForecast(sparse, { status: "ready", days: 3, entries: [null, { label: "Mon" }] });
assert.match(textOf(sparse), /Mon/);
assert.match(textOf(sparse), /—/);
assert.equal(findAll(sparse, (node) => node.tagName === "LI").length, 1);

console.log("Weather checks passed.");

function brusselsSample() {
  return {
    utc_offset_seconds: 3600,
    timezone: "Europe/Brussels",
    current_units: {
      wind_speed_10m: "kn",
      wind_gusts_10m: "kn",
    },
    current: {
      time: "2026-12-13T17:45",
      interval: 900,
      weather_code: 3,
      wind_speed_10m: 9.5,
      wind_direction_10m: 272,
      wind_gusts_10m: 16.1,
    },
    daily_units: {
      wind_speed_10m_max: "kn",
      wind_gusts_10m_max: "kn",
      precipitation_sum: "mm",
    },
    daily: {
      time: ["2026-12-13", "2026-12-14", "2026-12-15", "2026-12-16"],
      weather_code: [61, 51, 3, 3],
      wind_speed_10m_max: [15.4, 12.1, 11.7, 11.9],
      wind_direction_10m_dominant: [253, 233, 219, 202],
      wind_gusts_10m_max: [25.7, 21.2, 20.6, 25.9],
      precipitation_sum: [3.1, 0.6, 0, 0],
    },
  };
}

function jsonResponse(body, { ok = true, status = 200 } = {}) {
  return {
    ok,
    status,
    json: async () => body,
  };
}

function installDocument() {
  globalThis.document = {
    createElement,
    createTextNode(text) {
      return { nodeType: 3, textContent: String(text), children: [] };
    },
  };
}

function createElement(tag) {
  return {
    tagName: String(tag).toUpperCase(),
    className: "",
    id: "",
    textContent: "",
    innerHTML: "",
    hidden: false,
    children: [],
    attributes: {},
    dataset: {},
    style: {},
    setAttribute(name, value) {
      this.attributes[name] = String(value);
    },
    getAttribute(name) {
      return this.attributes[name];
    },
    removeAttribute(name) {
      delete this.attributes[name];
    },
    append(...nodes) {
      this.children.push(...nodes);
    },
    replaceChildren(...nodes) {
      this.children = nodes.flat();
    },
    addEventListener() {},
  };
}

function textOf(node) {
  if (node == null || typeof node !== "object") return "";
  const childText = (node.children || []).map(textOf).join("");
  return `${node.textContent || ""}${childText}`;
}

function findAll(node, predicate, found = []) {
  if (node && typeof node === "object" && predicate(node)) found.push(node);
  for (const child of node?.children || []) findAll(child, predicate, found);
  return found;
}

function compassOf(panel) {
  return findAll(panel, (node) => node.className === "compass")[0];
}
