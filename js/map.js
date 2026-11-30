import { formatAltitude, formatSpeed } from "./format.js";

const SAFE_COLOR = /^#[0-9a-fA-F]{6}$/;

const ZONE_STYLE = {
  brussels: {
    color: "#8eb6ff",
    weight: 2,
    fillColor: "#8eb6ff",
    fillOpacity: 0.08,
  },
  flanders: {
    color: "#7dcea0",
    weight: 2,
    dashArray: "6 6",
    fillColor: "#7dcea0",
    fillOpacity: 0.07,
  },
};

export function createDashboardMap(container, { config, onSelect }) {
  const L = leaflet();
  const map = L.map(container, {
    zoomControl: false,
    attributionControl: true,
    minZoom: 9,
    maxZoom: 16,
  }).setView([config.map.lat, config.map.lng], config.map.zoom);
  L.control.zoom({ position: "topright" }).addTo(map);

  const tiles = L.tileLayer(config.tiles.url, {
    attribution: config.tiles.attribution,
    maxZoom: config.tiles.maxZoom,
  }).addTo(map);

  if (config.tiles.labelsUrl) {
    map.createPane("labels");
    const labelsPane = map.getPane("labels");
    labelsPane.style.zIndex = "350";
    labelsPane.style.pointerEvents = "none";
    L.tileLayer(config.tiles.labelsUrl, {
      pane: "labels",
      maxZoom: config.tiles.maxZoom,
    }).addTo(map);
  }

  const studyLayer = L.layerGroup().addTo(map);
  const aircraftLayer = L.layerGroup().addTo(map);
  const markers = new Map();
  let tileWarningShown = false;

  tiles.on("tileerror", () => {
    if (tileWarningShown) return;
    tileWarningShown = true;
    const note = document.getElementById("tile-status");
    if (note) note.hidden = false;
  });

  const airport = L.circleMarker([config.airport.lat, config.airport.lng], {
    radius: 6,
    color: "#ff8a3d",
    weight: 2,
    fillColor: "#141922",
    fillOpacity: 1,
  }).addTo(map);
  airport.bindTooltip("EBBR · Brussels Airport", {
    permanent: true,
    direction: "auto",
    className: "airport-label",
  });

  function showStudyAreas(geojson) {
    studyLayer.clearLayers();
    L.geoJSON(geojson, {
      style(feature) {
        return ZONE_STYLE[feature.properties.zone] ?? ZONE_STYLE.brussels;
      },
      onEachFeature(feature, layer) {
        const tip = document.createElement("span");
        tip.textContent = feature.properties.name;
        layer.bindTooltip(tip, { sticky: true, className: "zone-tip" });
      },
    }).addTo(studyLayer);
  }

  function setAircraft(rows) {
    aircraftLayer.clearLayers();
    markers.clear();
    rows.forEach((row) => {
      const { aircraft, noise } = row;
      const color = safeColor(noise.category?.mapColor);
      const marker = L.marker([aircraft.latitude, aircraft.longitude], {
        icon: aircraftIcon(L, aircraft, color),
        zIndexOffset: Math.round(noise.referenceDbA ?? 0),
        title: aircraft.callsign,
      });
      marker.bindPopup(popupNode(row));
      marker.on("click", () => onSelect(aircraft.icao24));
      marker.addTo(aircraftLayer);
      markers.set(aircraft.icao24, marker);

      if (!aircraft.onGround && Number.isFinite(aircraft.trueTrack)) {
        const tip = destination(aircraft.latitude, aircraft.longitude, aircraft.trueTrack, 4000);
        L.polyline([[aircraft.latitude, aircraft.longitude], tip], {
          color,
          weight: 2,
          opacity: 0.8,
        }).addTo(aircraftLayer);
      }
    });
  }

  function focus(icao24) {
    const marker = markers.get(icao24);
    if (!marker) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    map.flyTo(marker.getLatLng(), Math.max(map.getZoom(), 12), { duration: reduceMotion ? 0 : 0.6 });
    marker.openPopup();
  }

  function setHeatmapReserved(enabled) {
    const banner = document.getElementById("heatmap-banner");
    if (banner) banner.hidden = !enabled;
  }

  window.addEventListener("resize", () => {
    map.invalidateSize();
  });

  return { showStudyAreas, setAircraft, focus, setHeatmapReserved };
}

function aircraftIcon(L, aircraft, color) {
  const heading = Number.isFinite(aircraft.trueTrack) ? aircraft.trueTrack : 0;
  const groundClass = aircraft.onGround || !Number.isFinite(aircraft.trueTrack) ? " is-ground" : "";
  const icon = document.createElement("span");
  icon.className = `plane${groundClass}`;
  icon.style.setProperty("--heading", `${heading}deg`);
  icon.style.setProperty("--color", color);
  return L.divIcon({
    className: "plane-icon",
    html: icon,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    popupAnchor: [0, -12],
  });
}

function popupNode(row) {
  const { aircraft, noise } = row;
  const root = document.createElement("div");
  root.className = "popup";

  const title = document.createElement("p");
  title.className = "popup-title";
  title.textContent = aircraft.callsign;

  const typeLine = document.createElement("p");
  typeLine.textContent = noise.type
    ? `${noise.type.typeCode} · ${noise.type.name}`
    : `${noise.category?.label ?? "Unknown"} emitter class`;

  const flightLine = document.createElement("p");
  flightLine.textContent = `${formatAltitude(aircraft.baroAltitudeM, aircraft.onGround)} · ${formatSpeed(aircraft.velocityMs)}`;

  const noiseLine = document.createElement("p");
  noiseLine.textContent = Number.isFinite(noise.referenceDbA)
    ? `${noise.referenceDbA} dB placeholder from the ${noise.matchedBy === "type" ? "type table" : "emitter class"}`
    : "No placeholder level for this category";

  const origin = document.createElement("p");
  origin.className = "popup-muted";
  origin.textContent = aircraft.originCountry;

  root.append(title, typeLine, flightLine, noiseLine, origin);
  return root;
}

function destination(latitude, longitude, trackDegrees, meters) {
  const earthRadius = 6378137;
  const angular = meters / earthRadius;
  const bearing = (trackDegrees * Math.PI) / 180;
  const lat1 = (latitude * Math.PI) / 180;
  const lon1 = (longitude * Math.PI) / 180;
  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(angular) + Math.cos(lat1) * Math.sin(angular) * Math.cos(bearing),
  );
  const lon2 =
    lon1 +
    Math.atan2(
      Math.sin(bearing) * Math.sin(angular) * Math.cos(lat1),
      Math.cos(angular) - Math.sin(lat1) * Math.sin(lat2),
    );
  return [(lat2 * 180) / Math.PI, (lon2 * 180) / Math.PI];
}

function safeColor(color) {
  return SAFE_COLOR.test(color ?? "") ? color : "#8b95a7";
}

function leaflet() {
  const L = globalThis.L;
  if (!L) throw new Error("Leaflet failed to load");
  return L;
}
