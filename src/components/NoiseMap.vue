<script setup lang="ts">
/**
 * COMPONENT (layer 2) — the Leaflet map: Esri gray canvas tiles (dark or light with the theme),
 * labels above the data, the dashed reference edges, the relative noise field painted from a
 * density grid, the aircraft marks and the airport. Pure: props in, `tileerror` out.
 * The field's colors are the --color-noise-* tokens, read from the page, so they follow the theme.
 * Board: src/design-system/cases/components/NoiseMap.ts.
 */
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import type { DensityGrid } from '@/domain/noiseField'
import { rampLevel } from '@/domain/noiseField'

export interface MapMark {
  id: string
  lat: number
  lon: number
  label: string
  onGround: boolean
}

export interface MapArea {
  id: string
  name: string
  /** GeoJSON order: [lon, lat]. */
  ring: readonly (readonly [number, number])[]
}

export type MapTheme = 'light' | 'dark'

const props = withDefaults(
  defineProps<{
    center: { lat: number; lon: number }
    zoom: number
    /** The subject's mark (the airport). */
    siteLabel: string
    marks?: readonly MapMark[]
    areas?: readonly MapArea[]
    field?: DensityGrid | null
    theme?: MapTheme
  }>(),
  { marks: () => [], areas: () => [], field: null, theme: 'dark' },
)

const emit = defineEmits<{ tileerror: [] }>()

const TILES = {
  dark: {
    base: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    labels:
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
  },
  light: {
    base: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    labels:
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
  },
} as const
const ATTRIBUTION =
  'Tiles &copy; Esri &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors'

const host = ref<HTMLDivElement>()
const map = shallowRef<L.Map>()
let tiles: L.TileLayer[] = []
let areasLayer: L.LayerGroup | undefined
let marksLayer: L.LayerGroup | undefined
let fieldLayer: L.ImageOverlay | undefined
let removed = false

/** A token's color as the page resolves it (e.g. `--color-noise-strong`). */
function token(name: string): string {
  return host.value ? getComputedStyle(host.value).getPropertyValue(name).trim() : ''
}

function drawTiles() {
  const m = map.value
  if (!m) return
  for (const layer of tiles) layer.remove()
  const set = TILES[props.theme]
  tiles = [
    L.tileLayer(set.base, { attribution: ATTRIBUTION, maxZoom: 16 }),
    L.tileLayer(set.labels, { pane: 'labels', maxZoom: 16 }),
  ]
  for (const layer of tiles) {
    layer.on('tileerror', () => emit('tileerror'))
    layer.addTo(m)
  }
}

function drawAreas() {
  const m = map.value
  if (!m) return
  areasLayer?.remove()
  const color = token('--color-reference-edge')
  areasLayer = L.layerGroup(
    props.areas.map((area) =>
      L.polygon(
        area.ring.map(([lon, lat]) => [lat, lon] as [number, number]),
        { color, weight: 1.5, opacity: 0.55, dashArray: '4 6', fill: false, interactive: false },
      ),
    ),
  ).addTo(m)
}

function drawMarks() {
  const m = map.value
  if (!m) return
  marksLayer?.remove()
  const color = token('--color-aircraft')
  const site = L.circleMarker([props.center.lat, props.center.lon], {
    radius: 6,
    color: token('--color-sign-text'),
    weight: 2,
    fillColor: token('--color-sign-bg'),
    fillOpacity: 1,
  }).bindTooltip(props.siteLabel, {
    permanent: true,
    direction: 'right',
    className: 'noise-map__site',
  })
  marksLayer = L.layerGroup([
    site,
    ...props.marks.map((mark) =>
      L.circleMarker([mark.lat, mark.lon], {
        radius: mark.onGround ? 2.5 : 3.5,
        color,
        weight: 1,
        fillColor: color,
        fillOpacity: mark.onGround ? 0.5 : 0.9,
      }).bindTooltip(mark.label, { direction: 'top' }),
    ),
  ]).addTo(m)
}

/** Paints the grid on a small canvas (the browser smooths it when Leaflet scales it up). */
function paintField(grid: DensityGrid): string {
  if (!host.value) return ''
  const canvas = host.value.ownerDocument.createElement('canvas')
  canvas.width = grid.cols
  canvas.height = grid.rows
  const context = canvas.getContext('2d')
  if (!context) return ''
  const faint = token('--color-noise-faint')
  const strong = token('--color-noise-strong')
  for (let row = 0; row < grid.rows; row++) {
    for (let col = 0; col < grid.cols; col++) {
      const level = rampLevel(grid.values[row * grid.cols + col] ?? 0)
      if (level < 0.04) continue
      // Pale amber where the field fades, dark red where it is strong.
      context.globalAlpha = Math.min(0.75, level * 1.1)
      context.fillStyle = faint
      context.fillRect(col, row, 1, 1)
      context.globalAlpha = level ** 1.6 * 0.95
      context.fillStyle = strong
      context.fillRect(col, row, 1, 1)
    }
  }
  return canvas.toDataURL()
}

function drawField() {
  const m = map.value
  if (!m) return
  fieldLayer?.remove()
  fieldLayer = undefined
  const grid = props.field
  if (!grid) return
  const url = paintField(grid)
  if (!url) return
  const { south, west, north, east } = grid.bounds
  fieldLayer = L.imageOverlay(
    url,
    [
      [south, west],
      [north, east],
    ],
    { pane: 'field', interactive: false, className: 'noise-map__field' },
  ).addTo(m)
}

onMounted(() => {
  if (!host.value) return
  const m = L.map(host.value, {
    center: [props.center.lat, props.center.lon],
    zoom: props.zoom,
    minZoom: 8,
    maxZoom: 16,
    zoomControl: true,
  })
  m.createPane('field')
  m.getPane('field')!.style.zIndex = '350'
  m.createPane('labels')
  m.getPane('labels')!.style.zIndex = '650'
  m.getPane('labels')!.style.pointerEvents = 'none'
  map.value = m
  drawTiles()
  drawAreas()
  drawField()
  drawMarks()
})

watch(
  () => props.theme,
  () => {
    if (removed) return
    drawTiles()
    // Token colors change with the theme: repaint once the new theme is on the page.
    requestAnimationFrame(() => {
      if (removed) return
      drawAreas()
      drawField()
      drawMarks()
    })
  },
)
watch(
  () => props.field,
  () => !removed && drawField(),
)
watch(
  () => props.marks,
  () => !removed && drawMarks(),
)
watch(
  () => props.areas,
  () => !removed && drawAreas(),
)

onBeforeUnmount(() => {
  removed = true
  const m = map.value
  if (!m) return
  // Leaflet's zoom-end timer (250 ms) fires after remove() if a zoom is running: let it run.
  m.stop()
  m.off()
  setTimeout(() => m.remove(), 400)
})
</script>

<template>
  <div
    ref="host"
    class="noise-map"
    role="region"
    aria-label="Map of aircraft noise around Brussels Airport"
  />
</template>

<style scoped>
.noise-map {
  /* Leaflet's panes (z-index 400+) stay inside the map, under the page's overlays. */
  isolation: isolate;
  width: 100%;
  height: 100%;
  min-height: 240px;
  background: var(--color-bg);
}
.noise-map :deep(.leaflet-container) {
  font-family: var(--font-sans);
  background: var(--color-bg);
}
.noise-map :deep(.noise-map__field) {
  image-rendering: auto;
}
.noise-map :deep(.leaflet-bar) {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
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
  color: var(--color-text);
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
.noise-map :deep(.leaflet-tooltip) {
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: var(--text-xs);
  box-shadow: var(--shadow-sm);
}
.noise-map :deep(.leaflet-tooltip::before) {
  display: none;
}
.noise-map :deep(.noise-map__site) {
  border-color: var(--color-sign-text);
  background: var(--color-sign-bg);
  color: var(--color-sign-text);
  font-family: var(--font-mono);
  font-weight: var(--weight-heading);
}
</style>
