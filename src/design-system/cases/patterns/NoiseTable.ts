/**
 * NoiseTable on the board: the real placeholder tables.
 */
import NoiseTable from '@/patterns/NoiseTable.vue'
import { CATEGORY_LEVELS, TYPE_LEVELS, UNKNOWN_DB } from '@/domain/noiseLevels'
import { defineCases } from '../../cases'

export default defineCases(NoiseTable, {
  description:
    'Placeholder levels by ICAO type code and by ADS-B emitter category, with the warning that they are not measurements.',
  arrange: 'stack',
  cases: [
    {
      name: 'the tables',
      props: {
        types: Object.values(TYPE_LEVELS),
        categories: Object.values(CATEGORY_LEVELS),
        unknownDb: UNKNOWN_DB,
      },
    },
    { name: 'empty', props: { types: [], categories: [], unknownDb: UNKNOWN_DB } },
  ],
})
