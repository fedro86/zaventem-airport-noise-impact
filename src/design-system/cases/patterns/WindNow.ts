import WindNow from '@/patterns/WindNow.vue'
import { CALM_KT } from '@/domain/runwayHint'
import { wind } from '../../mocks/noise'
import { defineCases } from '../../cases'

export default defineCases(WindNow, {
  description:
    'The wind at EBBR now, in knots, with the runway the wind favours and the numbers behind the hint.',
  cases: [
    { name: 'westerly: 25 kept', props: { wind: wind(240, 12, 21) } },
    { name: 'easterly: 07', props: { wind: wind(70, 9, 15) } },
    { name: 'northerly: cross runway 01', props: { wind: wind(10, 8, null) } },
    { name: 'calm: 25', props: { wind: { ...wind(90, CALM_KT - 1), sky: null } } },
  ],
})
