<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import L from 'leaflet'
import { EBBR_CENTER, EBBR_RUNWAYS } from '../domain/constants'
import {
  analyzeAircraftNoise,
  buildFieldSamples,
  NOISE_FIELD_DISCLAIMER,
  type AircraftRecord
} from '../domain/noiseKernel'
import type { RunwayGroup } from '../domain/weather'
import { REFERENCE_BOUNDARIES, type BoundaryProperties } from '../data/boundaries'
import { GaussianNoiseLayer } from '../map/GaussianNoiseLayer'

const props = withDefaults(
  defineProps<{
    aircraft: readonly AircraftRecord[]
    activeRunwayGroup?: RunwayGroup | null
    selectedIcao24?: string | null
    dataSourceLabel?: string
  }>(),
  {
    activeRunwayGroup: null,
    selectedIcao24: null,
    dataSourceLabel: 'Sample'
  }
)

const emit = defineEmits<{
  (e: 'select-aircraft', icao24: string | null): void
}>()

const mapEl = ref<HTMLElement | null>(null)
const showNoiseField = ref(true)
const showTracks = ref(true)
const showMarkers = ref(true)
const showBoundaries = ref(true)
const legendExpanded = ref(typeof window === 'undefined' ? true : window.innerWidth >= 640)

let map: L.Map | null = null
let noiseLayer: GaussianNoiseLayer | null = null
let boundariesLayer: L.GeoJSON | null = null
let runwaysLayer: L.LayerGroup | null = null
let tracksLayer: L.LayerGroup | null = null
let markersLayer: L.LayerGroup | null = null
const markerByIcao = new Map<string, L.Marker>()

const analyzedAircraft = computed(() => props.aircraft.map(analyzeAircraftNoise))
const fieldSamples = computed(() => buildFieldSamples(props.aircraft))

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function createAircraftIcon(headingDeg: number | null, isSelected: boolean, onGround: boolean): L.DivIcon {
  const angle = headingDeg != null && Number.isFinite(headingDeg) ? headingDeg : 0
  const fill = isSelected ? '#fef3c7' : onGround ? '#a1a1aa' : '#fde68a'
  const stroke = isSelected ? '#dc2626' : '#09090b'
  const size = isSelected ? 22 : 18

  return L.divIcon({
    className: 'ebbr-aircraft-icon',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" style="transform: rotate(${angle}deg); filter: drop-shadow(0 1px 3px rgba(0,0,0,0.85));" aria-hidden="true">
      <path d="M12 2L14.2 9.2L21 12L14.2 13.8L13.5 20.5L16.5 22H7.5L10.5 20.5L9.8 13.8L3 12L9.8 9.2L12 2Z" fill="${fill}" stroke="${stroke}" stroke-width="1.4" stroke-linejoin="round" />
    </svg>`
  })
}

function formatAltDisplay(altitudeM: number | null, onGround: boolean): string {
  if (onGround) return 'On ground'
  if (altitudeM == null) return 'Unknown'
  const ft = Math.round(altitudeM * 3.28084)
  return `${Math.round(altitudeM)} m (${ft.toLocaleString('en-US')} ft)`
}

function formatSpeedKt(velocityMs: number | null): string {
  if (velocityMs == null) return '—'
  return `${Math.round(velocityMs * 1.94384)} kt`
}

function renderRunways(): void {
  if (!runwaysLayer) return
  runwaysLayer.clearLayers()

  for (const rwy of EBBR_RUNWAYS) {
    const isHighlighted =
      (props.activeRunwayGroup === '25' && rwy.primarySystem) ||
      (props.activeRunwayGroup === '07' && rwy.primarySystem) ||
      (props.activeRunwayGroup === '01/19' && !rwy.primarySystem)

    L.polyline(rwy.coordinates, {
      color: isHighlighted ? '#fbbf24' : '#94a3b8',
      weight: isHighlighted ? 3.5 : 2.2,
      opacity: isHighlighted ? 0.92 : 0.65,
      interactive: false
    }).addTo(runwaysLayer)
  }

  // Subtle EBBR reference label
  L.marker([EBBR_CENTER.lat + 0.0155, EBBR_CENTER.lon + 0.004], {
    interactive: false,
    icon: L.divIcon({
      className: 'ebbr-runway-label',
      iconSize: [112, 20],
      iconAnchor: [56, 10],
      html: '<span>EBBR · Zaventem</span>'
    })
  }).addTo(runwaysLayer)
}

function renderBoundaries(): void {
  if (!map) return
  if (boundariesLayer) {
    boundariesLayer.remove()
    boundariesLayer = null
  }

  if (!showBoundaries.value) return

  boundariesLayer = L.geoJSON(REFERENCE_BOUNDARIES as unknown as GeoJSON.GeoJsonObject, {
    style: (feature) => {
      const propsData = feature?.properties as BoundaryProperties | undefined
      const isBrussels = propsData?.id === 'brussels-capital-region'
      return {
        color: isBrussels ? '#94a3b8' : '#71717a',
        weight: isBrussels ? 1.5 : 1.25,
        opacity: isBrussels ? 0.42 : 0.34,
        dashArray: isBrussels ? '5 6' : '3 7',
        fillColor: isBrussels ? '#94a3b8' : '#71717a',
        fillOpacity: 0.025
      }
    },
    onEachFeature: (feature, layer) => {
      const propsData = feature?.properties as BoundaryProperties | undefined
      if (propsData?.name) {
        layer.bindTooltip(
          `<strong>${escapeHtml(propsData.name)}</strong><br/><span style="color:#a1a1aa">${escapeHtml(propsData.subtitle)}</span>`,
          { sticky: true, direction: 'top', opacity: 0.92 }
        )
      }
    }
  })

  boundariesLayer.addTo(map)
}

function renderAircraftOverlays(): void {
  if (noiseLayer) {
    noiseLayer.setVisible(showNoiseField.value)
    noiseLayer.setSamples(fieldSamples.value)
  }

  if (tracksLayer) {
    tracksLayer.clearLayers()
    if (showTracks.value) {
      for (const item of analyzedAircraft.value) {
        if (item.trackStretch.length < 2) continue
        const isSelected = item.aircraft.icao24 === props.selectedIcao24
        const latLngs = item.trackStretch.map(pt => [pt.lat, pt.lon] as [number, number])
        L.polyline(latLngs, {
          color: isSelected ? '#fef3c7' : '#f59e0b',
          weight: isSelected ? 2.5 : 1.4,
          opacity: isSelected ? 0.92 : 0.45,
          dashArray: '4 4',
          interactive: false
        }).addTo(tracksLayer)
      }
    }
  }

  if (markersLayer) {
    markersLayer.clearLayers()
    markerByIcao.clear()
    if (showMarkers.value) {
      for (const item of analyzedAircraft.value) {
        const ac = item.aircraft
        const isSelected = ac.icao24 === props.selectedIcao24
        const marker = L.marker([ac.lat, ac.lon], {
          icon: createAircraftIcon(ac.headingDeg, isSelected, ac.onGround),
          zIndexOffset: isSelected ? 400 : 100
        })

        const popupHtml = `
          <div style="min-width: 175px;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:4px;">
              <strong style="font-family:var(--font-mono); font-size:13px; color:#fafafa;">${escapeHtml(ac.callsign)}</strong>
              <span style="font-family:var(--font-mono); font-size:11px; color:#fcd34d;">~${item.noise.dbA} dB(A)*</span>
            </div>
            <div style="color:#a1a1aa; font-size:11px; margin-bottom:6px;">
              ${escapeHtml(item.noise.matchedCode)} · ${escapeHtml(item.noise.label)}
            </div>
            <div style="display:grid; grid-template-columns:auto 1fr; gap:2px 10px; font-size:11px;">
              <span style="color:#71717a;">Altitude</span>
              <span style="font-family:var(--font-mono); text-align:right;">${escapeHtml(formatAltDisplay(ac.altitudeM, ac.onGround))}</span>
              <span style="color:#71717a;">Speed</span>
              <span style="font-family:var(--font-mono); text-align:right;">${escapeHtml(formatSpeedKt(ac.velocityMs))}</span>
              <span style="color:#71717a;">Heading</span>
              <span style="font-family:var(--font-mono); text-align:right;">${ac.headingDeg != null ? `${Math.round(ac.headingDeg)}°` : '—'}</span>
              <span style="color:#71717a;">Rel. weight</span>
              <span style="font-family:var(--font-mono); text-align:right;">${item.peakWeight.toFixed(2)}</span>
            </div>
            <div style="margin-top:6px; padding-top:4px; border-top:1px solid rgba(255,255,255,0.08); color:#71717a; font-size:10px;">
              *Placeholder level, not a measurement.
            </div>
          </div>
        `
        marker.bindPopup(popupHtml)
        marker.on('click', () => {
          emit('select-aircraft', ac.icao24)
        })
        marker.addTo(markersLayer)
        markerByIcao.set(ac.icao24, marker)
      }
    }
  }
}

function recenterMap(): void {
  map?.setView([EBBR_CENTER.lat, EBBR_CENTER.lon], 11, { animate: true })
}

onMounted(() => {
  if (!mapEl.value) return

  map = L.map(mapEl.value, {
    center: [EBBR_CENTER.lat, EBBR_CENTER.lon],
    zoom: 11,
    minZoom: 9,
    maxZoom: 15,
    zoomControl: true,
    preferCanvas: true
  })

  // Esri World Dark Gray Canvas base + subtle reference labels
  L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    {
      attribution: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ',
      maxZoom: 16
    }
  ).addTo(map)

  L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
    {
      opacity: 0.6,
      maxZoom: 16,
      pane: 'overlayPane'
    }
  ).addTo(map)

  renderBoundaries()

  noiseLayer = new GaussianNoiseLayer(fieldSamples.value, {
    opacity: 0.92
  }).addTo(map)

  runwaysLayer = L.layerGroup().addTo(map)
  tracksLayer = L.layerGroup().addTo(map)
  markersLayer = L.layerGroup().addTo(map)

  renderRunways()
  renderAircraftOverlays()
})

watch(
  () => [props.aircraft, props.selectedIcao24, showNoiseField.value, showTracks.value, showMarkers.value],
  () => {
    renderAircraftOverlays()
  },
  { deep: false }
)

watch(
  () => props.selectedIcao24,
  (icao) => {
    if (!icao || !map) return
    const marker = markerByIcao.get(icao)
    if (marker) {
      const latLng = marker.getLatLng()
      map.panTo(latLng, { animate: true })
      marker.openPopup()
    }
  }
)

watch(
  () => props.activeRunwayGroup,
  () => {
    renderRunways()
  }
)

watch(showBoundaries, () => {
  renderBoundaries()
})

onBeforeUnmount(() => {
  if (map) {
    map.remove()
    map = null
  }
  noiseLayer = null
  boundariesLayer = null
  runwaysLayer = null
  tracksLayer = null
  markersLayer = null
  markerByIcao.clear()
})
</script>

<template>
  <div
    class="relative w-full h-full min-h-[360px] bg-muted overflow-hidden select-none"
    data-testid="noise-map-wrapper"
  >
    <div
      ref="mapEl"
      class="w-full h-full z-0"
      role="region"
      aria-label="Brussels Airport (EBBR) aircraft noise density map"
      data-testid="leaflet-map-container"
    />

    <!-- Top-right compact layer & recenter toolbar -->
    <div
      class="absolute top-3 right-3 z-400 flex flex-wrap items-center justify-end gap-1.5 max-w-[calc(100%-64px)]"
    >
      <button
        type="button"
        class="px-2.5 py-1 rounded-md text-[11px] font-medium border backdrop-blur-md transition-colors cursor-pointer"
        :class="
          showNoiseField
            ? 'bg-error/20 border-error/50 text-highlighted'
            : 'bg-default/80 border-default text-muted hover:text-highlighted'
        "
        :aria-pressed="showNoiseField"
        @click="showNoiseField = !showNoiseField"
      >
        KDE Field
      </button>
      <button
        type="button"
        class="px-2.5 py-1 rounded-md text-[11px] font-medium border backdrop-blur-md transition-colors cursor-pointer"
        :class="
          showTracks
            ? 'bg-warning/20 border-warning/50 text-highlighted'
            : 'bg-default/80 border-default text-muted hover:text-highlighted'
        "
        :aria-pressed="showTracks"
        @click="showTracks = !showTracks"
      >
        Tracks
      </button>
      <button
        type="button"
        class="px-2.5 py-1 rounded-md text-[11px] font-medium border backdrop-blur-md transition-colors cursor-pointer"
        :class="
          showMarkers
            ? 'bg-elevated/90 border-accented text-highlighted'
            : 'bg-default/80 border-default text-muted hover:text-highlighted'
        "
        :aria-pressed="showMarkers"
        @click="showMarkers = !showMarkers"
      >
        Aircraft
      </button>
      <button
        type="button"
        class="px-2.5 py-1 rounded-md text-[11px] font-medium border backdrop-blur-md transition-colors cursor-pointer"
        :class="
          showBoundaries
            ? 'bg-elevated/90 border-accented text-highlighted'
            : 'bg-default/80 border-default text-muted hover:text-highlighted'
        "
        :aria-pressed="showBoundaries"
        @click="showBoundaries = !showBoundaries"
      >
        Edges
      </button>
      <button
        type="button"
        class="px-2.5 py-1 rounded-md text-[11px] font-medium bg-default/85 border border-default text-toned hover:text-highlighted hover:border-accented backdrop-blur-md transition-colors cursor-pointer"
        title="Recenter map on Brussels Airport (EBBR)"
        @click="recenterMap"
      >
        EBBR
      </button>
    </div>

    <!-- Bottom-left legend & non-regulatory disclaimer overlay -->
    <div
      class="absolute bottom-7 left-3 z-400 max-w-[calc(100%-24px)] sm:max-w-[340px] rounded-lg bg-default/88 border border-default backdrop-blur-md shadow-xl"
      data-testid="map-legend"
    >
      <button
        type="button"
        class="w-full flex items-center justify-between gap-2.5 px-3 py-2 text-left cursor-pointer"
        :aria-expanded="legendExpanded"
        @click="legendExpanded = !legendExpanded"
      >
        <div class="min-w-0 space-y-1">
          <span class="block text-[11px] font-semibold tracking-wide uppercase text-highlighted truncate">
            Relative Field · {{ dataSourceLabel }}
          </span>
          <div
            v-if="!legendExpanded"
            class="flex items-center gap-2"
          >
            <div
              class="h-1.5 w-24 rounded-full shrink-0"
              style="background: linear-gradient(90deg, rgba(254, 243, 199, 0.35) 0%, #fcd34d 26%, #f59e0b 52%, #dc2626 78%, #730c12 100%);"
            />
            <span class="text-[10px] text-dimmed">
              Not a regulatory contour
            </span>
          </div>
        </div>
        <span class="text-[10px] font-mono text-muted shrink-0">
          {{ legendExpanded ? 'Hide' : 'Legend' }}
        </span>
      </button>

      <div
        v-if="legendExpanded"
        class="px-3 pb-2.5 pt-0.5 space-y-2 border-t border-muted"
      >
        <div class="space-y-1 pt-1.5">
          <div
            class="h-2 w-full rounded-full"
            style="background: linear-gradient(90deg, rgba(254, 243, 199, 0.25) 0%, #fcd34d 24%, #f59e0b 48%, #dc2626 76%, #730c12 100%);"
          />
          <div class="flex items-center justify-between text-[10px] font-mono text-muted">
            <span>Pale amber · Fading</span>
            <span>Dark red · Near airport</span>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-muted pt-0.5">
          <span class="inline-flex items-center gap-1.5">
            <span class="inline-block w-4 border-t border-dashed border-accented" />
            <span>Brussels-Capital Region (context)</span>
          </span>
          <span class="inline-flex items-center gap-1.5">
            <span class="inline-block w-4 border-t border-dotted border-default" />
            <span>Flemish airport belt (context)</span>
          </span>
        </div>

        <p class="text-[10px] leading-snug text-dimmed border-t border-muted pt-1.5">
          {{ NOISE_FIELD_DISCLAIMER }}
        </p>
      </div>
    </div>
  </div>
</template>
