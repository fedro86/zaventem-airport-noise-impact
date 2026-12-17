# A working surface (the canvas frame)

For a product that is one surface: a map, an editor, a viewer, a live dashboard. Read this
instead of the Catalogue's `SampleCanvas.vue` and the layout's code.

## The frame

- `npm run frame -- canvas`. `ShellView` becomes a slim header: brand, links to other screens
  (from two screens up), the dev-only board button, the theme. Each screen renders its own
  `CanvasLayout`:
  - default slot: the canvas, edge to edge with no padding (size it to 100%); it is its own
    stacking context, so Leaflet's panes (z-index 400 and up) stay under the overlay and cards;
  - `#overlay`: floats over the canvas (legend, status, a notice); only its children catch the
    pointer;
  - `#panel`: what goes with the canvas, scrolling on its own; on a phone it follows below the
    canvas. Where it sits is the product's call (the prompt's, or the user's): `panel="side"`
    (default), a column beside the canvas; `panel="float"`, a column of cards over the canvas's
    right edge, one `UCard` per child, the canvas visible between them. Both are on the board's
    Layouts tab.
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
- A fixed scale, a named constant in `domain/`, not one normalised to each frame's maximum:
  then the darkest color means loud, not "the most at this moment", and a place keeps its color
  when another aircraft lands.
- Set it on the sample: the sample's peak, or a little under it, is the top of the scale, so
  its core reaches the top color and the rest spreads over the ramp. A top above the peak (a
  margin "for busier hours") leaves the whole field faint; more than a small core at the top
  saturates it. Lower the gain, damp what matters less, or use a log scale until the whole ramp
  shows, and test that the sample's peak maps to the top color.
- A legend in `#overlay` says what the color means, and what it does not (relative, placeholder,
  not a measurement).

## The panel

- `PanelState` for each block that loads (`useLoad().panel`); a Refresh keeps the data on screen.
- As floating cards: one card per block, few and short (the canvas is the point). Each folds to
  its title, so people can clear the map; what is long (a table, a list) starts folded or opens
  in a `USlideover`. Together the open cards hide at most a quarter of the desktop canvas. The
  board's Layouts tab has a folding card:

  ```vue
  <UCard>
    <UCollapsible default-open>
      <UButton label="Wind now" color="neutral" variant="link" block
        trailing-icon="i-lucide-chevron-down" class="fold-title" />
      <template #content>…</template>
    </UCollapsible>
  </UCard>
  <!-- CSS: .fold-title { justify-content: space-between; padding: 0; font-weight: var(--weight-medium) } -->
  ```
- A verdict (a hint, a score, a status) shows the numbers behind it, interpolated from the
  domain constants it comes from, not written again in words. Round them so they agree with
  the rule: "2 kt more (margin 2 kt)" reads as a contradiction when the real gap is 2.26; show
  the decimal near a threshold.

## On a phone

The canvas is only ~490 px tall there: a legend or a card sized for the desktop hides a third of
it. Over the canvas, keep at most a line (a status chip) and buttons; a legend opens from a
button, and the blocks follow below in `#panel` (floating cards do that on their own). The
Catalogue's `SampleCanvas.vue` does it with CanvasLayout's own breakpoint:

```vue
<template #overlay>
  <MapLegend class="wide" v-bind="legend" />
  <UPopover :content="{ side: 'top', align: 'start' }">
    <UButton class="legend-button narrow" icon="i-lucide-info" label="Legend" color="neutral"
      variant="outline" size="sm" />
    <template #content><MapLegend v-bind="legend" /></template>
  </UPopover>
</template>
<!-- CSS: @container (max-width: 768px) { .wide { display: none } }
          @container (min-width: 769px) { .narrow { display: none } } -->
```

`npm run done` fails when, on a 390 px phone, what floats over the canvas hides more than a tenth
of it (`npm run shot -- <path> --check` runs that alone).

## Check it

`npm run shot -- / --full` (add the query your sample needs): desktop and a real 390 px phone,
plus one picture per screen of the panel when it scrolls (`-2`, `-3`). Look at the phone's first
screen first. Look once per layout change.
