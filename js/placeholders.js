export const FORECAST_DAYS = 3;

export function createWindPlaceholder() {
  return {
    status: "scaffold",
    implemented: false,
    source: null,
    observedAt: null,
    directionDeg: null,
    speedKt: null,
    gustKt: null,
  };
}

export function createForecastPlaceholder(now = new Date(), timeZone = "Europe/Brussels", days = FORECAST_DAYS) {
  const count = Number.isInteger(days) && days > 0 && days <= 16 ? days : FORECAST_DAYS;
  const today = isoDateInTimeZone(now, timeZone);
  const labelFormat = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  const entries = [];
  for (let offset = 1; offset <= count; offset += 1) {
    const date = addIsoDays(today, offset);
    entries.push({
      date,
      label: labelFormat.format(new Date(`${date}T12:00:00Z`)),
      summary: null,
      windDirectionDeg: null,
      windSpeedKt: null,
      precipMm: null,
    });
  }
  return {
    status: "scaffold",
    implemented: false,
    provider: null,
    days: count,
    entries,
  };
}

export function createHeatmapModel() {
  return {
    status: "kernel-density",
    implemented: true,
    enabled: true,
    metric: "gaussian-kernel",
    radiusMeters: 8000,
    comparison: ["brussels-capital", "flemish-airport-belt"],
  };
}

function isoDateInTimeZone(date, timeZone) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function addIsoDays(isoDate, days) {
  const [year, month, day] = isoDate.split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day + days));
  return utc.toISOString().slice(0, 10);
}
