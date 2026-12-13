export function formatAltitude(meters, onGround) {
  if (onGround) return "On ground";
  if (!Number.isFinite(meters)) return "Altitude unknown";
  const feet = Math.round(meters * 3.28084);
  return `${feet.toLocaleString("en-GB")} ft`;
}

export function formatSpeed(metersPerSecond) {
  if (!Number.isFinite(metersPerSecond)) return "Speed unknown";
  const knots = Math.round(metersPerSecond * 1.943844);
  return `${knots.toLocaleString("en-GB")} kt`;
}

export function formatTrack(degrees) {
  if (!Number.isFinite(degrees)) return "Track unknown";
  const rounded = Math.round(degrees);
  return `${String(rounded).padStart(3, "0")}°`;
}

export function formatClock(isoTimestamp, timeZone) {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
    timeZoneName: "short",
  }).format(date);
}

export function formatDecibels(referenceDbA) {
  if (!Number.isFinite(referenceDbA)) return "— dB";
  return `${referenceDbA} dB`;
}

const CARDINAL_POINTS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];

export function formatCardinal(degrees) {
  if (!Number.isFinite(degrees)) return null;
  const normalized = ((degrees % 360) + 360) % 360;
  const index = Math.round(normalized / 22.5) % 16;
  return CARDINAL_POINTS[index];
}

export function formatDegrees(degrees) {
  if (!Number.isFinite(degrees)) return "—";
  const wrapped = ((Math.round(degrees) % 360) + 360) % 360;
  return `${String(wrapped).padStart(3, "0")}°`;
}

export function formatWindDirection(degrees) {
  const cardinal = formatCardinal(degrees);
  if (!cardinal) return "—";
  return `${formatDegrees(degrees)} ${cardinal}`;
}

export function formatKnots(knots) {
  if (!Number.isFinite(knots)) return "—";
  return `${Math.round(knots).toLocaleString("en-GB")} kt`;
}
