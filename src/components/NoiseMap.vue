<script setup lang="ts">
/**
 * COMPONENT (layer 2) — the Leaflet map: Esri's gray canvas (dark or light), place names above
 * the data, the reference outlines as faint dashed edges, the airport, the noise field as an
 * image over the study window, and the aircraft. Pure: everything comes in as props; a tile
 * that fails is emitted (`tileError`) for the view to say so, the rest keeps working.
 * Colours come from the theme's tokens (read from this element's style), never hex values.
 * Board: src/design-system/cases/components/NoiseMap.ts.
 */
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import type { Bounds, LatLon, Outline } from '@/domain/airport'

/** The field, as tones from 0 (nothing) to 1 (strongest), row 0 at the north edge. */
export interface MapField {
  bounds: Bounds
  cols: number
  rows: number
  tones: ArrayLike<number>
}

export interface MapAircraft {
  id: string
  lat: number
  lon: number
  headingDeg: number | null
  onGround: boolean
  /** Tooltip lines: callsign, type, altitude, placeholder level. */
  label: string
}

export type MapTheme = 'dark' | 'light'

const props = withDefaults(
  defineProps<{
    center: LatLon
    zoom: number
    airport: LatLon & { name: string }
    outlines?: Outline[]
    field?: MapField | null
    aircraft?: MapAircraft[]
    theme?: MapTheme
    /** Accessible name of the map region. */
    label?: string
  }>(),
  { outlines: () => [], field: null, aircraft: () => [], theme: 'dark', label: 'Map' },
)

const emit = defineEmits<{ tileError: [] }>()

const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas'
const TILES: Record<MapTheme, { base: string; labels: string }> = {
  dark: {
    base: `${ESRI}/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}`,
    labels: `${ESRI}/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}`,
  },
  light: {
    base: `${ESRI}/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}`,
    labels: `${ESRI}/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}`,
  },
}
const ATTRIBUTION =
  'Tiles &copy; Esri &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors'
/** Below this tone the field is transparent; its alpha tops out at MAX_ALPHA. */
const MIN_TONE = 0.03
const MAX_ALPHA = 0.82

const el = ref<HTMLDivElement>()
const map = shallowRef<L.Map>()
let disposed = false
let base: L.TileLayer | undefined
let labels: L.TileLayer | undefined
let fieldLayer: L.ImageOverlay | undefined
let outlineLayer: L.LayerGroup | undefined
let aircraftLayer: L.LayerGroup | undefined

const latLngBounds = (b: Bounds) => L.latLngBounds([b.south, b.west], [b.north, b.east])

/** A token's colour as [r, g, b], resolved by the browser (any CSS colour syntax). */
function tokenRgb(name: string, ctx: CanvasRenderingContext2D): [number, number, number] | null {
  if (!el.value) return null
  const value = getComputedStyle(el.value).getPropertyValue(name).trim()
  if (!value) return null
  ctx.clearRect(0, 0, 1, 1)
  ctx.fillStyle = value
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
  return [r ?? 0, g ?? 0, b ?? 0]
}

const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i]! - v) * t)

/** Paints the tones into an image, pale amber → orange → dark red, and returns its URL. */
function paintField(field: MapField): string | null {
  if (!el.value) return null
  const canvas = el.value.ownerDocument.createElement('canvas')
  canvas.width = field.cols
  canvas.height = field.rows
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null
  const faint = tokenRgb('--color-noise-faint', ctx)
  const mid = tokenRgb('--color-noise-mid', ctx)
  const strong = tokenRgb('--color-noise-strong', ctx)
  if (!faint || !mid || !strong) return null
  const image = ctx.createImageData(field.cols, field.rows)
  for (let i = 0; i < field.cols * field.rows; i++) {
    const t = field.tones[i] ?? 0
    if (t < MIN_TONE) continue
    const rgb = t < 0.5 ? mix(faint, mid, t / 0.5) : mix(mid, strong, (t - 0.5) / 0.5)
    image.data.set(
      [rgb[0]!, rgb[1]!, rgb[2]!, Math.round(255 * MAX_ALPHA * Math.min(1, t * 1.6) ** 0.9)],
      i * 4,
    )
  }
  ctx.putImageData(image, 0, 0)
  return canvas.toDataURL()
}

function drawField() {
  if (!map.value) return
  fieldLayer?.remove()
  fieldLayer = undefined
  const field = props.field
  if (!field || field.cols < 1 || field.rows < 1) return
  const url = paintField(field)
  if (!url) return
  fieldLayer = L.imageOverlay(url, latLngBounds(field.bounds), {
    className: 'noise-map__field',
    interactive: false,
  }).addTo(map.value)
}

function drawOutlines() {
  if (!map.value) return
  outlineLayer?.remove()
  outlineLayer = L.layerGroup(
    props.outlines.map((o) =>
      L.polygon(o.ring, {
        className: 'noise-map__outline',
        fill: false,
        weight: 1.5,
        dashArray: '6 6',
        interactive: false,
      }),
    ),
  ).addTo(map.value)
}

function aircraftIcon(a: MapAircraft): L.DivIcon {
  const rotation = a.headingDeg ?? 0
  const shape = a.onGround
    ? '<circle cx="8" cy="8" r="3" />'
    : '<path d="M8 1 L13 14 L8 11 L3 14 Z" />'
  return L.divIcon({
    className: 'noise-map__aircraft',
    html: `<svg viewBox="0 0 16 16" width="16" height="16" style="transform: rotate(${rotation}deg)" aria-hidden="true">${shape}</svg>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  })
}

function drawAircraft() {
  if (!map.value) return
  aircraftLayer?.remove()
  aircraftLayer = L.layerGroup(
    props.aircraft.map((a) =>
      L.marker([a.lat, a.lon], { icon: aircraftIcon(a), keyboard: false }).bindTooltip(a.label, {
        className: 'noise-map__tooltip',
        direction: 'top',
        offset: [0, -8],
      }),
    ),
  ).addTo(map.value)
}

function setTiles() {
  const tiles = TILES[props.theme]
  base?.setUrl(tiles.base)
  labels?.setUrl(tiles.labels)
}

onMounted(() => {
  if (!el.value) return
  const m = L.map(el.value, {
    center: [props.center.lat, props.center.lon],
    zoom: props.zoom,
    minZoom: 8,
    maxZoom: 16,
    zoomControl: true,
    attributionControl: true,
  })
  map.value = m
  m.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>')
  m.createPane('labels')
  const pane = m.getPane('labels')!
  pane.style.zIndex = '650'
  pane.style.pointerEvents = 'none'
  const tiles = TILES[props.theme]
  const onTileError = () => {
    if (!disposed) emit('tileError')
  }
  base = L.tileLayer(tiles.base, { attribution: ATTRIBUTION, maxZoom: 16 })
    .on('tileerror', onTileError)
    .addTo(m)
  labels = L.tileLayer(tiles.labels, { pane: 'labels', maxZoom: 16 })
    .on('tileerror', onTileError)
    .addTo(m)
  L.circleMarker([props.airport.lat, props.airport.lon], {
    className: 'noise-map__airport',
    radius: 7,
    weight: 2,
    fillOpacity: 1,
  })
    .bindTooltip(props.airport.name, {
      permanent: true,
      direction: 'right',
      offset: [10, 0],
      className: 'noise-map__airport-label',
    })
    .addTo(m)
  drawOutlines()
  drawField()
  drawAircraft()
})

watch(() => props.field, drawField)
watch(() => props.aircraft, drawAircraft)
watch(() => props.outlines, drawOutlines)
watch(
  () => props.theme,
  () => {
    setTiles()
    // The ramp's tokens may differ per theme.
    drawField()
  },
)

/** Longer than Leaflet's zoom animation (250 ms), whose end timer `remove()` does not cancel. */
const REMOVE_DELAY_MS = 400

onBeforeUnmount(() => {
  disposed = true
  const m = map.value
  map.value = undefined
  if (!m) return
  m.stop()
  // Leaving during a zoom animation: Leaflet's end-of-zoom timer still runs and reads the map's
  // panes, so a map removed at once throws. Remove it once that timer has run.
  setTimeout(() => m.remove(), REMOVE_DELAY_MS)
})
</script>

<template>
  <div ref="el" class="noise-map" role="region" :aria-label="label" />
</template>

<style scoped>
.noise-map {
  width: 100%;
  height: 100%;
  min-height: 12rem;
  isolation: isolate;
  background: var(--color-bg);
  font-family: var(--font-sans);
}
.noise-map :deep(.noise-map__outline) {
  stroke: var(--color-map-outline);
  stroke-opacity: 0.7;
}
.noise-map :deep(.noise-map__field) {
  image-rendering: auto;
}
.noise-map :deep(.noise-map__airport) {
  stroke: var(--color-bg);
  fill: var(--color-runway-sign);
}
.noise-map :deep(.noise-map__aircraft svg) {
  fill: var(--color-aircraft);
  stroke: var(--color-bg);
  stroke-width: 1;
  overflow: visible;
}
.noise-map :deep(.leaflet-tooltip) {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: var(--shadow-md);
  font-size: var(--text-xs);
  white-space: pre-line;
}
.noise-map :deep(.leaflet-tooltip::before) {
  display: none;
}
.noise-map :deep(.noise-map__airport-label) {
  font-family: var(--font-heading);
  font-weight: var(--weight-bold);
}
.noise-map :deep(.leaflet-bar) {
  border: 1px solid var(--color-border);
  box-shadow: var(--shadow-md);
}
.noise-map :deep(.leaflet-bar a) {
  border-bottom-color: var(--color-border);
  background: var(--color-surface);
  color: var(--color-text);
}
.noise-map :deep(.leaflet-bar a:hover),
.noise-map :deep(.leaflet-bar a:focus-visible) {
  background: var(--color-bg);
}
.noise-map :deep(.leaflet-bar a:focus-visible) {
  outline: 2px solid var(--color-focus-ring);
}
.noise-map :deep(.leaflet-control-attribution) {
  background: color-mix(in oklab, var(--color-surface) 85%, transparent);
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
.noise-map :deep(.leaflet-control-attribution a) {
  color: var(--color-primary-text);
}
</style>
