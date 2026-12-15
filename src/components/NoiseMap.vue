<script setup lang="ts">
/**
 * COMPONENT (layer 2) — the Leaflet map: Esri dark gray canvas, faint dashed reference edges,
 * the relative noise field (Gaussian kernel density painted on a canvas) and aircraft markers.
 * Pure: everything comes in through props; it fetches nothing but map tiles.
 * Showcased in src/design-system/tabs/ComponentsTab.vue.
 */
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { LatLon } from '@/domain/geo'
import type { NoiseSource } from '@/domain/noise'
import type { ReferenceEdge } from '@/domain/regions'
import { densityGrid, hexToRgb, intensity, rampColor, type Rgb } from '@/domain/kde'

export interface MapMarker {
  id: string
  lat: number
  lon: number
  /** Track angle, degrees; null draws a dot instead of an arrow. */
  headingDeg: number | null
  /** Tooltip text (callsign, altitude, level). */
  label: string
  onGround?: boolean
}

const props = withDefaults(
  defineProps<{
    center: LatLon
    zoom?: number
    /** When set, the first view fits these two corners (south-west, north-east) instead. */
    bounds?: [LatLon, LatLon] | null
    sources: NoiseSource[]
    markers: MapMarker[]
    edges?: ReferenceEdge[]
    /** The airport, drawn as a small ring. */
    airport?: LatLon | null
    /** Accessible name of the map region. */
    label?: string
  }>(),
  {
    zoom: 11,
    bounds: null,
    edges: () => [],
    airport: null,
    label: 'Map of aircraft noise around the airport',
  },
)

const host = ref<HTMLDivElement | null>(null)
let heat: HTMLCanvasElement | null = null

let map: L.Map | null = null
let markerLayer: L.LayerGroup | null = null
let resizeObserver: ResizeObserver | null = null

/** Grid cell in screen pixels: the canvas holds one pixel per cell and is scaled up (smooth). */
const CELL = 4
const RAMP_TOKENS = [
  '--color-noise-faint',
  '--color-noise-low',
  '--color-noise-mid',
  '--color-noise-high',
  '--color-noise-peak',
]
/** Used only if the tokens cannot be read (tests, detached element). */
const FALLBACK_RAMP: Rgb[] = [
  [253, 221, 198],
  [246, 165, 100],
  [217, 119, 6],
  [193, 12, 22],
  [90, 0, 3],
]
let ramp: Rgb[] = FALLBACK_RAMP

function readRamp(el: HTMLElement): Rgb[] {
  const style = getComputedStyle(el)
  const colors = RAMP_TOKENS.map((token) => hexToRgb(style.getPropertyValue(token)))
  return colors.every((c): c is Rgb => c !== null) ? colors : FALLBACK_RAMP
}

/** Metres per screen pixel at a latitude and zoom (Web Mercator, 256 px tiles). */
function metresPerPixel(lat: number, zoom: number): number {
  return (40_075_016.686 * Math.cos((lat * Math.PI) / 180)) / 2 ** (zoom + 8)
}

function drawHeat() {
  const canvas = heat
  if (!map || !canvas) return
  // The pane moves with the map: keep the canvas over the visible area.
  L.DomUtil.setPosition(canvas, map.containerPointToLayerPoint([0, 0]))
  const size = map.getSize()
  const zoom = map.getZoom()
  const kernels = props.sources.map((s) => {
    const p = map!.latLngToContainerPoint([s.lat, s.lon])
    return { x: p.x, y: p.y, weight: s.weight, sigmaPx: s.sigmaM / metresPerPixel(s.lat, zoom) }
  })
  const grid = densityGrid(size.x, size.y, CELL, kernels)
  canvas.width = Math.max(1, grid.cols)
  canvas.height = Math.max(1, grid.rows)
  canvas.style.width = `${grid.cols * CELL}px`
  canvas.style.height = `${grid.rows * CELL}px`
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const image = ctx.createImageData(canvas.width, canvas.height)
  for (let i = 0; i < grid.values.length; i++) {
    const color = rampColor(intensity(grid.values[i]!), ramp)
    if (!color) continue
    image.data[i * 4] = color.rgb[0]
    image.data[i * 4 + 1] = color.rgb[1]
    image.data[i * 4 + 2] = color.rgb[2]
    image.data[i * 4 + 3] = Math.round(color.alpha * 255)
  }
  ctx.putImageData(image, 0, 0)
  canvas.style.opacity = '1'
}

function planeIcon(marker: MapMarker): L.DivIcon {
  const ground = marker.onGround ? ' noise-map__plane--ground' : ''
  const shape =
    marker.headingDeg === null
      ? '<circle cx="12" cy="12" r="4" />'
      : '<path d="M12 2 L19 21 L12 16.5 L5 21 Z" />'
  const rotate = marker.headingDeg ?? 0
  return L.divIcon({
    className: `noise-map__plane${ground}`,
    html: `<svg viewBox="0 0 24 24" width="20" height="20" style="transform: rotate(${rotate}deg)">${shape}</svg>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  })
}

function drawMarkers() {
  if (!map || !markerLayer) return
  markerLayer.clearLayers()
  for (const marker of props.markers) {
    L.marker([marker.lat, marker.lon], {
      icon: planeIcon(marker),
      keyboard: false,
      title: marker.label,
    })
      .bindTooltip(marker.label, {
        direction: 'top',
        offset: [0, -10],
        className: 'noise-map__tooltip',
      })
      .addTo(markerLayer)
  }
}

let edgeLayer: L.LayerGroup | null = null
function drawEdges() {
  if (!map) return
  edgeLayer?.remove()
  edgeLayer = L.layerGroup(
    props.edges.map((edge) =>
      L.polygon(
        edge.ring.map(([lon, lat]) => [lat, lon] as [number, number]),
        {
          className: 'noise-map__edge',
          fill: false,
          weight: 1.5,
          dashArray: '6 6',
          interactive: false,
        },
      ),
    ),
  ).addTo(map)
}

onMounted(() => {
  if (!host.value) return
  ramp = readRamp(host.value)
  map = L.map(host.value, {
    center: [props.center.lat, props.center.lon],
    zoom: props.zoom,
    minZoom: 8,
    maxZoom: 16,
    zoomControl: true,
    attributionControl: true,
  })
  const esri = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas'
  L.tileLayer(`${esri}/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}`, {
    maxNativeZoom: 16,
    attribution: 'Tiles &copy; Esri, HERE, Garmin, &copy; OpenStreetMap contributors',
  }).addTo(map)
  L.tileLayer(`${esri}/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}`, {
    maxNativeZoom: 16,
    pane: 'shadowPane',
  }).addTo(map)

  if (props.bounds) {
    const [sw, ne] = props.bounds
    map.fitBounds(
      [
        [sw.lat, sw.lon],
        [ne.lat, ne.lon],
      ],
      // No animation: this is the first view, and an animated zoom could outlive the map.
      { padding: [8, 8], animate: false },
    )
  }
  drawEdges()
  if (props.airport) {
    L.circleMarker([props.airport.lat, props.airport.lon], {
      radius: 7,
      className: 'noise-map__airport',
      interactive: false,
    }).addTo(map)
  }
  markerLayer = L.layerGroup().addTo(map)

  // The noise field: one canvas in its own pane, above tiles and reference edges, under the
  // place labels (shadow pane, 500) and the aircraft (marker pane, 600). Redrawn on every move.
  const pane = map.createPane('noise')
  pane.style.zIndex = '450'
  pane.style.pointerEvents = 'none'
  heat = L.DomUtil.create('canvas', 'noise-map__heat', pane)
  map.on('zoomstart', () => {
    if (heat) heat.style.opacity = '0'
  })
  map.on('move zoomend resize', drawHeat)
  resizeObserver = new ResizeObserver(() => map?.invalidateSize())
  resizeObserver.observe(host.value)

  drawMarkers()
  drawHeat()
})

watch(() => props.sources, drawHeat)
watch(() => props.markers, drawMarkers)
watch(() => props.edges, drawEdges)

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  if (map) {
    // Leaflet ends a zoom animation from a timer that map.remove() does not clear: leaving the
    // page mid-zoom would then run it on a removed map. Its handler returns early when no zoom
    // animation is flagged, so clear the flag first.
    map.stop()
    map.off()
    ;(map as unknown as { _animatingZoom: boolean })._animatingZoom = false
  }
  map?.remove()
  map = null
  heat = null
})
</script>

<template>
  <div class="noise-map" role="region" :aria-label="label">
    <div ref="host" class="noise-map__leaflet" />
  </div>
</template>

<style scoped>
.noise-map {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 240px;
  overflow: hidden;
  border-radius: var(--radius-lg);
  background: var(--color-map-bg);
  isolation: isolate;
}
.noise-map__leaflet {
  position: absolute;
  inset: 0;
  background: var(--color-map-bg);
}
</style>

<style>
/* Not scoped: Leaflet creates these elements itself. */
.noise-map__heat {
  position: absolute;
  top: 0;
  left: 0;
  pointer-events: none;
  transition: opacity var(--duration-fast) var(--easing-standard);
}
.noise-map__edge {
  stroke: var(--color-map-edge);
  stroke-opacity: 0.45;
}
.noise-map__airport {
  stroke: var(--color-aircraft);
  stroke-width: 2;
  fill: none;
}
.noise-map__plane svg {
  fill: var(--color-aircraft);
  stroke: var(--color-aircraft-outline);
  stroke-width: 1.5;
  stroke-linejoin: round;
}
.noise-map__plane--ground svg {
  opacity: 0.7;
}
.noise-map__tooltip {
  background: var(--color-surface);
  color: var(--color-text);
  border: 1px solid var(--color-border);
  box-shadow: var(--shadow-md);
  font-family: var(--font-sans);
}
.noise-map .leaflet-container {
  background: var(--color-map-bg);
  font-family: var(--font-sans);
}
.noise-map .leaflet-control-attribution {
  background: color-mix(in oklab, var(--color-bg) 70%, transparent);
  color: var(--color-text-muted);
}
.noise-map .leaflet-control-attribution a {
  color: var(--color-text);
}
</style>
