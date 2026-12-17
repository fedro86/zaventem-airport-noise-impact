import NoiseLevels from '@/patterns/NoiseLevels.vue'
import { CATEGORY_LEVELS, TYPE_LEVELS, UNKNOWN_DB } from '@/domain/noiseLevel'
import { defineCases } from '../../cases'

export default defineCases(NoiseLevels, {
  description:
    'The placeholder dB(A) table, by ICAO type code and ADS-B emitter category: not measurements.',
  cases: [
    {
      name: 'full table',
      props: { categories: CATEGORY_LEVELS, types: TYPE_LEVELS, unknownDb: UNKNOWN_DB },
    },
    {
      name: 'short',
      props: {
        categories: CATEGORY_LEVELS.slice(0, 3),
        types: TYPE_LEVELS.slice(0, 3),
        unknownDb: UNKNOWN_DB,
      },
    },
  ],
})
