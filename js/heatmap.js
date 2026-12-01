/** Gaussian kernel field for the noise layer. Weights follow placeholder dB and altitude. */

export const KERNEL_RADIUS_M = 8000;

const TRACK_STEPS = [
  { meters: 0, share: 1 },
  { meters: 2800, share: 0.5 },
  { meters: 5600, share: 0.22 },
];

const COLOR_STOPS = [
  { t: 0, rgba: [0, 0, 0, 0] },
  { t: 0.05, rgba: [255, 214, 150, 0] },
  { t: 0.12, rgba: [255, 198, 96, 80] },
  { t: 0.26, rgba: [255, 140, 46, 145] },
  { t: 0.46, rgba: [230, 68, 34, 190] },
  { t: 0.68, rgba: [164, 24, 14, 215] },
  { t: 1, rgba: [86, 8, 6, 230] },
];

export function kernelWeight(aircraft, referenceDbA) {
  if (!Number.isFinite(referenceDbA)) return 0;
  const loudness = clamp((referenceDbA - 60) / 40, 0, 1);
  const altitudeM = aircraft.onGround
    ? 0
    : Math.max(0, Number.isFinite(aircraft.baroAltitudeM) ? aircraft.baroAltitudeM : 4000);
  const heightFade = 1 / (1 + (altitudeM / 900) ** 2);
  return loudness * heightFade;
}

export function heatSamples(rows) {
  const samples = [];
  for (const row of rows) {
    const weight = kernelWeight(row.aircraft, row.noise?.referenceDbA);
    if (weight < 0.02) continue;
    const { latitude, longitude, trueTrack, onGround } = row.aircraft;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) continue;
    for (const step of TRACK_STEPS) {
      if (step.meters > 0 && (onGround || !Number.isFinite(trueTrack))) continue;
      const point =
        step.meters === 0 ? [latitude, longitude] : offsetMeters(latitude, longitude, trueTrack, step.meters);
      samples.push({
        latitude: point[0],
        longitude: point[1],
        weight: weight * step.share,
      });
    }
  }
  return samples;
}

export function heatColor(intensity) {
  const t = clamp(intensity, 0, 1);
  if (t <= COLOR_STOPS[0].t) return COLOR_STOPS[0].rgba.slice();
  for (let index = 1; index < COLOR_STOPS.length; index += 1) {
    const next = COLOR_STOPS[index];
    const previous = COLOR_STOPS[index - 1];
    if (t <= next.t) {
      const span = next.t - previous.t;
      const mix = span === 0 ? 0 : (t - previous.t) / span;
      return previous.rgba.map((channel, channelIndex) =>
        Math.round(channel + (next.rgba[channelIndex] - channel) * mix),
      );
    }
  }
  return COLOR_STOPS[COLOR_STOPS.length - 1].rgba.slice();
}

export function metersPerPixel(latitude, zoom) {
  const latitudeRadians = (latitude * Math.PI) / 180;
  return (40075016.686 * Math.cos(latitudeRadians)) / 2 ** (zoom + 8);
}

export function paintHeatmap(ctx, width, height, samples, project, radiusPxFor) {
  const density = new Float32Array(width * height);
  for (const sample of samples) {
    const { x, y } = project(sample.latitude, sample.longitude);
    const radius = radiusPxFor(sample.latitude);
    if (!Number.isFinite(x) || !Number.isFinite(y) || radius <= 0) continue;
    const sigma2 = 2 * (radius / 2.45) ** 2;
    const radius2 = radius * radius;
    const x0 = Math.max(0, Math.floor(x - radius));
    const x1 = Math.min(width - 1, Math.ceil(x + radius));
    const y0 = Math.max(0, Math.floor(y - radius));
    const y1 = Math.min(height - 1, Math.ceil(y + radius));
    for (let py = y0; py <= y1; py += 1) {
      const dy = py + 0.5 - y;
      for (let px = x0; px <= x1; px += 1) {
        const dx = px + 0.5 - x;
        const distance2 = dx * dx + dy * dy;
        if (distance2 > radius2) continue;
        density[py * width + px] += sample.weight * Math.exp(-distance2 / sigma2);
      }
    }
  }

  const image = ctx.createImageData(width, height);
  const pixels = image.data;
  for (let index = 0; index < density.length; index += 1) {
    const [red, green, blue, alpha] = heatColor(density[index]);
    const offset = index * 4;
    pixels[offset] = red;
    pixels[offset + 1] = green;
    pixels[offset + 2] = blue;
    pixels[offset + 3] = alpha;
  }
  ctx.putImageData(image, 0, 0);
}

export function createNoiseHeatLayer(L) {
  const Layer = L.Layer.extend({
    initialize() {
      this._samples = [];
      this._dpr = 1;
    },

    onAdd(map) {
      this._map = map;
      if (!map.getPane("heatmap")) {
        map.createPane("heatmap");
        const pane = map.getPane("heatmap");
        pane.style.zIndex = "250";
        pane.style.pointerEvents = "none";
      }
      this._canvas = L.DomUtil.create("canvas", "noise-heat");
      this._buffer = document.createElement("canvas");
      map.getPane("heatmap").appendChild(this._canvas);
      map.on("moveend zoomend resize", this._reset, this);
      this._reset();
    },

    onRemove(map) {
      map.off("moveend zoomend resize", this._reset, this);
      if (this._canvas) L.DomUtil.remove(this._canvas);
      this._canvas = null;
    },

    setSamples(samples) {
      this._samples = samples;
      this._draw();
    },

    _reset() {
      if (!this._map || !this._canvas) return;
      const size = this._map.getSize();
      L.DomUtil.setPosition(this._canvas, this._map.containerPointToLayerPoint([0, 0]));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this._dpr = dpr;
      this._canvas.width = Math.max(1, Math.round(size.x * dpr));
      this._canvas.height = Math.max(1, Math.round(size.y * dpr));
      this._canvas.style.width = `${size.x}px`;
      this._canvas.style.height = `${size.y}px`;
      this._draw();
    },

    _draw() {
      if (!this._map || !this._canvas || !this._buffer) return;
      const cssWidth = this._canvas.width / this._dpr;
      const cssHeight = this._canvas.height / this._dpr;
      const scale = Math.min(1, 540 / Math.max(cssWidth, cssHeight, 1));
      const bufferWidth = Math.max(1, Math.round(cssWidth * scale));
      const bufferHeight = Math.max(1, Math.round(cssHeight * scale));
      if (this._buffer.width !== bufferWidth) this._buffer.width = bufferWidth;
      if (this._buffer.height !== bufferHeight) this._buffer.height = bufferHeight;
      const zoom = this._map.getZoom();
      paintHeatmap(
        this._buffer.getContext("2d"),
        bufferWidth,
        bufferHeight,
        this._samples,
        (latitude, longitude) => {
          const point = this._map.latLngToContainerPoint([latitude, longitude]);
          return { x: point.x * scale, y: point.y * scale };
        },
        (latitude) => Math.max(6, (KERNEL_RADIUS_M / metersPerPixel(latitude, zoom)) * scale),
      );
      const ctx = this._canvas.getContext("2d");
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, this._canvas.width, this._canvas.height);
      ctx.imageSmoothingEnabled = true;
      ctx.setTransform(this._dpr / scale, 0, 0, this._dpr / scale, 0, 0);
      ctx.drawImage(this._buffer, 0, 0);
    },
  });

  return new Layer();
}

function offsetMeters(latitude, longitude, trackDegrees, meters) {
  const angular = meters / 6378137;
  const bearing = (trackDegrees * Math.PI) / 180;
  const lat1 = (latitude * Math.PI) / 180;
  const lon1 = (longitude * Math.PI) / 180;
  const lat2 = Math.asin(Math.sin(lat1) * Math.cos(angular) + Math.cos(lat1) * Math.sin(angular) * Math.cos(bearing));
  const lon2 =
    lon1 +
    Math.atan2(
      Math.sin(bearing) * Math.sin(angular) * Math.cos(lat1),
      Math.cos(angular) - Math.sin(lat1) * Math.sin(lat2),
    );
  return [(lat2 * 180) / Math.PI, (lon2 * 180) / Math.PI];
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
