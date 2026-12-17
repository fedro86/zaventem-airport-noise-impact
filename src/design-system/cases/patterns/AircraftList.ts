import AircraftList from '@/patterns/AircraftList.vue'
import { aircraftRows } from '../../mocks/noise'
import { defineCases } from '../../cases'

export default defineCases(AircraftList, {
  description:
    'Aircraft as flight strips, loudest contribution first, with their source and the opt-in polling switch (v-model:polling). Emits live to try OpenSky again.',
  cases: [
    { name: 'live', props: { rows: aircraftRows, source: 'live', polling: true } },
    {
      name: 'sample, OpenSky unreachable',
      props: {
        rows: aircraftRows,
        source: 'sample',
        sampleReason:
          'OpenSky couldn’t be reached (the browser could not reach it): showing a bundled sample.',
      },
    },
    {
      name: 'sample forced',
      props: {
        rows: aircraftRows.slice(0, 3),
        source: 'sample',
        sampleReason: 'Sample asked for in the address (sample=1).',
        canPoll: false,
      },
    },
  ],
})
