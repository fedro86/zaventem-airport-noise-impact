<script setup lang="ts">
/**
 * COMPONENT (layer 2) — the Leaflet map: Esri gray canvas base, its place-name labels above the
 * data, the relative noise field as an image over the study window, dashed reference edges, the
 * airport and the aircraft. Pure: everything comes in as props (the field is already computed,
 * 0–1 per cell), a failing tile goes out as `tileError`. Colours are the theme's tokens
 * (`--color-noise-*`, `--color-map-edge`, `--color-aircraft`, `--color-airport`).
 * Board: src/design-system/cases/components/NoiseMap.ts.
 */
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { LatLon, OutlineFeature, StudyBounds } from '@/domain/airport'

export type MapTheme = 'light' | 'dark'

/** One aircraft mark: where, which way, and its tooltip. */
export interface MapAircraft {
  id: string
  lat: number
  lon: number
  headingDeg: number | null
  label: string
  onGround: boolean
}

/** The field to draw: `levels` row-major, north row first, each 0 (nothing) to 1 (strongest). */
export interface MapField {
  cols: number
  rows: number
  levels: ArrayLike<number>
}

const props = withDefaults(
  defineProps<{
    center: LatLon
    zoom: number
    bounds: StudyBounds
    airport: LatLon & { label: string }
    outlines?: readonly OutlineFeature[]
    aircraft?: readonly MapAircraft[]
    field?: MapField | null
    theme?: MapTheme
  }>(),
  { outlines: () => [], aircraft: () => [], field: null, theme: 'dark' },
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
/** Cells under this level stay transparent: the field fades out instead of tinting the map. */
const FLOOR = 0.04
/** Over this much level above the floor, a cell reaches its full opacity. */
const EDGE = 0.2

const root = ref<HTMLDivElement>()
let map: L.Map | undefined
let base: L.TileLayer | undefined
let labels: L.TileLayer | undefined
let fieldLayer: L.ImageOverlay | undefined
let edges: L.GeoJSON | undefined
const planes = L.layerGroup()
let gone = false

/** A CSS colour (token value) as [r, g, b], through a 1-pixel canvas so any syntax works. */
function rgb(color: string): [number, number, number] | null {
  const canvas = root.value!.ownerDocument.createElement('canvas')
  canvas.width = canvas.height = 1
  const ctx = canvas.getContext('2d')
  if (!ctx || !color) return null
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
  return [r!, g!, b!]
}

const token = (name: string) =>
  root.value ? getComputedStyle(root.value).getPropertyValue(name).trim() : ''

function mix(a: number[], b: number[], t: number) {
  return a.map((v, i) => Math.round(v + (b[i]! - v) * t))
}

/** The field as a data URL: faint → mid → strong as the level rises, more opaque too. */
function fieldImage(field: MapField): string | null {
  const faint = rgb(token('--color-noise-faint'))
  const mid = rgb(token('--color-noise-mid'))
  const strong = rgb(token('--color-noise-strong'))
  if (!faint || !mid || !strong) return null
  const canvas = root.value!.ownerDocument.createElement('canvas')
  canvas.width = field.cols
  canvas.height = field.rows
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const image = ctx.createImageData(field.cols, field.rows)
  for (let i = 0; i < field.cols * field.rows; i++) {
    const level = field.levels[i] ?? 0
    if (level < FLOOR) continue
    const color = level < 0.5 ? mix(faint, mid, level * 2) : mix(mid, strong, level * 2 - 1)
    // Fade in from the floor instead of cutting off, so the field has no stepped edge.
    const edge = Math.min(1, (level - FLOOR) / EDGE)
    image.data.set([...color, Math.round(255 * (0.2 + 0.65 * level) * edge * edge)], i * 4)
  }
  ctx.putImageData(image, 0, 0)
  return canvas.toDataURL()
}

function latLngBounds(b: StudyBounds): L.LatLngBoundsExpression {
  return [
    [b.south, b.west],
    [b.north, b.east],
  ]
}

function drawField() {
  if (!map) return
  fieldLayer?.remove()
  fieldLayer = undefined
  const url = props.field && props.field.cols > 0 ? fieldImage(props.field) : null
  if (!url) return
  fieldLayer = L.imageOverlay(url, latLngBounds(props.bounds), {
    pane: 'noise',
    interactive: false,
    className: 'noise-map__field',
  }).addTo(map)
}

function drawEdges() {
  if (!map) return
  edges?.remove()
  edges = L.geoJSON(props.outlines as unknown as GeoJSON.FeatureCollection['features'], {
    pane: 'edges',
    interactive: false,
    style: {
      color: token('--color-map-edge'),
      weight: 1.5,
      opacity: 0.6,
      dashArray: '5 7',
      fill: false,
    },
  }).addTo(map)
}

function drawPlanes() {
  planes.clearLayers()
  for (const plane of props.aircraft) {
    const turn = plane.headingDeg ?? 0
    const icon = L.divIcon({
      className: 'noise-map__plane-icon',
      html: `<span class="noise-map__plane${plane.onGround ? ' noise-map__plane--ground' : ''}${
        plane.headingDeg === null ? ' noise-map__plane--still' : ''
      }" style="transform: rotate(${turn}deg)"></span>`,
      iconSize: [14, 14],
      iconAnchor: [7, 7],
    })
    L.marker([plane.lat, plane.lon], { icon, keyboard: false, title: plane.label })
      .bindTooltip(plane.label, { direction: 'top', offset: [0, -8] })
      .addTo(planes)
  }
}

function setTiles() {
  if (!map) return
  base?.remove()
  labels?.remove()
  const urls = TILES[props.theme]
  base = L.tileLayer(urls.base, { maxZoom: 16, attribution: ATTRIBUTION })
  base.on('tileerror', () => emit('tileError'))
  base.addTo(map)
  labels = L.tileLayer(urls.labels, { maxZoom: 16, pane: 'labels' }).addTo(map)
}

onMounted(() => {
  if (!root.value) return
  map = L.map(root.value, { zoomControl: true, attributionControl: true }).setView(
    [props.center.lat, props.center.lon],
    props.zoom,
  )
  for (const [name, z] of [
    ['noise', '350'],
    ['edges', '420'],
    ['labels', '650'],
  ] as const) {
    const pane = map.createPane(name)
    pane.style.zIndex = z
    pane.style.pointerEvents = 'none'
  }
  setTiles()
  drawField()
  drawEdges()
  planes.addTo(map)
  drawPlanes()
  L.marker([props.airport.lat, props.airport.lon], {
    icon: L.divIcon({
      className: 'noise-map__airport-icon',
      html: `<span class="noise-map__airport">${props.airport.label}</span>`,
      iconSize: [48, 22],
      iconAnchor: [24, 11],
    }),
    keyboard: false,
    interactive: false,
    zIndexOffset: 1000,
  }).addTo(map)
})

watch(() => props.field, drawField)
watch(() => props.aircraft, drawPlanes)
watch(() => props.outlines, drawEdges)
watch(
  () => props.theme,
  () => {
    if (gone) return
    setTiles()
    // The tokens change with the theme: wait for the new `data-theme` to apply.
    requestAnimationFrame(() => {
      if (gone) return
      drawField()
      drawEdges()
    })
  },
)

onBeforeUnmount(() => {
  gone = true
  const leaving = map
  map = undefined
  if (!leaving) return
  // Leaflet's zoom-end timer (250 ms) outlives stop(): remove the map once it has run.
  leaving.stop()
  setTimeout(() => leaving.remove(), 400)
})
</script>

<template>
  <div
    ref="root"
    class="noise-map"
    role="region"
    aria-label="Map of aircraft noise around Brussels Airport"
  />
</template>

<style scoped>
.noise-map {
  width: 100%;
  height: 100%;
  min-height: 0;
  /* Leaflet's panes go up to z-index 1000: keep them inside the map, under the overlay. */
  isolation: isolate;
  background: var(--color-bg);
  font-family: var(--font-sans);
}
.noise-map :deep(.noise-map__field) {
  image-rendering: auto;
}
.noise-map :deep(.noise-map__plane-icon),
.noise-map :deep(.noise-map__airport-icon) {
  background: none;
  border: 0;
}
.noise-map :deep(.noise-map__plane) {
  display: block;
  width: 100%;
  height: 100%;
  background: var(--color-aircraft);
  clip-path: polygon(50% 0, 90% 100%, 50% 78%, 10% 100%);
}
.noise-map :deep(.noise-map__plane--ground) {
  opacity: 0.6;
}
.noise-map :deep(.noise-map__plane--still) {
  clip-path: circle(30%);
}
.noise-map :deep(.noise-map__airport) {
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  border: 1.5px solid var(--color-airport);
  border-radius: var(--radius-sm);
  background: var(--color-bg);
  color: var(--color-airport);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  font-weight: var(--weight-heading);
}
.noise-map :deep(.leaflet-bar),
.noise-map :deep(.leaflet-bar a) {
  border-color: var(--color-border);
  background: var(--color-surface);
  color: var(--color-text);
}
.noise-map :deep(.leaflet-bar a:hover),
.noise-map :deep(.leaflet-bar a:focus-visible) {
  background: var(--color-bg);
  color: var(--color-primary-text);
}
.noise-map :deep(.leaflet-bar a:focus-visible) {
  outline: 2px solid var(--color-focus-ring);
}
.noise-map :deep(.leaflet-control-attribution) {
  background: color-mix(in oklab, var(--color-bg) 80%, transparent);
  color: var(--color-text-muted);
}
.noise-map :deep(.leaflet-control-attribution a) {
  color: var(--color-text);
}
.noise-map :deep(.leaflet-tooltip) {
  border-color: var(--color-border);
  background: var(--color-surface);
  color: var(--color-text);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  box-shadow: var(--shadow-md);
}
.noise-map :deep(.leaflet-tooltip-top::before) {
  border-top-color: var(--color-surface);
}
</style>
