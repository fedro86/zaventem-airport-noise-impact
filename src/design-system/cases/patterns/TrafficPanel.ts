import TrafficPanel, { type TrafficRow } from '@/patterns/TrafficPanel.vue'
import { defineCases } from '../../cases'

const loudest: TrafficRow[] = [
  { id: 'a1', callsign: 'CLX7922', kind: 'B744', altitudeFt: null, onGround: true, db: 94 },
  { id: 'a2', callsign: 'QTR8DV', kind: 'B77W', altitudeFt: 4200, onGround: false, db: 91 },
  { id: 'a3', callsign: 'BEL7PF', kind: 'A320', altitudeFt: 1500, onGround: false, db: 84 },
  { id: 'a4', callsign: 'OOHEL', kind: 'Rotorcraft', altitudeFt: 1000, onGround: false, db: 80 },
]

export default defineCases(TrafficPanel, {
  description:
    'Where the aircraft come from and why, the opt-in polling switch (v-model `polling`), and the aircraft weighing most in the field. `reload` asks OpenSky again.',
  arrange: 'stack',
  cases: [
    {
      name: 'live, polling off',
      props: { source: 'live', snapshotTime: 1797460000, count: 37, loudest, polling: false },
    },
    {
      name: 'live, polling on',
      props: { source: 'live', snapshotTime: 1797460000, count: 37, loudest, polling: true },
    },
    {
      name: 'OpenSky unreachable: the sample',
      props: {
        source: 'sample',
        sampleReason: 'unreachable',
        problem: 'Can’t reach the server.',
        snapshotTime: 1797460000,
        count: 22,
        loudest,
        polling: false,
      },
    },
    {
      name: 'sample asked for (?sample=1)',
      props: {
        source: 'sample',
        sampleReason: 'forced',
        snapshotTime: 1797460000,
        count: 22,
        loudest,
        polling: false,
        liveHref: '#/',
      },
    },
    {
      name: 'live, nobody in the window',
      props: { source: 'live', snapshotTime: 1797460000, count: 0, loudest: [], polling: false },
    },
  ],
})
