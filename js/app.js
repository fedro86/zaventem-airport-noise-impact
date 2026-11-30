import { CONFIG } from "./config.js";
import { fetchTraffic, enrichAircraftType } from "./adsb.js";
import { loadNoiseTable, resolveNoise } from "./noise.js";
import { createWindPlaceholder, createForecastPlaceholder, createHeatmapPlaceholder } from "./placeholders.js";
import { createDashboardMap } from "./map.js";
import {
  renderFeedStatus,
  renderAircraftList,
  markSelectedAircraft,
  renderLegend,
  renderWind,
  renderForecast,
  renderHeatmap,
} from "./panels.js";

const statusEl = document.querySelector("#feed-status");
const listEl = document.querySelector("#aircraft-list");
const emptyEl = document.querySelector("#aircraft-empty");
const refreshButton = document.querySelector("#refresh-button");
const liveToggle = document.querySelector("#live-toggle");
const windEl = document.querySelector("#wind-panel");
const forecastEl = document.querySelector("#forecast-panel");
const heatmapEl = document.querySelector("#heatmap-panel");
const legendEl = document.querySelector("#legend");

const forceSample = new URLSearchParams(window.location.search).get("sample") === "1";
const wind = createWindPlaceholder();
const forecast = createForecastPlaceholder(new Date(), CONFIG.timeZone);
const heatmap = createHeatmapPlaceholder();

let polling = false;
let timer = 0;
let inFlight = false;
let rows = [];
let lastStatus = null;

const mapApi = createDashboardMap(document.querySelector("#map"), {
  config: CONFIG,
  onSelect: selectAircraft,
});

renderWind(windEl, wind);
renderForecast(forecastEl, forecast);
renderHeatmap(heatmapEl, heatmap, toggleHeatmap);
if (forceSample) {
  liveToggle.disabled = true;
  liveToggle.parentElement.title = "Sample mode does not poll OpenSky. Remove ?sample=1 to use the live feed.";
}

refreshButton.addEventListener("click", () => {
  refresh();
});

document.querySelector("#live-label-text").textContent =
  `Poll OpenSky every ${CONFIG.opensky.pollIntervalMs / 1000}s`;

liveToggle.addEventListener("change", () => {
  window.clearInterval(timer);
  polling = liveToggle.checked;
  timer = polling ? window.setInterval(refresh, CONFIG.opensky.pollIntervalMs) : 0;
  if (polling) {
    refresh();
    return;
  }
  if (lastStatus) renderFeedStatus(statusEl, { ...lastStatus, polling: false });
});

listEl.addEventListener("click", (event) => {
  const button = event.target.closest("[data-icao24]");
  if (!button) return;
  selectAircraft(button.dataset.icao24);
});

const noiseTable = await loadNoiseTable(CONFIG.paths.noiseTable);
const regions = await fetchJson(CONFIG.paths.regions);
renderLegend(legendEl, noiseTable, []);
mapApi.showStudyAreas(regions);
await refresh();

function toggleHeatmap(enabled) {
  heatmap.enabled = enabled;
  mapApi.setHeatmapReserved(enabled);
  renderHeatmap(heatmapEl, heatmap, toggleHeatmap);
}

function selectAircraft(icao24) {
  markSelectedAircraft(listEl, icao24);
  mapApi.focus(icao24);
  const button = listEl.querySelector(`[data-icao24="${cssEscape(icao24)}"]`);
  button?.scrollIntoView({ block: "nearest" });
}

async function refresh() {
  if (inFlight) return;
  inFlight = true;
  refreshButton.setAttribute("aria-busy", "true");
  renderFeedStatus(statusEl, { state: "loading", polling, timeZone: CONFIG.timeZone });
  try {
    const result = await fetchTraffic({
      baseUrl: CONFIG.opensky.baseUrl,
      bbox: CONFIG.opensky.bbox,
      timeoutMs: CONFIG.opensky.timeoutMs,
      forceSample,
      sampleUrl: CONFIG.paths.sampleAircraft,
    });
    const enriched = [];
    for (const aircraft of result.aircraft) {
      enriched.push(await enrichAircraftType(aircraft));
    }
    rows = enriched
      .map((aircraft) => ({ aircraft, noise: resolveNoise(noiseTable, aircraft) }))
      .sort(compareNoise);
    mapApi.setAircraft(rows);
    renderAircraftList(listEl, emptyEl, rows);
    renderLegend(legendEl, noiseTable, rows);
    lastStatus = {
      state: "ready",
      result,
      count: rows.length,
      polling,
      forcedSample: forceSample,
      timeZone: CONFIG.timeZone,
    };
    renderFeedStatus(statusEl, lastStatus);
  } catch (error) {
    lastStatus = {
      state: "error",
      message: error.message || "The feed failed.",
      polling,
      timeZone: CONFIG.timeZone,
    };
    renderFeedStatus(statusEl, lastStatus);
  } finally {
    inFlight = false;
    refreshButton.removeAttribute("aria-busy");
  }
}

function compareNoise(left, right) {
  const leftLevel = left.noise.referenceDbA ?? -1;
  const rightLevel = right.noise.referenceDbA ?? -1;
  if (leftLevel !== rightLevel) return rightLevel - leftLevel;
  return left.aircraft.callsign.localeCompare(right.aircraft.callsign);
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Request failed for ${url} (${response.status})`);
  return response.json();
}

function cssEscape(value) {
  if (window.CSS && typeof window.CSS.escape === "function") return window.CSS.escape(value);
  return value.replace(/"/g, "");
}
