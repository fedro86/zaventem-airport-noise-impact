import WindNow from '@/patterns/WindNow.vue'
import { calm, easterly, northerly, westerly } from '../../mocks/weather'
import { defineCases } from '../../cases'

export default defineCases(WindNow, {
  description:
    'The wind at EBBR now and the runway the wind alone favours, with the numbers behind the hint (tailwind on 25, the best other runway’s extra headwind).',
  cases: [
    { name: 'westerly: 25 kept', props: { wind: westerly } },
    { name: 'easterly: tailwind, 07', props: { wind: easterly } },
    { name: 'northerly: headwind, 01', props: { wind: northerly } },
    { name: 'calm, no gust', props: { wind: calm } },
  ],
})
