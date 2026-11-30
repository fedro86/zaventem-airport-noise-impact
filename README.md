# Zaventem aircraft noise

Brussels Airport (EBBR) sits in Zaventem, on the Flemish side of the border, a short distance from the Brussels-Capital Region. Departures and arrivals cross both. This project is a dark, map-first dashboard for that traffic: where aircraft are, what they are, and — once the later pieces exist — how wind and a noise surface fall on Brussels compared with the surrounding Flemish municipalities.

This repository is the skeleton. The map, the OpenSky client, and the noise-category table work. Wind, the multi-day forecast, and the noise heatmap are reserved on purpose, with data contracts and empty panels, so those parts can be added without rearranging the app.

## What is in place

- A full-window dark map centered on the airport, using Leaflet and the Esri World Dark Gray canvas. Brussels Airport is marked, and two **schematic** outlines show the Brussels-Capital Region and a Flemish airport belt (Zaventem and its neighbours). Those outlines are not official boundaries and they are not a noise contour.
- An OpenSky Network client for the public `states/all` endpoint, bounded to a study window around Brussels. Each positioned aircraft keeps latitude, longitude, barometric altitude, ground speed, track, vertical rate, and the ADS-B emitter category.
- A type-enrichment hook. State vectors do not carry an ICAO type designator (A320, B738, …). `enrichAircraftType` is the seam for a later hex-to-type table. Until that exists, live traffic is labelled from the emitter category. Sample tracks already include type codes so the type path can be seen offline.
- `data/aircraft-noise.json`, which maps OpenSky emitter categories and common ICAO type codes to a placeholder level in dB(A). The UI uses those numbers only to rank and colour traffic. They are not measurements, certification values, or Lden / Lnight contours.
- If OpenSky cannot be reached, the map falls back to `data/sample-aircraft.json` and says so. Opening the page with `?sample=1` forces that fixture and does not call OpenSky.

## What is scaffolded only

These three are visible in the interface and have module contracts, and they do not yet fetch or compute anything:

| Piece | Module | Current behaviour |
| --- | --- | --- |
| Wind | `createWindPlaceholder()` in `js/placeholders.js` | Direction, speed, gust, and observation time stay empty. The compass is drawn with no needle. |
| Forecast | `createForecastPlaceholder()` | Three upcoming days in Europe/Brussels, with no summary, wind, or precipitation. |
| Noise heatmap | `createHeatmapPlaceholder()` | A control can reserve the layer slot. Reserving it shows a banner. It draws no contours and compares no levels. The two study outlines are the geographic stand-in for a later Brussels-versus-Flanders surface. |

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
js/map.js               Leaflet map, study outlines, aircraft markers
js/adsb.js              OpenSky URL, state-vector parser, type hook, sample fallback
js/noise.js             Category and type lookup
js/placeholders.js      Wind, forecast, and heatmap contracts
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
3. Implement the heatmap as two comparable surfaces, one for the Brussels outline and one for the Flemish belt, on a shared scale. The reserve-layer control is only a slot.
4. Fill `createWindPlaceholder` from an EBBR observation (METAR is the obvious source) and `createForecastPlaceholder` from a forecast provider. The panels already expect direction, speed, and three daily entries.
5. Infer arrival versus departure from vertical rate and runway heading, so the list can separate overflights from airport traffic.
6. If anonymous OpenSky limits get in the way, put a proxy in front of the feed and keep the browser on the same `fetchTraffic` shape.
