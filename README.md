# Zaventem aircraft noise

A dark, map-first dashboard of **relative** aircraft noise around Brussels Airport (EBBR / Zaventem).

- **Map**: Leaflet on the Esri dark gray canvas, centred on Zaventem. The Brussels-Capital Region
  and the Flemish airport belt are drawn as faint dashed reference edges (approximate outlines).
- **Noise layer**: a Gaussian kernel density field. Each aircraft contributes its position and a
  short stretch of its track. The weight rises with a placeholder dB(A) level and falls with
  altitude, so the colour goes from dark red to pale amber. It is a relative field, **not** a
  regulatory contour, and the dB(A) values are placeholders, **not** measurements.
- **Aircraft**: OpenSky `states/all` for a study window around Brussels. 30-second polling is
  opt-in. If OpenSky cannot be reached the page says so and shows a bundled synthetic sample;
  `?sample=1` forces the sample.
- **Wind**: Open-Meteo current wind at EBBR (knots), the next three local days, and a wind-only
  runway hint (25 toward Brussels, 07 over the eastern Flemish belt, 01/19 cross runway).

No API keys, no backend: it is a static single page (hash routing).

## Scripts

```sh
npm ci
npm run dev        # local dev server
npm run check      # lint + typecheck + tests (CI runs this before building the preview)
npm run build      # static build in dist/
```

Tests (Vitest + happy-dom) stub `fetch` and never reach the live network.

## Layout

- `src/lib/`: pure logic (OpenSky client and parser, noise table, kernel, weather, runway hint)
- `src/composables/`: aircraft and weather state (loading / ready / empty / error / fallback)
- `src/components/`: map and panels
- `src/data/`: bundled sample aircraft and approximate region outlines
- `tests/`: unit and rendering tests
