import { formatAltitude, formatClock, formatDecibels, formatSpeed } from "./format.js";
import { noiseBand } from "./noise.js";

export function renderFeedStatus(element, { state, result, count, polling, forcedSample, message, timeZone }) {
  element.replaceChildren();
  element.dataset.state = state;
  element.dataset.tone = "neutral";

  if (state === "loading") {
    element.textContent = polling ? "Refreshing OpenSky…" : "Contacting OpenSky…";
    return;
  }

  if (state === "error") {
    element.dataset.tone = "warn";
    element.textContent = message || "The feed failed.";
    return;
  }

  const countLabel = `${count} aircraft`;
  const clock = formatClock(result.fetchedAt, timeZone);
  if (result.source === "opensky") {
    element.dataset.tone = "ok";
    const live = polling ? " · polling" : "";
    element.textContent = `OpenSky · ${countLabel} · ${clock}${live}`;
    return;
  }

  element.dataset.tone = "warn";

  if (forcedSample) {
    element.textContent = `Sample tracks · ${countLabel} · forced with ?sample=1`;
    return;
  }

  element.textContent = `OpenSky unavailable (${result.reason}). Showing sample tracks · ${countLabel}.`;
}

export function renderAircraftList(listElement, emptyElement, rows) {
  listElement.replaceChildren();
  emptyElement.hidden = rows.length > 0;
  if (rows.length === 0) {
    emptyElement.textContent = "No positioned aircraft in the study window.";
    return;
  }

  rows.forEach((row) => {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "aircraft-button";
    button.dataset.icao24 = row.aircraft.icao24;

    const callsign = document.createElement("span");
    callsign.className = "callsign";
    callsign.textContent = row.aircraft.callsign;

    const level = document.createElement("span");
    level.className = "db";
    level.dataset.band = noiseBand(row.noise.referenceDbA);
    level.textContent = formatDecibels(row.noise.referenceDbA);

    const meta = document.createElement("span");
    meta.className = "meta";
    const typeLabel = row.noise.type?.typeCode || row.noise.category?.label || "Unknown";
    meta.textContent = `${typeLabel} · ${formatAltitude(row.aircraft.baroAltitudeM, row.aircraft.onGround)} · ${formatSpeed(row.aircraft.velocityMs)}`;

    button.append(callsign, level, meta);
    item.append(button);
    listElement.append(item);
  });
}

export function markSelectedAircraft(listElement, icao24) {
  listElement.querySelectorAll("[data-icao24]").forEach((button) => {
    if (button.dataset.icao24 === icao24) {
      button.setAttribute("aria-current", "true");
    } else {
      button.removeAttribute("aria-current");
    }
  });
}

export function renderLegend(element, table, rows) {
  element.replaceChildren();
  const heatTitle = document.createElement("p");
  heatTitle.className = "legend-title";
  heatTitle.textContent = "Noise field";
  const scale = document.createElement("div");
  scale.className = "heat-scale";
  scale.setAttribute("role", "img");
  scale.setAttribute("aria-label", "Noise intensity from pale amber to dark red");
  const heatNote = document.createElement("p");
  heatNote.className = "legend-note";
  heatNote.textContent = "Dark red is higher intensity. Pale amber is the outer fade.";

  const title = document.createElement("p");
  title.className = "legend-title";
  title.textContent = "Aircraft";

  const list = document.createElement("ul");
  list.className = "legend-list";
  const seen = new Map();
  rows.forEach((row) => {
    const category = row.noise.category;
    if (!category || seen.has(category.id)) return;
    seen.set(category.id, category);
  });
  const categories = [...seen.values()].sort((left, right) => (left.referenceDbA ?? 999) - (right.referenceDbA ?? 999));
  if (categories.length === 0) {
    const empty = document.createElement("li");
    empty.textContent = "Aircraft colours appear with traffic.";
    list.append(empty);
  }
  categories.forEach((category) => {
    const item = document.createElement("li");
    const swatch = document.createElement("span");
    swatch.className = "swatch";
    swatch.style.background = category.mapColor;
    const label = document.createElement("span");
    label.textContent = category.label;
    item.append(swatch, label);
    list.append(item);
  });

  const zones = document.createElement("ul");
  zones.className = "legend-list zones";
  zones.append(zoneItem("Brussels reference edge", "brussels"), zoneItem("Flemish reference edge", "flanders"));

  const note = document.createElement("p");
  note.className = "legend-note";
  note.textContent = `Colours follow aircraft class. List figures are placeholder ${table.meta.unit}, not measured noise.`;

  element.append(heatTitle, scale, heatNote, title, list, zones, note);
}

export function renderWind(element, model) {
  element.replaceChildren();
  element.append(cardHead("Wind", "Scaffold", "wind-heading"));

  const compass = document.createElement("div");
  compass.className = "compass";
  compass.setAttribute("role", "img");
  compass.setAttribute("aria-label", "Compass with no wind observation");
  compass.innerHTML = compassMarkup();

  const facts = document.createElement("dl");
  facts.className = "facts";
  facts.append(
    fact("Direction", dash(model.directionDeg, "°")),
    fact("Speed", dash(model.speedKt, " kt")),
    fact("Gust", dash(model.gustKt, " kt")),
    fact("Observed", model.observedAt ? model.observedAt : "—"),
  );

  const note = document.createElement("p");
  note.className = "scaffold-note";
  note.textContent = "Wind feed is not connected. The next step is an EBBR observation, without inventing a direction here.";

  element.append(compass, facts, note);
}

export function renderForecast(element, model) {
  element.replaceChildren();
  element.append(cardHead("Forecast", "Scaffold", "forecast-heading"));

  const list = document.createElement("ol");
  list.className = "forecast";
  model.entries.forEach((entry) => {
    const item = document.createElement("li");
    const label = document.createElement("span");
    label.className = "forecast-day";
    label.textContent = entry.label;
    const value = document.createElement("span");
    value.className = "forecast-value";
    value.textContent = entry.summary ?? "—";
    item.append(label, value);
    list.append(item);
  });

  const note = document.createElement("p");
  note.className = "scaffold-note";
  note.textContent = `${model.days}-day forecast scaffold. No weather provider is connected, so these days stay empty.`;
  element.append(list, note);
}

export function renderHeatmap(element, model, onToggle) {
  element.replaceChildren();
  element.append(cardHead("Noise heatmap", "Field", "heatmap-heading", "live"));

  const copy = document.createElement("p");
  copy.className = "scaffold-note";
  copy.textContent =
    "Each aircraft, and a short stretch of its track, adds a Gaussian kernel. Lower and louder aircraft weigh more, so the field is darkest near the airport and fades outward. The Brussels and Flemish lines are faint reference edges, not the noise.";

  const button = document.createElement("button");
  button.type = "button";
  button.className = "ghost-button";
  button.setAttribute("aria-pressed", model.enabled ? "true" : "false");
  button.textContent = model.enabled ? "Hide noise field" : "Show noise field";
  button.addEventListener("click", () => onToggle(!model.enabled));

  element.append(copy, button);
}

function cardHead(title, pill, headingId, tone) {
  const head = document.createElement("div");
  head.className = "card-head";
  const heading = document.createElement("h2");
  heading.id = headingId;
  heading.textContent = title;
  const badge = document.createElement("span");
  badge.className = tone === "live" ? "pill pill-live" : "pill";
  badge.textContent = pill;
  head.append(heading, badge);
  return head;
}

function fact(label, value) {
  const wrap = document.createElement("div");
  const dt = document.createElement("dt");
  dt.textContent = label;
  const dd = document.createElement("dd");
  dd.textContent = value;
  wrap.append(dt, dd);
  return wrap;
}

function dash(value, suffix) {
  return Number.isFinite(value) ? `${value}${suffix}` : "—";
}

function zoneItem(label, zone) {
  const item = document.createElement("li");
  const swatch = document.createElement("span");
  swatch.className = `swatch zone-${zone}`;
  const text = document.createElement("span");
  text.textContent = label;
  item.append(swatch, text);
  return item;
}

function compassMarkup() {
  return `
    <svg viewBox="0 0 160 160" aria-hidden="true">
      <circle cx="80" cy="80" r="62" class="compass-ring"></circle>
      <circle cx="80" cy="80" r="4" class="compass-hub"></circle>
      <path d="M80 22 L80 34 M80 126 L80 138 M22 80 L34 80 M126 80 L138 80" class="compass-ticks"></path>
      <text x="80" y="18" text-anchor="middle">N</text>
      <text x="80" y="152" text-anchor="middle">S</text>
      <text x="14" y="84" text-anchor="middle">W</text>
      <text x="146" y="84" text-anchor="middle">E</text>
      <text x="80" y="104" text-anchor="middle" class="compass-unset">Unset</text>
    </svg>
  `;
}
