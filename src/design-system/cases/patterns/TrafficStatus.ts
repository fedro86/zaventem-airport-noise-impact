/**
 * TrafficStatus on the board: live (polling off and on), the sample when OpenSky is
 * unreachable, the forced sample, and a request in flight.
 */
import TrafficStatus from '@/patterns/TrafficStatus.vue'
import { SAMPLE_AIRCRAFT } from '@/domain/sampleTraffic'
import { defineCases } from '../../cases'

export default defineCases(TrafficStatus, {
  description:
    'Where the aircraft come from (live OpenSky or the bundled sample, and why), how many, how fresh; polling every 30 s is opt-in (v-model:polling), `refresh` asks again.',
  cases: [
    { name: 'live', props: { source: 'live', count: 23, updated: '14:32:10' } },
    {
      name: 'live, polling',
      props: { source: 'live', count: 19, updated: '14:32:40', polling: true },
    },
    {
      name: 'OpenSky unreachable',
      props: {
        source: 'sample',
        reason: 'unreachable',
        detail: 'Could not reach opensky-network.org.',
        count: SAMPLE_AIRCRAFT.length,
      },
    },
    {
      name: 'forced sample',
      props: { source: 'sample', reason: 'forced', count: SAMPLE_AIRCRAFT.length },
    },
    { name: 'asking', props: { source: 'live', count: 23, updated: '14:32:10', busy: true } },
  ],
})
