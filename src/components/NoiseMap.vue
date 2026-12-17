<script setup lang="ts">
/**
 * COMPONENT (layer 2) — the Leaflet map: Esri dark gray canvas with its labels above the data,
 * the airport, faint dashed reference edges, the noise field as an image over its window, and
 * the aircraft as small arrows along their track. Props in, `tileerror` out: the view shows a
 * notice, and the field and aircraft keep working without tiles.
 * The field's colors are read from the theme tokens (--color-noise-faint/-mid/-strong).
 * Board: src/design-system/cases/components/NoiseMap.ts.
 */
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import type { LatLon } from '@/domain/airport'
import type { Aircraft } from '@/domain/aircraft'
import { fieldLevel, type NoiseField } from '@/domain/noise'

export interface MapOutline {
  name: string
  points: LatLon[]
}

const props = withDefaults(
  defineProps<{
    center: LatLon
    zoom: number
    airportName: string
    field?: NoiseField | null
    aircraft?: Aircraft[]
    outlines?: MapOutline[]
    /** Draw no tiles (the board's offline cases); the data layers still draw. */
    tiles?: boolean
  }>(),
  { field: null, aircraft: () => [], outlines: () => [], tiles: true },
)

const emit = defineEmits<{ tileerror: [] }>()

const BASE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}'
const LABELS_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}'
const ATTRIBUTION = 'Tiles &copy; Esri, HERE, Garmin, &copy; OpenStreetMap contributors'

const host = ref<HTMLDivElement>()
const map = shallowRef<L.Map>()
let fieldLayer: L.ImageOverlay | undefined
const aircraftLayer = L.layerGroup()
let removed = false

type Rgb = [number, number, number]

function rgb(color: string, fallback: Rgb): Rgb {
  const hex = color.trim().match(/^#([0-9a-f]{6})$/i)?.[1]
  if (!hex) return fallback
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb
}

/** The ramp from the theme: faint -> mid -> strong. */
function ramp(): [Rgb, Rgb, Rgb] {
  const style = getComputedStyle(host.value!)
  return [
    rgb(style.getPropertyValue('--color-noise-faint'), [252, 195, 152]),
    rgb(style.getPropertyValue('--color-noise-mid'), [217, 119, 6]),
    rgb(style.getPropertyValue('--color-noise-strong'), [159, 0, 12]),
  ]
}

const mix = (a: Rgb, b: Rgb, t: number): Rgb =>
  [0, 1, 2].map((i) => Math.round(a[i]! + (b[i]! - a[i]!) * t)) as Rgb

/** Paints the field into a data URL, one pixel per cell (the browser smooths the scaling). */
function paint(field: NoiseField): string | null {
  const canvas = host.value!.ownerDocument.createElement('canvas')
  canvas.width = field.cols
  canvas.height = field.rows
  const context = canvas.getContext('2d')
  if (!context) return null
  const image = context.createImageData(field.cols, field.rows)
  const [faint, mid, strong] = ramp()
  field.values.forEach((value, i) => {
    const level = fieldLevel(value)
    if (level === 0) return
    const color = level < 0.5 ? mix(faint, mid, level * 2) : mix(mid, strong, level * 2 - 1)
    // Fades in from fully transparent, so the field has no edge.
    image.data.set([...color, Math.round(255 * 0.85 * Math.min(1, level * 2.5))], i * 4)
  })
  context.putImageData(image, 0, 0)
  return canvas.toDataURL()
}

function drawField() {
  if (!map.value) return
  fieldLayer?.remove()
  fieldLayer = undefined
  const field = props.field
  if (!field) return
  const url = paint(field)
  if (!url) return
  const { south, west, north, east } = field.window
  fieldLayer = L.imageOverlay(
    url,
    [
      [south, west],
      [north, east],
    ],
    { className: 'noise-map__field', interactive: false },
  ).addTo(map.value)
}

function drawAircraft() {
  aircraftLayer.clearLayers()
  for (const plane of props.aircraft) {
    const icon = L.divIcon({
      className: plane.onGround ? 'noise-map__plane is-ground' : 'noise-map__plane',
      html: `<svg viewBox="-8 -8 16 16" style="transform: rotate(${plane.trackDeg ?? 0}deg)"><path d="M0 -7 L5 6 L0 3 L-5 6 Z"/></svg>`,
      iconSize: [16, 16],
      iconAnchor: [8, 8],
    })
    const altitude = plane.onGround
      ? 'on the ground'
      : plane.altitudeFt === null
        ? 'altitude unknown'
        : `${plane.altitudeFt.toLocaleString('en-GB')} ft`
    L.marker(plane.position, { icon, keyboard: false })
      .bindTooltip(`${plane.callsign ?? plane.icao24} · ${altitude}`, { direction: 'top' })
      .addTo(aircraftLayer)
  }
}

onMounted(() => {
  const created = L.map(host.value!, {
    center: props.center,
    zoom: props.zoom,
    minZoom: 8,
    maxZoom: 16,
    zoomControl: true,
    attributionControl: true,
  })
  created.attributionControl.setPrefix(false)
  created.createPane('labels')
  created.getPane('labels')!.style.zIndex = '650'
  created.getPane('labels')!.style.pointerEvents = 'none'
  if (props.tiles) {
    const onError = () => {
      if (!removed) emit('tileerror')
    }
    L.tileLayer(BASE_URL, { attribution: ATTRIBUTION, maxZoom: 16 })
      .on('tileerror', onError)
      .addTo(created)
    L.tileLayer(LABELS_URL, { pane: 'labels', maxZoom: 16 }).on('tileerror', onError).addTo(created)
  }
  for (const outline of props.outlines) {
    L.polygon(outline.points, {
      className: 'noise-map__edge',
      fill: false,
      interactive: false,
    }).addTo(created)
  }
  L.marker(props.center, {
    icon: L.divIcon({ className: 'noise-map__airport', iconSize: [14, 14], iconAnchor: [7, 7] }),
    keyboard: false,
    title: props.airportName,
  })
    .bindTooltip(props.airportName, {
      permanent: true,
      direction: 'right',
      className: 'noise-map__airport-label',
    })
    .addTo(created)
  aircraftLayer.addTo(created)
  map.value = created
  drawField()
  drawAircraft()
})

watch(() => props.field, drawField)
watch(() => props.aircraft, drawAircraft)

onBeforeUnmount(() => {
  removed = true
  const current = map.value
  if (!current) return
  current.stop()
  // Leaflet's zoom-end timer (250 ms) fires after remove() and crashes: remove once it has run.
  setTimeout(() => current.remove(), 400)
})
</script>

<template>
  <div
    ref="host"
    class="noise-map"
    role="region"
    aria-label="Map of the noise field around Brussels Airport"
  />
</template>

<style scoped>
.noise-map {
  width: 100%;
  height: 100%;
  /* A box with no height of its own (a board case) still shows the map. */
  min-height: var(--size-canvas-mobile);
  background: var(--color-shade);
  font-family: var(--font-sans);
}
.noise-map :deep(.noise-map__field) {
  image-rendering: auto;
}
.noise-map :deep(.noise-map__edge) {
  stroke: var(--color-map-edge);
  stroke-width: 1.5;
  stroke-dasharray: 6 6;
  stroke-opacity: 0.55;
}
.noise-map :deep(.noise-map__plane) {
  background: none;
  border: 0;
}
.noise-map :deep(.noise-map__plane svg) {
  display: block;
  width: 100%;
  height: 100%;
  fill: var(--color-map-aircraft);
  stroke: var(--color-shade);
  stroke-width: 1;
}
.noise-map :deep(.noise-map__plane.is-ground svg) {
  opacity: 0.5;
}
.noise-map :deep(.noise-map__airport) {
  border: 2px solid var(--color-map-aircraft);
  border-radius: var(--radius-full);
  background: var(--color-noise-strong);
}
.noise-map :deep(.leaflet-tooltip) {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  color: var(--color-text);
  font-family: var(--font-sans);
  font-size: var(--text-xs);
}
.noise-map :deep(.leaflet-tooltip-top::before) {
  border-top-color: var(--color-border);
}
.noise-map :deep(.leaflet-tooltip-right::before) {
  border-right-color: var(--color-border);
}
.noise-map :deep(.noise-map__airport-label) {
  font-weight: var(--weight-heading);
}
.noise-map :deep(.leaflet-bar) {
  border: 1px solid var(--color-border);
  box-shadow: var(--shadow-sm);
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
.noise-map :deep(.leaflet-bar a.leaflet-disabled) {
  color: var(--color-text-muted);
}
.noise-map :deep(.leaflet-control-attribution) {
  background: color-mix(in oklab, var(--color-surface) 80%, transparent);
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
.noise-map :deep(.leaflet-control-attribution a) {
  color: var(--color-text);
}
</style>
