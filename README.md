# Zaventem aircraft noise

A dark, map-first dashboard for aircraft noise around Brussels Airport (EBBR). A static
Vue + Nuxt UI + Leaflet single-page app: no backend and no API keys.

- **Noise layer**: a relative Gaussian kernel density field built from aircraft positions and a
  short stretch of each track. Kernel weight = `10^((dB − 80)/10) × (300 m / max(alt, 300 m))²`,
  with placeholder dB(A) levels per ADS-B category and ICAO type (`src/lib/noise.ts`).
  It is not a regulatory contour and the levels are not measurements.
- **Aircraft**: OpenSky Network `states/all` for a window around Brussels. Polling every 30 s
  is opt-in. If OpenSky cannot be reached, a bundled sample is shown; `?sample=1` forces it.
- **Wind**: Open-Meteo current wind and the next three local days (knots), with a wind-only
  runway hint (25 / 07 / 01 / 19).

## Scripts

```sh
npm ci
npm run dev        # local dev server
npm run check      # lint + typecheck + unit tests (vitest, fetch is always mocked)
npm run build      # static output in dist/
```

Routing uses the URL hash, so `dist/` can be served from any static host without rewrites.
