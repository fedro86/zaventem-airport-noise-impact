import L from 'leaflet'
import { computeDensityGrid, densityToLevel, rampColor, type Emitter } from './noise'

const CELL_PX = 4

/**
 * A Leaflet layer that paints the kernel density field onto a canvas the size of the
 * map view. It is recomputed on every move/zoom/resize and whenever emitters change.
 */
export class NoiseDensityLayer extends L.Layer {
  private canvas: HTMLCanvasElement | null = null
  private emitters: Emitter[] = []

  setEmitters(emitters: Emitter[]) {
    this.emitters = emitters
    this.redraw()
    return this
  }

  override onAdd(map: L.Map) {
    this.canvas = L.DomUtil.create('canvas', 'noise-canvas leaflet-zoom-hide') as HTMLCanvasElement
    this.canvas.style.pointerEvents = 'none'
    this.getPane('overlayPane')?.appendChild(this.canvas)
    map.on('moveend zoomend resize viewreset', this.redraw, this)
    this.redraw()
    return this
  }

  override onRemove(map: L.Map) {
    map.off('moveend zoomend resize viewreset', this.redraw, this)
    this.canvas?.remove()
    this.canvas = null
    return this
  }

  redraw() {
    const map = this._map as L.Map | undefined
    const canvas = this.canvas
    if (!map || !canvas) return
    const size = map.getSize()
    const topLeft = map.containerPointToLayerPoint([0, 0])
    L.DomUtil.setPosition(canvas, topLeft)
    canvas.width = size.x
    canvas.height = size.y
    canvas.style.width = `${size.x}px`
    canvas.style.height = `${size.y}px`
    const ctx = canvas.getContext('2d')
    if (!ctx || size.x === 0 || size.y === 0) return
    ctx.clearRect(0, 0, size.x, size.y)
    if (!this.emitters.length) return

    const center = map.getCenter()
    const metersPerPixel = (40_075_016.686 * Math.cos((center.lat * Math.PI) / 180)) / 2 ** (map.getZoom() + 8)
    const grid = computeDensityGrid(this.emitters, {
      width: size.x,
      height: size.y,
      cell: CELL_PX,
      metersPerPixel,
      project: (lat, lon) => map.latLngToContainerPoint([lat, lon])
    })

    // Paint the coarse grid into a small bitmap, then scale it up smoothly.
    const small = document.createElement('canvas')
    small.width = grid.cols
    small.height = grid.rows
    const sctx = small.getContext('2d')
    if (!sctx) return
    const image = sctx.createImageData(grid.cols, grid.rows)
    for (let i = 0; i < grid.values.length; i++) {
      const level = densityToLevel(grid.values[i]!)
      if (level <= 0) continue
      const [r, g, b, a] = rampColor(level)
      image.data[i * 4] = r
      image.data[i * 4 + 1] = g
      image.data[i * 4 + 2] = b
      image.data[i * 4 + 3] = Math.round(a * 255)
    }
    sctx.putImageData(image, 0, 0)
    ctx.imageSmoothingEnabled = true
    ctx.drawImage(small, 0, 0, grid.cols * CELL_PX, grid.rows * CELL_PX)
  }
}
