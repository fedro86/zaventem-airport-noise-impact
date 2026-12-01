export async function loadNoiseTable(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Noise table request failed (${response.status})`);
  }
  return response.json();
}

export function resolveNoise(table, aircraft) {
  const typeCode = normalizeTypeCode(aircraft.typeCode);
  const type = typeCode ? table.types.find((entry) => entry.typeCode === typeCode) : null;
  const byEmitter = table.categories.find((entry) => entry.openskyCategory === aircraft.categoryCode) ?? null;
  const byType = type ? table.categories.find((entry) => entry.id === type.categoryId) ?? null : null;
  const category = byType || byEmitter || table.categories.find((entry) => entry.id === "unknown");
  const referenceDbA = finiteOrNull(type?.referenceDbA) ?? finiteOrNull(category?.referenceDbA);
  return {
    referenceDbA,
    category,
    emitterCategory: byEmitter,
    type,
    matchedBy: type ? "type" : "category",
  };
}

export function noiseBand(referenceDbA) {
  if (!Number.isFinite(referenceDbA)) return "unknown";
  if (referenceDbA < 75) return "low";
  if (referenceDbA < 85) return "medium";
  if (referenceDbA < 92) return "high";
  return "severe";
}

function normalizeTypeCode(typeCode) {
  if (typeof typeCode !== "string") return null;
  const trimmed = typeCode.trim().toUpperCase();
  return trimmed.length > 0 ? trimmed : null;
}

function finiteOrNull(value) {
  return Number.isFinite(value) ? value : null;
}
