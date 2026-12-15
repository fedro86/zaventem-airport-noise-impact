<script setup lang="ts">
/**
 * COMPONENT (layer 2) — pure: props + emit only.
 * Interactive Leaflet map on Esri Dark Gray Canvas centred on Brussels Airport (EBBR),
 * rendering:
 * - Faint dashed GeoJSON reference edges (Brussels-Capital Region & Flemish airport belt)
 * - EBBR runway centerlines (highlighting the active wind-only runway group)
 * - Gaussian kernel density field canvas overlay (same path for sample & live aircraft)
 * - Aircraft tracks & directional markers
 *
 * Showcased in src/design-system/tabs/ComponentsTab.vue.
 */
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import L from 'leaflet'
import { EBBR_CENTER, EBBR_RUNWAYS, REFERENCE_BOUNDARIES } from '@/domain/boundaries'
import {
  buildNoiseKernelSamples,
  evaluateGaussianField,
  sampleNoiseRamp,
  type ProjectedKernelPoint,
} from '@/domain/noiseKernel'
import { estimateAircraftNoise } from '@/domain/noiseTable'
import { metersToFeet, msToKnots } from '@/domain/units'
import type { AircraftState, RunwayGroup } from '@/domain/types'

export type NoiseMapVariant = 'default' | 'preview'

const props = withDefaults(
  defineProps<{
    aircraft: AircraftState[]
    activeRunwayGroup?: RunwayGroup | null
    selectedIcao24?: string | null
    variant?: NoiseMapVariant
  }>(),
  {
    activeRunwayGroup: null,
    selectedIcao24: null,
    variant: 'default',
  },
)

const emit = defineEmits<{
  selectAircraft: [icao24: string | null]
}>()

const containerRef = ref<HTMLElement | null>(null)

const ESRI_DARK_BASE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}'
const ESRI_DARK_LABELS_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}'
const ESRI_ATTRIBUTION = 'Tiles &copy; Esri &mdash; Esri, HERE, Garmin, OpenStreetMap contributors'

let map: L.Map | null = null
let runwayLayer: L.LayerGroup | null = null
let aircraftLayer: L.LayerGroup | null = null
let kernelLayer: NoiseKernelLayer | null = null
let resizeObserver: ResizeObserver | null = null

/**
 * Custom Leaflet canvas layer rendering the 2D Gaussian kernel density field.
 * Uses L.DomUtil.create so the component stays pure (no direct `document` reference).
 */
class NoiseKernelLayer extends L.Layer {
  private canvas: HTMLCanvasElement | null = null
  private offscreen: HTMLCanvasElement | null = null
  private samples: ReturnType<typeof buildNoiseKernelSamples> = []

  setAircraft(list: AircraftState[]) {
    this.samples = buildNoiseKernelSamples(list)
    this.redraw()
  }

  override onAdd(targetMap: L.Map): this {
    const pane = targetMap.getPane('overlayPane')
    if (!pane) return this

    this.canvas = L.DomUtil.create('canvas', 'noise-map__kernel-canvas', pane)
    this.offscreen = L.DomUtil.create('canvas', 'noise-map__kernel-offscreen')
    targetMap.on('moveend zoomend resize viewreset', this.redraw, this)
    this.redraw()
    return this
  }

  override onRemove(targetMap: L.Map): this {
    targetMap.off('moveend zoomend resize viewreset', this.redraw, this)
    if (this.canvas) {
      L.DomUtil.remove(this.canvas)
      this.canvas = null
    }
    this.offscreen = null
    return this
  }

  redraw = () => {
    const targetMap = this._map
    if (!targetMap || !this.canvas || !this.offscreen) return

    const size = targetMap.getSize()
    if (size.x <= 0 || size.y <= 0) return

    const topLeft = targetMap.containerPointToLayerPoint([0, 0])
    L.DomUtil.setPosition(this.canvas, topLeft)
    this.canvas.width = size.x
    this.canvas.height = size.y

    const ctx = this.canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, size.x, size.y)

    if (!this.samples.length) return

    // Evaluate on a 4px coarse grid for smooth real-time rendering even during pan/zoom
    const step = 4
    const gridW = Math.max(1, Math.ceil(size.x / step))
    const gridH = Math.max(1, Math.ceil(size.y / step))

    const zoom = targetMap.getZoom()
    // Keep physical Gaussian spread roughly ~1.8 km across zoom levels
    const sigmaPx = Math.max(3.5, Math.min(28, (22 * 2 ** (zoom - 11)) / step))

    const projected: ProjectedKernelPoint[] = []
    const margin = sigmaPx * 3.5
    for (const s of this.samples) {
      const pt = targetMap.latLngToContainerPoint([s.lat, s.lon])
      const gx = pt.x / step
      const gy = pt.y / step
      if (gx < -margin || gx > gridW + margin || gy < -margin || gy > gridH + margin) continue
      projected.push({ x: gx, y: gy, weight: s.weight })
    }

    if (!projected.length) return

    const field = evaluateGaussianField(projected, gridW, gridH, sigmaPx)

    this.offscreen.width = gridW
    this.offscreen.height = gridH
    const offCtx = this.offscreen.getContext('2d')
    if (!offCtx) return

    const img = offCtx.createImageData(gridW, gridH)
    const data = img.data
    for (let i = 0; i < field.length; i++) {
      const [r, g, b, a] = sampleNoiseRamp(field[i]!)
      const offset = i * 4
      data[offset] = r
      data[offset + 1] = g
      data[offset + 2] = b
      data[offset + 3] = a
    }
    offCtx.putImageData(img, 0, 0)

    ctx.imageSmoothingEnabled = true
    ctx.drawImage(this.offscreen, 0, 0, size.x, size.y)
  }
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function renderRunways() {
  if (!runwayLayer) return
  runwayLayer.clearLayers()

  for (const rwy of EBBR_RUNWAYS) {
    const active = props.activeRunwayGroup !== null && rwy.groups.includes(props.activeRunwayGroup)
    const line = L.polyline(rwy.coordinates, {
      className: active ? 'noise-map__runway noise-map__runway--active' : 'noise-map__runway',
      interactive: true,
    })
    line.bindTooltip(`EBBR RWY ${rwy.label}`, { sticky: true, className: 'noise-map__tooltip' })
    line.addTo(runwayLayer)
  }

  const airportMarker = L.marker([EBBR_CENTER.lat, EBBR_CENTER.lon], {
    interactive: false,
    icon: L.divIcon({
      className: 'noise-map__ebbr-badge',
      html: '<span>EBBR</span>',
      iconSize: [44, 18],
      iconAnchor: [22, -6],
    }),
  })
  airportMarker.addTo(runwayLayer)
}

function renderAircraft() {
  if (!aircraftLayer) return
  aircraftLayer.clearLayers()

  for (const ac of props.aircraft) {
    const noise = estimateAircraftNoise({ typeCode: ac.typeCode, category: ac.category })
    const isSelected = props.selectedIcao24 === ac.icao24

    if (ac.track.length > 1) {
      const trackCoords = ac.track.map((pt): [number, number] => [pt.lat, pt.lon])
      L.polyline(trackCoords, {
        className: isSelected ? 'noise-map__track noise-map__track--selected' : 'noise-map__track',
        interactive: false,
      }).addTo(aircraftLayer)
    }

    const heading = ac.trueTrackDeg ?? 0
    const icon = L.divIcon({
      className: isSelected
        ? 'noise-map__aircraft noise-map__aircraft--selected'
        : 'noise-map__aircraft',
      html: `<svg viewBox="0 0 24 24" width="18" height="18" style="transform: rotate(${Math.round(heading)}deg)" aria-hidden="true"><path d="M12 2L15 11L21 14V16L15 14.5L15 19.5L17.5 21V22.5L12 21L6.5 22.5V21L9 19.5L9 14.5L3 16V14L9 11L12 2Z"/></svg>`,
      iconSize: [20, 20],
      iconAnchor: [10, 10],
    })

    const altStr =
      ac.onGround || ac.altitudeM === null
        ? ac.onGround
          ? 'Ground'
          : 'Alt n/a'
        : `${Math.round(metersToFeet(ac.altitudeM)).toLocaleString('en-US')} ft`
    const spdStr =
      ac.velocityMs !== null ? `${Math.round(msToKnots(ac.velocityMs))} kt` : 'Speed n/a'
    const tooltipHtml = [
      `<strong>${escapeHtml(ac.callsign)}</strong>`,
      `${escapeHtml(noise.matchedKey)} · ~${noise.dbA} dB(A) est.`,
      `${altStr} · ${spdStr}`,
    ].join('<br>')

    const marker = L.marker([ac.lat, ac.lon], { icon })
    marker.bindTooltip(tooltipHtml, {
      direction: 'top',
      offset: [0, -10],
      className: 'noise-map__tooltip',
    })
    marker.on('click', (event) => {
      L.DomEvent.stopPropagation(event)
      emit('selectAircraft', ac.icao24)
    })
    marker.addTo(aircraftLayer)
  }
}

onMounted(() => {
  const el = containerRef.value
  if (!el) return

  map = L.map(el, {
    center: [EBBR_CENTER.lat, EBBR_CENTER.lon],
    zoom: props.variant === 'preview' ? 10 : 11,
    minZoom: 9,
    maxZoom: 15,
    zoomControl: true,
    preferCanvas: false,
  })

  // Esri Dark Gray Canvas base + subtle dark-friendly reference labels
  L.tileLayer(ESRI_DARK_BASE_URL, {
    attribution: ESRI_ATTRIBUTION,
    maxZoom: 16,
  }).addTo(map)

  L.tileLayer(ESRI_DARK_LABELS_URL, {
    maxZoom: 16,
    opacity: 0.72,
  }).addTo(map)

  // Faint dashed reference boundaries (context only, not noise contours)
  L.geoJSON(REFERENCE_BOUNDARIES, {
    style: (feature) => {
      const id = feature?.properties?.id
      return {
        className:
          id === 'brussels-capital'
            ? 'noise-map__boundary noise-map__boundary--brussels'
            : 'noise-map__boundary noise-map__boundary--belt',
        weight: 1.5,
        dashArray: id === 'brussels-capital' ? '5 4' : '3 5',
        fillOpacity: id === 'brussels-capital' ? 0.04 : 0.02,
      }
    },
    onEachFeature: (feature, layer) => {
      const name = feature.properties?.name ?? 'Reference area'
      const subtitle = feature.properties?.subtitle ?? ''
      layer.bindTooltip(`<strong>${escapeHtml(name)}</strong><br>${escapeHtml(subtitle)}`, {
        sticky: true,
        className: 'noise-map__tooltip',
      })
    },
  }).addTo(map)

  kernelLayer = new NoiseKernelLayer()
  kernelLayer.addTo(map)

  runwayLayer = L.layerGroup().addTo(map)
  aircraftLayer = L.layerGroup().addTo(map)

  map.on('click', () => emit('selectAircraft', null))

  renderRunways()
  kernelLayer.setAircraft(props.aircraft)
  renderAircraft()

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      map?.invalidateSize({ animate: false })
      kernelLayer?.redraw()
    })
    resizeObserver.observe(el)
  }
})

watch(
  () => props.aircraft,
  (next) => {
    kernelLayer?.setAircraft(next)
    renderAircraft()
  },
  { deep: false },
)

watch(
  () => props.selectedIcao24,
  () => {
    renderAircraft()
  },
)

watch(
  () => props.activeRunwayGroup,
  () => {
    renderRunways()
  },
)

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  resizeObserver = null
  map?.remove()
  map = null
  runwayLayer = null
  aircraftLayer = null
  kernelLayer = null
})
</script>

<template>
  <div
    ref="containerRef"
    class="noise-map"
    :class="`noise-map--${variant}`"
    role="region"
    aria-label="Brussels Airport aircraft noise density map"
  />
</template>

<style scoped>
.noise-map {
  position: relative;
  z-index: var(--z-base);
  isolation: isolate;
  width: 100%;
  height: 100%;
  min-height: 260px;
  background: var(--color-nav-bg);
}
.noise-map--preview {
  height: 300px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  overflow: hidden;
}

/* Kernel canvas stays transparent to pointer events so map drag/zoom is uninterrupted */
.noise-map :deep(.noise-map__kernel-canvas) {
  pointer-events: none;
}

/* Faint dashed reference edges (context only) */
.noise-map :deep(.noise-map__boundary--brussels) {
  stroke: var(--color-boundary-brussels);
  fill: var(--color-boundary-brussels);
  stroke-opacity: 0.55;
}
.noise-map :deep(.noise-map__boundary--belt) {
  stroke: var(--color-boundary-belt);
  fill: var(--color-boundary-belt);
  stroke-opacity: 0.45;
}

/* EBBR runway centerlines */
.noise-map :deep(.noise-map__runway) {
  stroke: var(--color-runway);
  stroke-width: 3;
  stroke-opacity: 0.8;
  stroke-linecap: round;
}
.noise-map :deep(.noise-map__runway--active) {
  stroke: var(--color-runway-active);
  stroke-width: 4;
  stroke-opacity: 0.95;
}
.noise-map :deep(.noise-map__ebbr-badge) {
  display: grid;
  place-items: center;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-bg);
  color: var(--color-text);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  font-weight: var(--weight-bold);
}

/* Aircraft tracks & markers */
.noise-map :deep(.noise-map__track) {
  stroke: var(--color-noise-low);
  stroke-width: 1.5;
  stroke-opacity: 0.55;
  stroke-dasharray: 3 3;
}
.noise-map :deep(.noise-map__track--selected) {
  stroke: var(--color-primary);
  stroke-width: 2.5;
  stroke-opacity: 0.95;
  stroke-dasharray: none;
}
.noise-map :deep(.noise-map__aircraft) {
  display: grid;
  place-items: center;
  color: var(--color-text);
}
.noise-map :deep(.noise-map__aircraft svg) {
  fill: var(--color-noise-low);
  stroke: var(--color-shade);
  stroke-width: 1.2;
}
.noise-map :deep(.noise-map__aircraft--selected svg) {
  fill: var(--color-primary);
  stroke: var(--color-bg);
  stroke-width: 1.5;
}

/* Third-party Leaflet controls & tooltips styled strictly with semantic tokens */
.noise-map :deep(.leaflet-control-zoom) {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-md);
  overflow: hidden;
}
.noise-map :deep(.leaflet-control-zoom a) {
  background: var(--color-bg);
  color: var(--color-text);
  border-bottom-color: var(--color-border);
  font-family: var(--font-mono);
}
.noise-map :deep(.leaflet-control-zoom a:hover),
.noise-map :deep(.leaflet-control-zoom a:focus-visible) {
  background: var(--color-surface);
  color: var(--color-primary);
  outline-color: var(--color-focus-ring);
}
.noise-map :deep(.leaflet-control-attribution) {
  background: color-mix(in oklab, var(--color-bg) 85%, transparent);
  color: var(--color-text-muted);
  font-family: var(--font-sans);
  font-size: var(--text-xs);
  padding: 0 var(--space-2);
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.noise-map :deep(.leaflet-control-attribution a) {
  color: var(--color-primary-text);
}
.noise-map :deep(.noise-map__tooltip) {
  background: var(--color-bg);
  color: var(--color-text);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-md);
  font-family: var(--font-sans);
  font-size: var(--text-xs);
  padding: var(--space-1) var(--space-2);
}
.noise-map :deep(.noise-map__tooltip::before) {
  border-top-color: var(--color-border);
}
</style>
