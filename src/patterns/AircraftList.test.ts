// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import AircraftList from '@/patterns/AircraftList.vue'
import { SAMPLE_TRAFFIC } from '@/domain/sampleTraffic'
import { UNKNOWN_DB } from '@/domain/noise'

describe('AircraftList', () => {
  it('lists every aircraft, the loudest contribution first and the ground last', () => {
    const rows = mount(AircraftList, { props: { aircraft: SAMPLE_TRAFFIC } }).findAll('tbody tr')
    expect(rows).toHaveLength(SAMPLE_TRAFFIC.length)
    expect(rows[0]!.text()).toContain('DHK9W') // the B744 at low altitude
    expect(rows.at(-1)!.text()).toContain('ground')
  })

  it('says what each level was read from', () => {
    const text = mount(AircraftList, { props: { aircraft: SAMPLE_TRAFFIC } }).text()
    expect(text).toContain('by type')
    expect(text).toContain('by category')
    expect(text).toContain(`${UNKNOWN_DB}unknown`)
  })
})
