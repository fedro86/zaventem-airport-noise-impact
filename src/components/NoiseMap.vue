<script setup lang="ts">
/**
 * COMPONENT (layer 2) — the Leaflet map: Esri's dark gray canvas, the reference edges as faint
 * dashed lines, the noise field as a smooth raster, and the aircraft as small arrows along
 * their track. Props in, nothing out: the view computes the field (domain/noiseField.ts) from
 * whichever traffic it has, live or sample.
 * The field's colours are the theme's tokens (--color-noise-faint → --color-noise-strong),
 * read from the map's own box, so the raster follows the design system.
 * Board: src/design-system/cases/components/NoiseMap.ts.
 */
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { Aircraft } from '@/domain/aircraft'
import type { LatLon, ReferenceArea } from '@/domain/airport'
import { fieldIntensity, parseHex, rampColor, type DensityField } from '@/domain/noiseField'

const props = withDefaults(
  defineProps<{
    center: LatLon
    zoom: number
    field: DensityField | null
    aircraft?: readonly Aircraft[]
    references?: readonly ReferenceArea[]
    /** Accessible name of the map region. */
    label?: string
  }>(),
  { aircraft: () => [], references: () => [], label: 'Noise map' },
)

const TILES =
  'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}'
const ATTRIBUTION = 'Tiles &copy; Esri, HERE, Garmin, &copy; OpenStreetMap contributors'

const el = ref<HTMLDivElement>()
const map = shallowRef<L.Map>()
let fieldLayer: L.ImageOverlay | undefined
let edgesLayer: L.LayerGroup | undefined
let planesLayer: L.LayerGroup | undefined
let resize: ResizeObserver | undefined

function token(name: string): string {
  return el.value ? getComputedStyle(el.value).getPropertyValue(name).trim() : ''
}

/** The field as a PNG data URL, one pixel per cell; empty when nothing would show. */
function fieldImage(field: DensityField): string | null {
  const faint = parseHex(token('--color-noise-faint'))
  const strong = parseHex(token('--color-noise-strong'))
  if (!faint || !strong || !el.value) return null
  const canvas = el.value.ownerDocument.createElement('canvas')
  canvas.width = field.cols
  canvas.height = field.rows
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const image = ctx.createImageData(field.cols, field.rows)
  let visible = false
  field.values.forEach((value, i) => {
    const rgba = rampColor(fieldIntensity(value), faint, strong)
    if (rgba[3] > 0) visible = true
    image.data.set(rgba, i * 4)
  })
  if (!visible) return null
  ctx.putImageData(image, 0, 0)
  return canvas.toDataURL()
}

function drawField() {
  if (!map.value) return
  fieldLayer?.remove()
  fieldLayer = undefined
  const field = props.field
  if (!field) return
  const url = fieldImage(field)
  if (!url) return
  const { south, west, north, east } = field.window
  fieldLayer = L.imageOverlay(
    url,
    [
      [south, west],
      [north, east],
    ],
    { interactive: false, className: 'noise-map__field' },
  ).addTo(map.value)
}

function drawEdges() {
  if (!map.value) return
  edgesLayer?.remove()
  const color = token('--color-map-edge')
  edgesLayer = L.layerGroup(
    props.references.map((area) =>
      L.polygon(area.ring, {
        color,
        weight: 1.2,
        opacity: 0.55,
        dashArray: '4 6',
        fill: false,
        interactive: false,
      }),
    ),
  ).addTo(map.value)
}

/** A small arrow pointing along the track (a dot when the track is unknown). */
function planeIcon(a: Aircraft) {
  const shape =
    a.trackDeg === null
      ? '<circle cx="8" cy="8" r="3" />'
      : `<path transform="rotate(${Math.round(a.trackDeg)} 8 8)" d="M8 2 L12 13 L8 10.5 L4 13 Z" />`
  return L.divIcon({
    className: a.onGround ? 'noise-map__plane noise-map__plane--ground' : 'noise-map__plane',
    html: `<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">${shape}</svg>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  })
}

function describe(a: Aircraft): string {
  const name = a.callsign ?? a.icao24
  if (a.onGround) return `${name} · on the ground`
  return a.altitudeM === null ? name : `${name} · ${Math.round(a.altitudeM).toLocaleString('en')} m`
}

function drawPlanes() {
  if (!map.value) return
  planesLayer?.remove()
  planesLayer = L.layerGroup(
    props.aircraft.map((a) =>
      L.marker([a.lat, a.lon], { icon: planeIcon(a), keyboard: false }).bindTooltip(describe(a), {
        direction: 'top',
        offset: [0, -6],
      }),
    ),
  ).addTo(map.value)
}

onMounted(() => {
  if (!el.value) return
  map.value = L.map(el.value, {
    center: [props.center.lat, props.center.lon],
    zoom: props.zoom,
    minZoom: 8,
    maxZoom: 16,
    zoomControl: true,
  })
  L.tileLayer(TILES, { attribution: ATTRIBUTION, maxZoom: 16 }).addTo(map.value)
  drawEdges()
  drawField()
  drawPlanes()
  resize = new ResizeObserver(() => map.value?.invalidateSize())
  resize.observe(el.value)
})

watch(() => props.field, drawField)
watch(() => props.aircraft, drawPlanes)
watch(() => props.references, drawEdges)

onBeforeUnmount(() => {
  resize?.disconnect()
  const current = map.value
  if (!current) return
  // Leaflet 1.9 ends a zoom animation on a timer that outlives remove(), then reads the removed
  // panes and throws: mark the animation over first, so that timer returns early.
  current.stop()
  ;(current as unknown as { _animatingZoom: boolean })._animatingZoom = false
  current.remove()
})
</script>

<template>
  <div ref="el" class="noise-map" role="region" :aria-label="label" />
</template>

<style scoped>
/* Its own stacking context: Leaflet's panes (z-index 400+) stay under the layout's overlay. */
.noise-map {
  position: relative;
  z-index: var(--z-base);
  isolation: isolate;
  width: 100%;
  height: 100%;
  min-height: 16rem;
  background: var(--color-map-bg);
  font-family: var(--font-sans);
}
.noise-map :deep(.noise-map__field) {
  image-rendering: auto;
}
.noise-map :deep(.noise-map__plane svg) {
  display: block;
  fill: var(--color-map-aircraft);
  stroke: var(--color-map-bg);
  stroke-width: 1;
}
.noise-map :deep(.noise-map__plane--ground svg) {
  fill: var(--color-map-edge);
}
/* Leaflet's controls in the system's tokens, not white boxes on a dark map. */
.noise-map :deep(.leaflet-bar) {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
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
  color: var(--color-text);
}
.noise-map :deep(.leaflet-bar a.leaflet-disabled) {
  color: var(--color-text-muted);
}
.noise-map :deep(.leaflet-control-attribution) {
  background: var(--color-bg);
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
.noise-map :deep(.leaflet-control-attribution a) {
  color: var(--color-text);
}
.noise-map :deep(.leaflet-tooltip) {
  border-color: var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  color: var(--color-text);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
}
.noise-map :deep(.leaflet-tooltip-top::before) {
  border-top-color: var(--color-border);
}
.noise-map :deep(.leaflet-container a.leaflet-popup-close-button) {
  color: var(--color-text-muted);
}
</style>
