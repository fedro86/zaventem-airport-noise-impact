import NoiseTable from '@/patterns/NoiseTable.vue'
import { defineCases } from '../../cases'

export default defineCases(NoiseTable, {
  description:
    'The placeholder levels the field weighs aircraft by, folded under a summary in the panel. Not measurements, and it says so.',
  cases: [
    { name: 'folded', props: { open: false } },
    { name: 'open', props: { open: true } },
  ],
})
