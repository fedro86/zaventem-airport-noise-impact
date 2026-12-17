// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import NoiseMap from '@/components/NoiseMap.vue'
import { AIRPORT, BRUSSELS_REGION_OUTLINE, STUDY_WINDOW } from '@/domain/airport'
import { SAMPLE_TRAFFIC } from '@/domain/sampleTraffic'
import { trafficField } from '@/domain/noise'

const props = {
  center: AIRPORT.position,
  zoom: 11,
  airportName: 'Brussels Airport (EBBR)',
  tiles: false,
  outlines: [{ name: 'Brussels', points: BRUSSELS_REGION_OUTLINE }],
}

describe('NoiseMap', () => {
  it('draws the airport, the outlines and one marker per aircraft', () => {
    const wrapper = mount(NoiseMap, {
      props: {
        ...props,
        aircraft: SAMPLE_TRAFFIC,
        field: trafficField(SAMPLE_TRAFFIC, STUDY_WINDOW, 20, 20),
      },
      attachTo: document.body,
    })
    expect(wrapper.find('.leaflet-container').exists()).toBe(true)
    expect(wrapper.findAll('.noise-map__plane')).toHaveLength(SAMPLE_TRAFFIC.length)
    expect(wrapper.find('.noise-map__airport').exists()).toBe(true)
    expect(wrapper.findAll('path.noise-map__edge')).toHaveLength(1)
    wrapper.unmount()
  })

  it('redraws the aircraft when they change, and tears down without errors', async () => {
    vi.useFakeTimers()
    const wrapper = mount(NoiseMap, { props: { ...props, aircraft: [] }, attachTo: document.body })
    expect(wrapper.findAll('.noise-map__plane')).toHaveLength(0)
    await wrapper.setProps({ aircraft: SAMPLE_TRAFFIC.slice(0, 3) })
    expect(wrapper.findAll('.noise-map__plane')).toHaveLength(3)
    wrapper.unmount()
    expect(() => vi.runAllTimers()).not.toThrow()
    vi.useRealTimers()
  })
})
