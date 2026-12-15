<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { Aircraft } from '../lib/aircraft'
import { EBBR, STUDY_BBOX } from '../lib/geo'
import { aircraftToSources, densityGrid, gridToRgba } from '../lib/kernel'
import { estimateNoise } from '../lib/noiseTable'
import { formatFeet } from '../lib/format'
import { REFERENCE_REGIONS } from '../data/regions'

const props = defineProps<{ aircraft: readonly Aircraft[] }>()

const GRID_COLS = 240
const GRID_ROWS = 200
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas'
const ATTRIBUTION = 'Tiles &copy; Esri, HERE, Garmin, &copy; OpenStreetMap'

const container = ref<HTMLDivElement | null>(null)
const mapError = ref<string | null>(null)
const map = shallowRef<L.Map | null>(null)
let noiseOverlay: L.ImageOverlay | null = null
let aircraftLayer: L.LayerGroup | null = null
let canvas: HTMLCanvasElement | null = null

const bounds = L.latLngBounds([STUDY_BBOX.lamin, STUDY_BBOX.lomin], [STUDY_BBOX.lamax, STUDY_BBOX.lomax])

function renderNoise(list: readonly Aircraft[]): string | null {
  canvas ??= document.createElement('canvas')
  canvas.width = GRID_COLS
  canvas.height = GRID_ROWS
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const grid = densityGrid(aircraftToSources(list), STUDY_BBOX, GRID_COLS, GRID_ROWS)
  const image = ctx.createImageData(GRID_COLS, GRID_ROWS)
  image.data.set(gridToRgba(grid))
  ctx.putImageData(image, 0, 0)
  return canvas.toDataURL('image/png')
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' })[ch]!)
}

function updateLayers(list: readonly Aircraft[]) {
  const m = map.value
  if (!m) return
  try {
    const url = renderNoise(list)
    if (url) {
      if (noiseOverlay) noiseOverlay.setUrl(url)
      else noiseOverlay = L.imageOverlay(url, bounds, { opacity: 1, className: 'noise-overlay', interactive: false }).addTo(m)
    }
  } catch (error) {
    mapError.value = `Noise layer could not be drawn: ${error instanceof Error ? error.message : String(error)}`
  }

  aircraftLayer?.clearLayers()
  aircraftLayer ??= L.layerGroup().addTo(m)
  for (const a of list) {
    const { db } = estimateNoise(a)
    const label = [
      `<strong>${escapeHtml(a.callsign ?? a.icao24)}</strong>${a.typeCode ? ` · ${escapeHtml(a.typeCode)}` : ''}`,
      a.onGround ? 'On ground' : formatFeet(a.altitudeM),
      db === null ? 'not a noise source' : `${db} dB(A) placeholder`
    ].join('<br>')
    L.circleMarker([a.lat, a.lon], {
      radius: a.onGround ? 3 : 4,
      weight: 1,
      color: '#fafafa',
      opacity: 0.9,
      fillColor: a.onGround ? '#a1a1aa' : '#fde68a',
      fillOpacity: 0.9
    })
      .bindTooltip(label, { direction: 'top', offset: [0, -4] })
      .addTo(aircraftLayer)
  }
}

onMounted(() => {
  if (!container.value) return
  try {
    const m = L.map(container.value, {
      center: [EBBR.lat, EBBR.lon],
      // Narrow screens need one level less to show both Brussels and the eastern belt.
      zoom: container.value.clientWidth < 640 ? 10 : 11,
      minZoom: 8,
      maxZoom: 16,
      zoomControl: true,
      attributionControl: true
    })
    L.tileLayer(`${ESRI}/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}`, { maxZoom: 16, attribution: ATTRIBUTION }).addTo(m)

    m.createPane('regions').style.zIndex = '420'
    m.createPane('labels').style.zIndex = '430'
    m.getPane('labels')!.style.pointerEvents = 'none'
    L.tileLayer(`${ESRI}/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}`, { maxZoom: 16, pane: 'labels' }).addTo(m)

    L.geoJSON(REFERENCE_REGIONS as unknown as GeoJSON.FeatureCollection['features'], {
      pane: 'regions',
      interactive: false,
      style: () => ({ color: '#d4d4d8', weight: 1.2, opacity: 0.45, dashArray: '4 6', fill: false })
    }).addTo(m)
    for (const region of REFERENCE_REGIONS) {
      const ring = region.geometry.coordinates[0]!
      const top = ring.reduce((best, p) => (p[1] > best[1] ? p : best))
      L.marker([top[1], top[0]], {
        pane: 'regions',
        interactive: false,
        icon: L.divIcon({ className: 'region-label', html: `<span>${escapeHtml(region.properties.name)}</span>`, iconSize: [0, 0] })
      }).addTo(m)
    }

    L.circleMarker([EBBR.lat, EBBR.lon], { radius: 6, color: '#fafafa', weight: 2, fill: false, pane: 'regions' })
      .bindTooltip('Brussels Airport (EBBR)', { direction: 'right' })
      .addTo(m)
    L.control.scale({ imperial: false }).addTo(m)

    map.value = m
    updateLayers(props.aircraft)
  } catch (error) {
    mapError.value = `The map could not start: ${error instanceof Error ? error.message : String(error)}`
  }
})

watch(() => props.aircraft, list => updateLayers(list))

onBeforeUnmount(() => {
  map.value?.remove()
  map.value = null
  noiseOverlay = null
  aircraftLayer = null
})
</script>

<template>
  <div class="relative size-full">
    <div
      ref="container"
      class="size-full bg-default"
      role="region"
      aria-label="Map of aircraft noise around Brussels Airport"
      data-testid="noise-map"
    />
    <div
      v-if="mapError"
      class="absolute inset-x-2 top-2 z-[1000] rounded-md bg-error/15 px-3 py-2 text-sm text-error"
      role="alert"
    >
      {{ mapError }}
    </div>
  </div>
</template>

<style>
.leaflet-container {
  background: #1b1b1d;
  font-family: var(--font-sans);
}

.noise-overlay {
  image-rendering: auto;
}

.region-label span {
  position: absolute;
  transform: translate(-50%, -140%);
  color: rgb(212 212 216 / 0.55);
  font-size: 11px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  white-space: nowrap;
  background: none;
  border: 0;
}

.leaflet-tooltip {
  background: #18181b;
  color: #e4e4e7;
  border: 1px solid #3f3f46;
  box-shadow: none;
}

.leaflet-tooltip-top::before {
  border-top-color: #3f3f46;
}

.leaflet-bar a {
  background: #18181b;
  color: #e4e4e7;
  border-bottom-color: #3f3f46;
}

.leaflet-bar a:hover {
  background: #27272a;
}

.leaflet-control-attribution {
  background: rgb(24 24 27 / 0.75) !important;
  color: #a1a1aa;
}

.leaflet-control-attribution a {
  color: #d4d4d8;
}

.leaflet-control-scale-line {
  background: rgb(24 24 27 / 0.6);
  color: #d4d4d8;
  border-color: #71717a;
}
</style>
