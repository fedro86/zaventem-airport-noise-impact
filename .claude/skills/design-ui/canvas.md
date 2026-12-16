# A working surface (the canvas frame)

For a product that is one surface: a map, an editor, a viewer, a live dashboard. Read this
instead of the Catalogue's `SampleCanvas.vue` and the layout's code.

## The frame

- `npm run frame -- canvas`. `ShellView` becomes a slim header: brand, links to other screens
  (from two screens up), the dev-only board button, the theme. Each screen renders its own
  `CanvasLayout`:
  - default slot: the canvas, edge to edge with no padding (size it to 100%);
  - `#overlay`: floats over the canvas (legend, status, a notice); only its children catch the
    pointer;
  - `#panel`: the side panel, scrolling on its own; on a phone it follows below the canvas.
- The canvas is a component in `components/` (props in, events out); the view wires the data.

## A geographic map (Leaflet or similar)

- **Base and labels.** A quiet base layer plus its labels layer: people find themselves by place
  names. Esri `Canvas/World_Dark_Gray_Base` + `Canvas/World_Dark_Gray_Reference`, or Carto
  `dark_nolabels` + `dark_only_labels` (light: `World_Light_Gray_*`, `light_*`). Draw the labels
  above the data:

  ```ts
  map.createPane('labels')
  map.getPane('labels')!.style.zIndex = '650'
  map.getPane('labels')!.style.pointerEvents = 'none'
  L.tileLayer(LABELS_URL, { pane: 'labels', attribution }).addTo(map)
  ```

- **Mark the subject** (the airport, the site, the asset) with a marker and its name.
- **Tiles that fail**: listen to `tileerror` and emit it; the view shows a short notice in
  `#overlay` (the data layer keeps working).
- **Teardown**: leaving the screen during a zoom animation crashes Leaflet (`_leaflet_pos` of
  undefined): its zoom-end timer (250 ms) fires after `remove()`, and `map.stop()` does not cancel
  it. `npm run done` (Bombadil) finds it every time. Either create the map with
  `zoomAnimation: false`, or in `onBeforeUnmount` call `map.stop()` and remove the map once the
  timer has run (`setTimeout(() => map.remove(), 400)`); ignore callbacks that arrive afterwards.
- **Styles**: import `leaflet/dist/leaflet.css` in the component; restyle controls, popups and
  attribution with tokens through `:deep(.leaflet-…)`.
- **Places are facts**: coordinates, extents and outlines live in `src/domain/`, once.

## A data layer (density, heat, choropleth)

- Its colors are tokens in `src/foundations/themes.css` (`--color-<what>-strong`, `-faint`):
  the board's Foundations tab lists them on its own.
- Look at it on the sample data: if more than a small core reaches the top color, the scale
  saturates and the ramp says nothing. Lower the gain, damp what matters less, or use a log
  scale until the whole ramp shows.
- A legend in `#overlay` says what the color means, and what it does not (relative, placeholder,
  not a measurement).

## The panel

- `PanelState` for each block that loads (`useLoad().panel`); a Refresh keeps the data on screen.
- A verdict (a hint, a score, a status) shows the numbers behind it, interpolated from the
  domain constants it comes from, not written again in words.

## Check it

`npm run shot -- / --full` (add the query your sample needs): desktop and a real 390 px phone,
plus one picture per screen of the panel when it scrolls (`-2`, `-3`). On the
phone the canvas keeps most of the first screen and the overlay stays compact. Look once per
layout change.
