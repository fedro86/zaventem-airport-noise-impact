/**
 * RunwayMark on the board: every runway end Brussels Airport has, in both sizes.
 */
import RunwayMark from '@/components/RunwayMark.vue'
import { RUNWAYS } from '@/domain/airport'
import { defineCases } from '../../cases'

export default defineCases(RunwayMark, {
  description:
    'A runway designator painted as on the asphalt (threshold bars over the number), light on dark in both themes. The tag of the wind-only runway hint.',
  cases: [
    ...RUNWAYS.map((runway) => ({ name: `runway ${runway}`, props: { runway } })),
    { name: 'small, as a forecast tag', props: { runway: '07' as const, size: 'sm' as const } },
  ],
})
