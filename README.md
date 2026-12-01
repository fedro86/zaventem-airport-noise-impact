# Zaventem aircraft noise

Brussels Airport (EBBR) sits in Zaventem, on the Flemish side of the border, a short distance from the Brussels-Capital Region. Departures and arrivals cross both. This project is a dark, map-first dashboard for that traffic: where aircraft are, what they are, and — once the later pieces exist — how wind and a noise surface fall on Brussels compared with the surrounding Flemish municipalities.

This repository is the skeleton. The map, the OpenSky client, the noise-category table, and a kernel-density noise field work. Wind and the multi-day forecast stay reserved.

## What is in place

- A full-window dark map centered on the airport, using Leaflet and the Esri World Dark Gray canvas. Brussels Airport is marked. The Brussels-Capital Region and the Flemish airport belt remain as faint dashed reference edges. They are schematic, not official boundaries, and they are not the noise.
- A noise field drawn as overlapping Gaussian kernels. Each aircraft contributes its position and a short stretch along its track. The kernel is heavier when the placeholder level is higher and the aircraft is lower, so the colour runs from dark red near the airport to pale amber as it fades. Hide it from the heatmap panel. It is a relative field from the current positions, not a regulatory contour.
- An OpenSky Network client for the public `states/all` endpoint, bounded to a study window around Brussels. Each positioned aircraft keeps latitude, longitude, barometric altitude, ground speed, track, vertical rate, and the ADS-B emitter category.
- A type-enrichment hook. State vectors do not carry an ICAO type designator (A320, B738, …). `enrichAircraftType` is the seam for a later hex-to-type table. Until that exists, live traffic is labelled from the emitter category. Sample tracks already include type codes so the type path can be seen offline.
- `data/aircraft-noise.json`, which maps OpenSky emitter categories and common ICAO type codes to a placeholder level in dB(A). The UI uses those numbers only to rank and colour traffic. They are not measurements, certification values, or Lden / Lnight contours.
- If OpenSky cannot be reached, the map falls back to `data/sample-aircraft.json` and says so. Opening the page with `?sample=1` forces that fixture and does not call OpenSky.

## What is scaffolded only

These two are visible in the interface and have module contracts, and they do not yet fetch anything:

| Piece | Module | Current behaviour |
| --- | --- | --- |
| Wind | `createWindPlaceholder()` in `js/placeholders.js` | Direction, speed, gust, and observation time stay empty. The compass is drawn with no needle. |
| Forecast | `createForecastPlaceholder()` | Three upcoming days in Europe/Brussels, with no summary, wind, or precipitation. |

Polling OpenSky is opt-in (a checkbox, every 30 seconds). Anonymous use of that API is credit-limited. A single refresh runs when the page loads.

## Run it

The page is a static site. ES modules need a local server; opening the file directly will not work.

```bash
npm start
```

Then open `http://127.0.0.1:4173/`. The same command without npm is:

```bash
python3 -m http.server 4173 --bind 127.0.0.1
```

Check the data contracts and parsers without a browser:

```bash
npm run check
```

Useful URLs:

- `http://127.0.0.1:4173/` tries OpenSky, then sample tracks if that fails.
- `http://127.0.0.1:4173/?sample=1` uses the fixture only.

Base-map tiles are Esri's World Dark Gray canvas and need a network. Aircraft markers and the study outlines still draw if the tiles fail. Leaflet 1.9.4 is vendored under `vendor/leaflet/` (BSD 2-Clause).

## Layout

```
index.html              Page shell
css/styles.css          Dark dashboard styles
js/config.js            Airport, map, study window, feed timing
js/app.js               Wires the page together
js/map.js               Leaflet map, reference edges, aircraft markers
js/heatmap.js           Gaussian kernel field
js/adsb.js              OpenSky URL, state-vector parser, type hook, sample fallback
js/noise.js             Category and type lookup
js/placeholders.js      Wind, forecast, and heatmap model
js/panels.js            Renders the rails and the legend
js/format.js            Altitude, speed, and clock formatting
data/aircraft-noise.json
data/regions.geojson    Schematic Brussels and Flemish belt
data/sample-aircraft.json
scripts/check-scaffold.js
```

## Study window

The OpenSky bounding box is the Brussels area, not the whole of Flanders:

- South 50.70, west 4.15, north 51.05, east 4.75
- Airport reference point: 50.901389 N, 4.484444 E

Altitudes from OpenSky are metres and are shown in feet. Speeds are converted from metres per second to knots.

## Next steps

1. Add a type resolver behind `enrichAircraftType` (a local ICAO24-to-type table, or OpenSky metadata behind a small server). Keep any API credentials on that server, not in this static client.
2. Replace the placeholder decibel table with a real model: distance, thrust or a procedure assumption, and a documented metric. Do not present the current numbers as measured noise.
3. Split the kernel field into comparable Brussels and Flemish exposure on the same scale. The field itself is already drawn.
4. Fill `createWindPlaceholder` from an EBBR observation (METAR is the obvious source) and `createForecastPlaceholder` from a forecast provider. The panels already expect direction, speed, and three daily entries.
5. Infer arrival versus departure from vertical rate and runway heading, so the list can separate overflights from airport traffic.
6. If anonymous OpenSky limits get in the way, put a proxy in front of the feed and keep the browser on the same `fetchTraffic` shape.
