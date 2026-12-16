<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { EBBR, REFERENCE_AREAS, RUNWAY_LINES } from '../lib/geo'
import { buildEmitters, kernelWeight, noiseLevel, rampCss, densityToLevel, trackBehind } from '../lib/noise'
import { NoiseDensityLayer } from '../lib/noiseLayer'
import type { Aircraft } from '../lib/opensky'

const props = defineProps<{ aircraft: Aircraft[] }>()

const el = ref<HTMLDivElement | null>(null)
const tilesFailed = ref(false)
const mapError = ref<string | null>(null)
const map = shallowRef<L.Map | null>(null)
let noise: NoiseDensityLayer | null = null
let planes: L.LayerGroup | null = null

const ESRI_BASE = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}'
const ESRI_LABELS = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}'

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' })[c]!)
}

function drawAircraft(list: Aircraft[]) {
  if (!planes) return
  planes.clearLayers()
  for (const a of list) {
    const level = noiseLevel(a)
    const db = level?.db ?? null
    const color = db === null ? '#a1a1aa' : rampCss(densityToLevel(kernelWeight(db, a.altitude)) * 0.6 + 0.4)
    const track = trackBehind(a)
    if (track.length) {
      L.polyline([[a.lat, a.lon], ...track.map(p => [p.lat, p.lon] as [number, number])], {
        color, weight: 1.5, opacity: 0.55, interactive: false
      }).addTo(planes)
    }
    const label = [
      `<strong>${escapeHtml(a.callsign || a.icao24)}</strong>${a.typeCode ? ` · ${escapeHtml(a.typeCode)}` : ''}`,
      a.onGround ? 'on ground' : `${Math.round(a.altitude)} m · ${a.velocity === null ? '—' : Math.round(a.velocity * 1.944)} kt`,
      db === null ? 'not counted' : `${db} dB(A) placeholder (${level?.source})`
    ].join('<br>')
    L.circleMarker([a.lat, a.lon], {
      radius: a.onGround ? 3 : 4.5,
      color: '#09090b',
      weight: 1,
      fillColor: color,
      fillOpacity: 0.95
    }).bindTooltip(label, { direction: 'top', offset: [0, -4] }).addTo(planes)
  }
}

function update(list: Aircraft[]) {
  try {
    noise?.setEmitters(buildEmitters(list))
    drawAircraft(list)
  } catch (e) {
    mapError.value = `Noise layer could not be drawn: ${e instanceof Error ? e.message : String(e)}`
  }
}

onMounted(() => {
  if (!el.value) return
  try {
    const m = L.map(el.value, { zoomControl: true, attributionControl: true, minZoom: 7, maxZoom: 15 })
      .setView([EBBR.lat, EBBR.lon], 11)
    const base = L.tileLayer(ESRI_BASE, {
      maxZoom: 16,
      attribution: 'Tiles &copy; Esri — Esri, HERE, Garmin, &copy; OpenStreetMap contributors'
    })
    let tileErrors = 0
    base.on('tileerror', () => {
      if (++tileErrors >= 4) tilesFailed.value = true
    })
    base.on('tileload', () => {
      tileErrors = 0
      tilesFailed.value = false
    })
    base.addTo(m)

    L.geoJSON(REFERENCE_AREAS, {
      interactive: false,
      style: { color: '#a1a1aa', weight: 1.2, opacity: 0.45, dashArray: '4 6', fill: false }
    }).addTo(m)

    noise = new NoiseDensityLayer().addTo(m)

    L.tileLayer(ESRI_LABELS, { maxZoom: 16, pane: 'shadowPane', opacity: 0.7 }).addTo(m)

    for (const r of RUNWAY_LINES) {
      L.polyline(r.coords, { color: '#e4e4e7', weight: 3, opacity: 0.7 }).bindTooltip(`Runway ${r.name} (approx.)`).addTo(m)
    }
    L.circleMarker([EBBR.lat, EBBR.lon], { radius: 6, color: '#fafafa', weight: 1.5, fill: false, interactive: false })
      .bindTooltip('EBBR · Brussels Airport', { permanent: true, direction: 'right', className: 'airport-label', offset: [14, 0] })
      .addTo(m)

    planes = L.layerGroup().addTo(m)
    L.control.scale({ imperial: false }).addTo(m)
    map.value = m
    update(props.aircraft)
  } catch (e) {
    mapError.value = `Map could not start: ${e instanceof Error ? e.message : String(e)}`
  }
})

watch(() => props.aircraft, update)

onBeforeUnmount(() => {
  map.value?.remove()
  map.value = null
})

defineExpose({ invalidate: () => map.value?.invalidateSize() })
</script>

<template>
  <div class="relative size-full">
    <div
      ref="el"
      data-noise-map
      class="size-full"
      role="region"
      aria-label="Map of aircraft noise around Brussels Airport"
    />
    <div
      v-if="tilesFailed || mapError"
      role="status"
      class="absolute top-2 left-1/2 z-[1000] -translate-x-1/2 rounded-md border border-warning/40 bg-default/90 px-2 py-1 text-xs text-warning"
    >
      {{ mapError ?? 'Basemap tiles are not loading. Aircraft and the noise field are still drawn.' }}
    </div>
  </div>
</template>
