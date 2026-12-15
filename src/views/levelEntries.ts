/**
 * The placeholder level tables in the shape NoiseLevelTable shows (used by the views).
 */
import type { LevelEntry } from '@/patterns/NoiseLevelTable.vue'
import { CATEGORY_LEVELS, TYPE_LEVELS } from '@/domain/noise'

export const categoryEntries: LevelEntry[] = Object.entries(CATEGORY_LEVELS)
  .filter(([code]) => Number(code) >= 2 && Number(code) <= 14 && Number(code) !== 13)
  .map(([code, entry]) => ({ code, label: entry.label, db: entry.db }))

export const typeEntries: LevelEntry[] = Object.entries(TYPE_LEVELS).map(([code, entry]) => ({
  code,
  label: entry.name,
  db: entry.db,
}))
