<script setup lang="ts">
/**
 * COMPONENT (layer 2) — the Leaflet map: Esri dark gray canvas, faint dashed reference edges,
 * the relative noise field as a raster over the visible area, and one marker per aircraft.
 * Pure: everything comes in as props (the kernels are computed by domain/noiseField from the
 * aircraft, by the view); nothing goes out. The field is re-rendered when the kernels change
 * and when the map stops moving, at one cell per 4 screen pixels.
 * Showcased in src/design-system/tabs/ComponentsTab.vue.
 */
import { onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { ReferenceArea } from '@/domain/geography'
import {
  densityGrid,
  fieldIntensity,
  noiseColor,
  type GridBounds,
  type NoiseSource,
} from '@/domain/noiseField'

/** One aircraft on the map. */
export interface MapAircraft {
  id: string
  lat: number
  lon: number
  headingDeg: number | null
  onGround: boolean
  /** Tooltip text (callsign, altitude, level). */
  label: string
}

const props = withDefaults(
  defineProps<{
    center: { lat: number; lon: number }
    zoom: number
    airport: { lat: number; lon: number; code: string }
    sources: NoiseSource[]
    aircraft: MapAircraft[]
    areas: readonly ReferenceArea[]
    /** Load the Esri basemap tiles; off leaves the dark background alone. */
    tiles?: boolean
    /** Accessible name of the map region. */
    label?: string
  }>(),
  { tiles: true, label: 'Map of the noise field around Brussels Airport' },
)

const container = useTemplateRef<HTMLDivElement>('container')
const raster = useTemplateRef<HTMLCanvasElement>('raster')

const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas'
const ATTRIBUTION =
  'Tiles &copy; <a href="https://www.esri.com/">Esri</a> &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors'
/** Screen pixels per field cell. */
const CELL_PX = 4
/** The field covers a margin around the view, so a pan shows it before it is re-rendered. */
const MARGIN = 0.25

let map: L.Map | undefined
let field: L.ImageOverlay | undefined
let planes: L.LayerGroup | undefined

const escapeHtml = (text: string) =>
  text.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  )

function renderField() {
  const canvas = raster.value
  if (!map || !canvas) return
  const view = map.getBounds().pad(MARGIN)
  const size = map.getSize().multiplyBy(1 + 2 * MARGIN)
  const cols = Math.max(1, Math.ceil(size.x / CELL_PX))
  const rows = Math.max(1, Math.ceil(size.y / CELL_PX))
  const bounds: GridBounds = {
    south: view.getSouth(),
    west: view.getWest(),
    north: view.getNorth(),
    east: view.getEast(),
  }
  const grid = densityGrid(props.sources, bounds, cols, rows)
  canvas.width = cols
  canvas.height = rows
  const context = canvas.getContext('2d')
  if (!context) return
  const image = context.createImageData(cols, rows)
  grid.forEach((value, index) => {
    image.data.set(noiseColor(fieldIntensity(value)), index * 4)
  })
  context.putImageData(image, 0, 0)
  const url = canvas.toDataURL()
  const latLngBounds = L.latLngBounds([bounds.south, bounds.west], [bounds.north, bounds.east])
  if (field) field.setUrl(url).setBounds(latLngBounds)
  else
    field = L.imageOverlay(url, latLngBounds, {
      className: 'noise-map__field',
      pane: 'field',
    }).addTo(map)
}

function renderAircraft() {
  if (!map) return
  planes ??= L.layerGroup().addTo(map)
  planes.clearLayers()
  for (const plane of props.aircraft) {
    const rotation = plane.headingDeg ?? 0
    const shape = plane.headingDeg === null ? 'noise-map__plane--dot' : ''
    L.marker([plane.lat, plane.lon], {
      icon: L.divIcon({
        className: `noise-map__plane ${shape} ${plane.onGround ? 'noise-map__plane--ground' : ''}`,
        html: `<span style="transform: rotate(${rotation}deg)"></span>`,
        iconSize: [16, 16],
      }),
      keyboard: false,
      title: plane.label,
    })
      .bindTooltip(escapeHtml(plane.label), { className: 'noise-map__tooltip', direction: 'top' })
      .addTo(planes)
  }
}

onMounted(() => {
  if (!container.value) return
  map = L.map(container.value, {
    center: [props.center.lat, props.center.lon],
    zoom: props.zoom,
    minZoom: 8,
    maxZoom: 16,
    zoomSnap: 0.5,
    zoomControl: false,
  })
  // Top right: the view puts the legend top left.
  L.control.zoom({ position: 'topright' }).addTo(map)
  // Panes, bottom to top: basemap, field, reference edges, labels, aircraft.
  map.createPane('field').style.zIndex = '350'
  map.createPane('labels').style.zIndex = '450'
  map.getPane('labels')!.style.pointerEvents = 'none'
  if (props.tiles) {
    L.tileLayer(`${ESRI}/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}`, {
      attribution: ATTRIBUTION,
      maxNativeZoom: 16,
    }).addTo(map)
    L.tileLayer(`${ESRI}/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}`, {
      pane: 'labels',
      maxNativeZoom: 16,
    }).addTo(map)
  }
  for (const area of props.areas) {
    L.polygon(
      area.ring.map(([lat, lon]) => [lat, lon] as [number, number]),
      {
        className: 'noise-map__edge',
        fill: false,
        weight: 1.5,
        dashArray: '5 7',
        interactive: false,
      },
    ).addTo(map)
  }
  L.marker([props.airport.lat, props.airport.lon], {
    icon: L.divIcon({
      className: 'noise-map__airport',
      html: `<span>${escapeHtml(props.airport.code)}</span>`,
      iconSize: [44, 20],
    }),
    interactive: false,
    keyboard: false,
  }).addTo(map)
  map.on('moveend', renderField)
  renderField()
  renderAircraft()
})

watch(() => props.sources, renderField)
watch(() => props.aircraft, renderAircraft)

/** Longer than Leaflet's zoom transition (250 ms), whose end handler needs the map alive. */
const TEARDOWN_DELAY_MS = 300

onBeforeUnmount(() => {
  // Removing the map in the middle of a zoom animation leaves Leaflet's transition-end timer
  // pointing at a removed pane (an uncaught TypeError): stop what can be stopped, and remove
  // the map once any pending transition has run.
  const leaving = map
  leaving?.stop()
  if (leaving) setTimeout(() => leaving.remove(), TEARDOWN_DELAY_MS)
  map = undefined
  field = undefined
  planes = undefined
})
</script>

<template>
  <div class="noise-map">
    <div ref="container" class="noise-map__map" role="region" :aria-label="label" />
    <canvas ref="raster" class="noise-map__raster" aria-hidden="true" />
  </div>
</template>

<style scoped>
.noise-map {
  position: relative;
  /* Leaflet's panes and controls (z-index 400–1000) stay inside the map, under the overlay. */
  isolation: isolate;
  width: 100%;
  height: 100%;
  min-height: 240px;
}
.noise-map__map {
  position: absolute;
  inset: 0;
  background: var(--color-map-bg);
}
.noise-map__raster {
  display: none;
}
</style>

<!-- Leaflet's own elements, styled with our tokens (not scoped: Leaflet creates them). -->
<style>
.noise-map .leaflet-container {
  font-family: var(--font-sans);
  background: var(--color-map-bg);
}
.noise-map .noise-map__field {
  image-rendering: auto;
}
.noise-map .noise-map__edge {
  stroke: var(--color-map-edge);
  stroke-opacity: 0.5;
}
.noise-map .noise-map__plane span {
  display: block;
  width: 100%;
  height: 100%;
  background: var(--color-map-plane);
  clip-path: polygon(50% 0, 88% 100%, 50% 78%, 12% 100%);
}
.noise-map .noise-map__plane--dot span {
  border-radius: var(--radius-full);
  clip-path: none;
  transform: scale(0.5);
}
.noise-map .noise-map__plane--ground span {
  background: var(--color-text-muted);
}
.noise-map .noise-map__airport span {
  display: inline-block;
  padding: 0 var(--space-1);
  border: 1px solid var(--color-map-edge);
  border-radius: var(--radius-sm);
  color: var(--color-text);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  background: var(--color-bg);
}
.noise-map .leaflet-control-attribution {
  color: var(--color-text-muted);
  background: var(--color-bg);
}
.noise-map .leaflet-control-attribution a {
  color: var(--color-text);
}
.noise-map .leaflet-bar a,
.noise-map .leaflet-bar a:hover {
  color: var(--color-text);
  background: var(--color-surface);
  border-bottom-color: var(--color-border);
}
.noise-map .leaflet-bar a:focus-visible {
  outline: 2px solid var(--color-focus-ring);
}
.noise-map .leaflet-bar {
  border-color: var(--color-border);
}
.noise-map .noise-map__tooltip {
  border-color: var(--color-border);
  color: var(--color-text);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
}
.noise-map .noise-map__tooltip::before {
  border-top-color: var(--color-border);
}
</style>
