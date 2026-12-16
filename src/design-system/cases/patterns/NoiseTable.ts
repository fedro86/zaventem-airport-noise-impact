/**
 * NoiseTable on the board: the real placeholder table, and categories only.
 */
import NoiseTable from '@/patterns/NoiseTable.vue'
import { CATEGORY_LEVELS, TYPE_LEVELS } from '@/domain/noiseLevels'
import { defineCases } from '../../cases'

export default defineCases(NoiseTable, {
  description:
    'Placeholder dB(A) levels by ADS-B emitter category and ICAO type code, and the statement that they are not measurements.',
  cases: [
    { name: 'the app’s table', props: { categories: CATEGORY_LEVELS, types: TYPE_LEVELS } },
    { name: 'categories only', props: { categories: CATEGORY_LEVELS.slice(0, 4), types: [] } },
  ],
})
