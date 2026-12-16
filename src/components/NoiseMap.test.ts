// @vitest-environment happy-dom
/**
 * NoiseMap mounts Leaflet on its own box: it builds the map with its layers and removes it when
 * the view goes. Tiles are images (no fetch) and happy-dom loads no resources, so no network.
 */
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import NoiseMap from '@/components/NoiseMap.vue'
import { EBBR, REFERENCE_AREAS, STUDY_WINDOW } from '@/domain/airport'
import { aircraftSamples, densityField } from '@/domain/noiseField'
import { SAMPLE_AIRCRAFT } from '@/domain/sampleTraffic'

describe('NoiseMap', () => {
  it('builds a labelled Leaflet map with the edges and the aircraft, then tears it down', () => {
    const wrapper = mount(NoiseMap, {
      attachTo: document.body,
      props: {
        center: EBBR,
        zoom: 11,
        field: densityField(SAMPLE_AIRCRAFT.flatMap(aircraftSamples), STUDY_WINDOW, 20, 16),
        aircraft: SAMPLE_AIRCRAFT.slice(0, 3),
        references: REFERENCE_AREAS,
        label: 'Noise map test',
      },
    })
    const root = wrapper.get('[role="region"]')
    expect(root.attributes('aria-label')).toBe('Noise map test')
    expect(root.classes()).toContain('leaflet-container')
    expect(wrapper.findAll('.noise-map__plane')).toHaveLength(3)
    expect(wrapper.find('.leaflet-control-zoom').exists()).toBe(true)
    wrapper.unmount()
  })
})
