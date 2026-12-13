export const CONFIG = {
  airport: {
    icao: "EBBR",
    iata: "BRU",
    name: "Brussels Airport",
    municipality: "Zaventem",
    lat: 50.901389,
    lng: 4.484444,
  },
  map: {
    lat: 50.87,
    lng: 4.46,
    zoom: 11,
  },
  tiles: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    labelsUrl: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ",
    maxZoom: 16,
  },
  opensky: {
    baseUrl: "https://opensky-network.org/api/states/all",
    bbox: {
      lamin: 50.7,
      lomin: 4.15,
      lamax: 51.05,
      lomax: 4.75,
    },
    pollIntervalMs: 30000,
    timeoutMs: 8000,
  },
  openMeteo: {
    baseUrl: "https://api.open-meteo.com/v1/forecast",
    timeoutMs: 8000,
    windSpeedUnit: "kn",
  },
  paths: {
    noiseTable: "./data/aircraft-noise.json",
    regions: "./data/regions.geojson",
    sampleAircraft: "./data/sample-aircraft.json",
  },
  timeZone: "Europe/Brussels",
};
