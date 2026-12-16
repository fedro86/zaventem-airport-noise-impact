import SkyLabel from '@/components/SkyLabel.vue'
import { defineCases } from '../../cases'

export default defineCases(SkyLabel, {
  description:
    'The sky from the WMO weather code Open-Meteo sends: one icon and one word, in the wind panel and the forecast strips.',
  cases: [
    { name: 'clear', props: { code: 0 } },
    { name: 'partly cloudy', props: { code: 2 } },
    { name: 'overcast', props: { code: 3 } },
    { name: 'drizzle', props: { code: 53 } },
    { name: 'showers', props: { code: 81 } },
    { name: 'thunder', props: { code: 95 } },
    { name: 'not reported', props: { code: null } },
  ],
})
