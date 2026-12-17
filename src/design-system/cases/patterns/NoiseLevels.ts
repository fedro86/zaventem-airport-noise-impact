import NoiseLevels from '@/patterns/NoiseLevels.vue'
import { defineCases } from '../../cases'

export default defineCases(NoiseLevels, {
  description:
    'The placeholder level table (type codes, emitter categories, the fallback), loudest first, and the note that they are not measurements.',
  cases: [{ name: 'table', props: {} }],
})
