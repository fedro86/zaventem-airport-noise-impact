// @vitest-environment happy-dom
/**
 * NoiseMap mounts Leaflet without tiles (no network): reference edges, the airport and one
 * marker per aircraft, updated when the props change.
 */
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import NoiseMap, { type MapAircraft } from '@/components/NoiseMap.vue'
import { AIRPORT, MAP_CENTER, REFERENCE_AREAS } from '@/domain/geography'

const plane = (id: string, label: string): MapAircraft => ({
  id,
  lat: 50.9,
  lon: 4.45,
  headingDeg: 245,
  onGround: false,
  label,
})

const render = (aircraft: MapAircraft[]) =>
  mount(NoiseMap, {
    attachTo: document.body,
    props: {
      center: MAP_CENTER,
      zoom: 11,
      airport: AIRPORT,
      areas: REFERENCE_AREAS,
      sources: [{ lat: 50.9, lon: 4.45, weight: 1, sigmaM: 500 }],
      aircraft,
      tiles: false,
    },
  })

describe('NoiseMap', () => {
  it('draws the reference edges, the airport and the aircraft in a labelled region', async () => {
    const wrapper = render([plane('a', 'BEL7AB A320'), plane('b', '<b>x</b>')])
    expect(wrapper.get('[role="region"]').attributes('aria-label')).toContain('noise field')
    expect(wrapper.findAll('path.noise-map__edge')).toHaveLength(REFERENCE_AREAS.length)
    expect(wrapper.text()).toContain('EBBR')
    expect(wrapper.findAll('.noise-map__plane')).toHaveLength(2)
    expect(wrapper.find('[title="BEL7AB A320"]').exists()).toBe(true)
    await wrapper.setProps({ aircraft: [plane('c', 'DLH4UA')] })
    expect(wrapper.findAll('.noise-map__plane')).toHaveLength(1)
    wrapper.unmount()
  })

  it('draws an aircraft without a heading as a dot', () => {
    const wrapper = render([{ ...plane('a', 'A'), headingDeg: null }])
    expect(wrapper.find('.noise-map__plane--dot').exists()).toBe(true)
    wrapper.unmount()
  })
})
