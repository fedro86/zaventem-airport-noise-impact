# EBBR Zaventem — Aircraft Noise Impact Dashboard

A dark, map-first dashboard for visualizing relative aircraft noise exposure around Brussels Airport (EBBR / Zaventem).

## Features

- **Esri Dark Gray Canvas Map (Leaflet)**: Centered on EBBR with faint dashed approximate reference boundaries for the Brussels-Capital Region and Flemish airport belt (geographic context only) and EBBR runway geometry (`25R/07L`, `25L/07R`, `01/19`).
- **Gaussian Kernel Density Field**: Custom canvas overlay weighted by aircraft placeholder dB(A) levels and attenuated with altitude. Each aircraft contributes its current position and a short trailing track stretch through the same pipeline for both bundled sample tracks and live OpenSky positions. Colour runs from dark red near the airport to pale amber as it fades. This is a relative field, not a regulatory noise contour.
- **Placeholder dB(A) Reference Table**: Lookup table for common ICAO aircraft type codes and OpenSky ADS-B emitter categories (explicitly labeled as placeholders, not acoustic measurements).
- **OpenSky Network Client**: Queries `/api/states/all` for the Brussels study window (`extended=1`). Live 30-second polling is opt-in (off by default). Automatically falls back to bundled EBBR sample traffic when OpenSky is unreachable; `?sample=1` forces sample mode.
- **EBBR Wind & 3-Day Forecast (Open-Meteo)**: Current wind speed/gust (knots), direction with a compass needle pointing to where the wind comes from, sky condition, observation time, next 3 local days (excluding today), and a wind-only runway hint (`25` vs `07` vs cross runway `01/19`).

## Commands

```bash
npm ci
npm run dev       # local dev server
npm run check     # lint + typecheck + unit/component tests
npm run build     # production static bundle in dist/
npm run preview   # preview dist/ locally
```
