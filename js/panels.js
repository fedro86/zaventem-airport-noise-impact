import {
  formatAltitude,
  formatClock,
  formatDecibels,
  formatKnots,
  formatSpeed,
  formatWindDirection,
} from "./format.js";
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
  const wind = model && typeof model === "object" ? model : {};
  const status = typeof wind.status === "string" ? wind.status : "scaffold";
  const badge = conditionBadge(status, wind.runway?.id ? `Rwy ${wind.runway.id}` : "Live");
  const rotation = compassRotation(wind.directionDeg);

  element.replaceChildren();
  element.dataset.state = status;
  element.setAttribute("aria-busy", status === "loading" ? "true" : "false");
  element.append(cardHead("Wind", badge.label, "wind-heading", badge.tone));

  const compass = document.createElement("div");
  compass.className = "compass";
  compass.setAttribute("role", "img");
  compass.setAttribute("aria-label", compassLabel(wind));
  if (rotation != null) compass.dataset.direction = String(rotation);
  compass.innerHTML = compassMarkup(rotation);
  element.append(compass);

  if (rotation != null) {
    const from = document.createElement("p");
    from.className = "compass-from";
    from.textContent = "From";
    element.append(from);
  }

  const facts = document.createElement("dl");
  facts.className = "facts";
  const items = [
    fact("Direction", formatWindDirection(wind.directionDeg)),
    fact("Speed", formatKnots(wind.speedKt)),
    fact("Gust", formatKnots(wind.gustKt)),
  ];
  if (typeof wind.sky === "string" && wind.sky) items.push(fact("Sky", wind.sky));
  items.push(fact("Observed", observedLabel(wind)));
  facts.append(...items);
  element.append(facts);

  if (status === "ready" && wind.runway && typeof wind.runway.summary === "string") {
    const hint = document.createElement("p");
    hint.className = "runway-hint";
    hint.textContent = wind.runway.summary;
    element.append(hint);
  }

  element.append(windNote(status, wind));
}

export function renderForecast(element, model) {
  const forecast = model && typeof model === "object" ? model : {};
  const status = typeof forecast.status === "string" ? forecast.status : "scaffold";
  const days = Number.isInteger(forecast.days) ? forecast.days : 3;
  const badge = conditionBadge(status, `${days}-day`);
  const entries = Array.isArray(forecast.entries) ? forecast.entries : [];

  element.replaceChildren();
  element.dataset.state = status;
  element.setAttribute("aria-busy", status === "loading" ? "true" : "false");
  element.append(cardHead("Forecast", badge.label, "forecast-heading", badge.tone));

  const list = document.createElement("ol");
  list.className = "forecast";
  entries.forEach((entry) => {
    if (!entry || typeof entry !== "object") return;
    const item = document.createElement("li");
    const label = document.createElement("span");
    label.className = "forecast-day";
    label.textContent = typeof entry.label === "string" && entry.label ? entry.label : "—";

    const summary = typeof entry.summary === "string" && entry.summary ? entry.summary : null;
    const value = document.createElement("span");
    value.className = summary ? "forecast-value" : "forecast-value is-empty";
    value.textContent = summary ?? "—";

    item.append(label);
    if (typeof entry.runwayId === "string" && entry.runwayId) {
      const tag = document.createElement("span");
      tag.className = "runway-tag";
      tag.textContent = `Rwy ${entry.runwayId}`;
      const hint = typeof entry.runwayHint === "string" ? entry.runwayHint : "";
      tag.setAttribute("aria-label", hint ? `Runway ${entry.runwayId}. ${hint}` : `Runway ${entry.runwayId}`);
      item.append(tag);
    }
    item.append(value);
    list.append(item);
  });

  element.append(list, forecastNote(status, forecast, days));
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
  badge.className = tone === "live" ? "pill pill-live" : tone === "warn" ? "pill pill-warn" : "pill";
  badge.textContent = pill;
  head.append(heading, badge);
  return head;
}

function conditionBadge(status, readyLabel) {
  if (status === "loading") return { label: "Loading", tone: null };
  if (status === "error") return { label: "Unavailable", tone: "warn" };
  if (status === "empty") return { label: "No data", tone: "warn" };
  if (status === "ready") return { label: readyLabel, tone: "live" };
  return { label: "Scaffold", tone: null };
}

function windNote(status, model) {
  const note = document.createElement("p");
  note.className = "scaffold-note";
  if (status === "ready") {
    note.append(
      document.createTextNode("Speeds are knots from "),
      openMeteoLink(),
      document.createTextNode(". Direction is where the wind is coming from. The runway line is a wind-only hint, not the airport's choice."),
    );
    return note;
  }
  if (status === "loading") note.textContent = "Reading the Open-Meteo wind observation for EBBR…";
  else if (status === "error") note.textContent = `${noteMessage(model, "Wind observation is unavailable.")} The map is unaffected.`;
  else if (status === "empty") note.textContent = noteMessage(model, "Open-Meteo returned no usable wind for EBBR.");
  else note.textContent = "Wind feed is not connected. The next step is an EBBR observation, without inventing a direction here.";
  return note;
}

function forecastNote(status, model, days) {
  const note = document.createElement("p");
  note.className = "scaffold-note";
  if (status === "ready") {
    note.append(
      document.createTextNode(`The next ${days} days at EBBR from `),
      openMeteoLink(),
      document.createTextNode(". Speeds are knots. A runway tag is a wind-only hint for where departure noise is more likely, not the airport's choice."),
    );
    return note;
  }
  if (status === "loading") note.textContent = `Reading the ${days}-day Open-Meteo forecast for EBBR…`;
  else if (status === "error") note.textContent = `${noteMessage(model, "Forecast is unavailable.")} The map is unaffected.`;
  else if (status === "empty") note.textContent = noteMessage(model, "Open-Meteo returned no usable forecast for EBBR.");
  else note.textContent = `${days}-day forecast scaffold. No weather provider is connected, so these days stay empty.`;
  return note;
}

function noteMessage(model, fallback) {
  return typeof model.message === "string" && model.message.trim() ? model.message.trim() : fallback;
}

function openMeteoLink() {
  const link = document.createElement("a");
  link.href = "https://open-meteo.com/";
  link.textContent = "Open-Meteo";
  link.rel = "noreferrer";
  link.target = "_blank";
  return link;
}

function observedLabel(model) {
  if (typeof model.observedAt !== "string" || !model.observedAt) return "—";
  try {
    return formatClock(model.observedAt, model.timeZone || "Europe/Brussels");
  } catch {
    return "—";
  }
}

function compassLabel(model) {
  if (!Number.isFinite(model.directionDeg)) return "Compass with no wind observation";
  const direction = formatWindDirection(model.directionDeg);
  const speed = Number.isFinite(model.speedKt) ? `, ${Math.round(model.speedKt)} knots` : "";
  return `Wind from ${direction}${speed}`;
}

function compassRotation(directionDeg) {
  if (!Number.isFinite(directionDeg)) return null;
  return ((Math.round(directionDeg) % 360) + 360) % 360;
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

function zoneItem(label, zone) {
  const item = document.createElement("li");
  const swatch = document.createElement("span");
  swatch.className = `swatch zone-${zone}`;
  const text = document.createElement("span");
  text.textContent = label;
  item.append(swatch, text);
  return item;
}

function compassMarkup(rotation) {
  const needle = rotation == null
    ? ""
    : `<g class="compass-needle" transform="rotate(${rotation} 80 80)">
         <path d="M80 72 L80 112" class="compass-needle-tail"></path>
         <path d="M80 28 L87 78 L80 68 L73 78 Z" class="compass-needle-head"></path>
       </g>`;
  const caption = rotation == null
    ? `<text x="80" y="104" text-anchor="middle" class="compass-unset">Unset</text>`
    : "";
  return `
    <svg viewBox="0 0 160 160" aria-hidden="true">
      <circle cx="80" cy="80" r="62" class="compass-ring"></circle>
      <path d="M80 22 L80 34 M80 126 L80 138 M22 80 L34 80 M126 80 L138 80" class="compass-ticks"></path>
      ${needle}
      <circle cx="80" cy="80" r="4" class="compass-hub"></circle>
      <text x="80" y="18" text-anchor="middle">N</text>
      <text x="80" y="152" text-anchor="middle">S</text>
      <text x="14" y="84" text-anchor="middle">W</text>
      <text x="146" y="84" text-anchor="middle">E</text>
      ${caption}
    </svg>
  `;
}
