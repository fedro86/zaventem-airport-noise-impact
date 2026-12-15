import L from 'leaflet'
import {
  DEFAULT_KERNEL_SIGMA_KM,
  intensityToColor,
  type KernelSample
} from '../domain/noiseKernel'

export interface GaussianNoiseLayerOptions extends L.LayerOptions {
  sigmaKm?: number
  gridStridePx?: number
  opacity?: number
}

/**
 * Custom Leaflet canvas overlay that renders a 2D Gaussian kernel density field
 * from weighted aircraft positions and track stretches.
 * High relative values near the airport render dark red, fading smoothly to pale amber.
 */
export class GaussianNoiseLayer extends L.Layer {
  private canvas: HTMLCanvasElement | null = null
  private offscreenCanvas: HTMLCanvasElement | null = null
  private samples: KernelSample[] = []
  private sigmaKm: number
  private gridStridePx: number
  private layerOpacity: number
  private visible = true

  constructor(samples: KernelSample[] = [], options: GaussianNoiseLayerOptions = {}) {
    super(options)
    this.samples = samples
    this.sigmaKm = options.sigmaKm ?? DEFAULT_KERNEL_SIGMA_KM
    this.gridStridePx = Math.max(2, options.gridStridePx ?? 4)
    this.layerOpacity = options.opacity ?? 0.92
  }

  setSamples(samples: KernelSample[]): this {
    this.samples = samples
    this.redraw()
    return this
  }

  setVisible(visible: boolean): this {
    this.visible = visible
    if (this.canvas) {
      this.canvas.style.display = visible ? 'block' : 'none'
    }
    if (visible) {
      this.redraw()
    }
    return this
  }

  override onAdd(map: L.Map): this {
    const pane = map.getPane('overlayPane')
    if (!pane) return this

    const canvas = L.DomUtil.create('canvas', 'leaflet-gaussian-noise-layer') as HTMLCanvasElement
    canvas.style.position = 'absolute'
    canvas.style.top = '0'
    canvas.style.left = '0'
    canvas.style.pointerEvents = 'none'
    canvas.style.opacity = String(this.layerOpacity)
    canvas.style.display = this.visible ? 'block' : 'none'
    canvas.style.zIndex = '250'
    this.canvas = canvas

    // Insert before existing SVG overlays so tracks & boundaries stay crisp above the heatmap
    if (pane.firstChild) {
      pane.insertBefore(canvas, pane.firstChild)
    } else {
      pane.appendChild(canvas)
    }

    map.on('moveend zoomend resize viewreset', this.redraw, this)
    this.redraw()
    return this
  }

  override onRemove(map: L.Map): this {
    map.off('moveend zoomend resize viewreset', this.redraw, this)
    if (this.canvas && this.canvas.parentNode) {
      this.canvas.parentNode.removeChild(this.canvas)
    }
    this.canvas = null
    this.offscreenCanvas = null
    return this
  }

  redraw(): void {
    const map = this._map
    const canvas = this.canvas
    if (!map || !canvas) return

    const size = map.getSize()
    if (size.x <= 0 || size.y <= 0) return

    const topLeft = map.containerPointToLayerPoint([0, 0])
    L.DomUtil.setPosition(canvas, topLeft)

    if (canvas.width !== size.x || canvas.height !== size.y) {
      canvas.width = size.x
      canvas.height = size.y
    }

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, canvas.width, canvas.height)

    if (!this.visible || this.samples.length === 0) {
      return
    }

    // Compute pixel bandwidth corresponding to geographic sigmaKm at current map center & zoom
    const center = map.getCenter()
    const metersPerPixel =
      (40075016.686 * Math.abs(Math.cos((center.lat * Math.PI) / 180))) /
      Math.pow(2, map.getZoom() + 8)
    const sigmaPx = Math.max(8, Math.min(140, (this.sigmaKm * 1000) / Math.max(0.5, metersPerPixel)))

    const stride = this.gridStridePx
    const gridW = Math.max(1, Math.ceil(size.x / stride))
    const gridH = Math.max(1, Math.ceil(size.y / stride))
    const field = new Float32Array(gridW * gridH)

    const sigmaGrid = sigmaPx / stride
    const invTwoSigmaSq = 1 / (2 * sigmaGrid * sigmaGrid)
    const cutoffGrid = Math.ceil(sigmaGrid * 3.2)

    let maxDensity = 0

    for (const sample of this.samples) {
      if (sample.weight <= 0.002) continue
      const pt = map.latLngToContainerPoint([sample.lat, sample.lon])
      const gx = pt.x / stride
      const gy = pt.y / stride

      const minX = Math.max(0, Math.floor(gx - cutoffGrid))
      const maxX = Math.min(gridW - 1, Math.ceil(gx + cutoffGrid))
      const minY = Math.max(0, Math.floor(gy - cutoffGrid))
      const maxY = Math.min(gridH - 1, Math.ceil(gy + cutoffGrid))

      if (minX > maxX || minY > maxY) continue

      const cutoffSq = cutoffGrid * cutoffGrid
      for (let y = minY; y <= maxY; y++) {
        const dy = y - gy
        const dySq = dy * dy
        const rowOffset = y * gridW
        for (let x = minX; x <= maxX; x++) {
          const dx = x - gx
          const distSq = dx * dx + dySq
          if (distSq > cutoffSq) continue
          const contrib = sample.weight * Math.exp(-distSq * invTwoSigmaSq)
          const idx = rowOffset + x
          const nextVal = field[idx]! + contrib
          field[idx] = nextVal
          if (nextVal > maxDensity) {
            maxDensity = nextVal
          }
        }
      }
    }

    if (maxDensity <= 0.0005) return

    // Calibrated normalization: uses a realistic floor so sparse high-altitude traffic
    // stays pale amber rather than falsely spiking to dark red, while dense airport
    // traffic near EBBR saturates smoothly into dark red.
    const normalizationCeil = Math.max(maxDensity, 2.2)

    if (!this.offscreenCanvas) {
      this.offscreenCanvas = document.createElement('canvas')
    }
    const offscreen = this.offscreenCanvas
    if (offscreen.width !== gridW || offscreen.height !== gridH) {
      offscreen.width = gridW
      offscreen.height = gridH
    }
    const offCtx = offscreen.getContext('2d')
    if (!offCtx) return

    const imageData = offCtx.createImageData(gridW, gridH)
    const data = imageData.data

    for (let i = 0; i < field.length; i++) {
      const val = field[i]!
      if (val <= 0.001) continue
      // Gentle gamma curve (pow 0.78) preserves amber feathering while accentuating red core
      const normalized = Math.pow(Math.min(1, val / normalizationCeil), 0.78)
      const rgba = intensityToColor(normalized)
      if (rgba.a === 0) continue
      const p = i * 4
      data[p] = rgba.r
      data[p + 1] = rgba.g
      data[p + 2] = rgba.b
      data[p + 3] = rgba.a
    }

    offCtx.putImageData(imageData, 0, 0)
    ctx.imageSmoothingEnabled = true
    ctx.drawImage(offscreen, 0, 0, canvas.width, canvas.height)
  }
}
