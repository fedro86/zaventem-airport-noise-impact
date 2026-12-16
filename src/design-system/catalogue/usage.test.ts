import { describe, expect, it } from 'vitest'
import { scanUsage, shortPath } from './usage'

describe('scanUsage', () => {
  it('lists the files that write each U* tag, once per file, sorted', () => {
    const usage = scanUsage({
      '/src/views/B.vue': '<UButton label="a" /><UButton>b</UButton>',
      '/src/patterns/A.vue': '<template>\n  <UButton\n    icon="x"\n  />\n  <UFormField label="x">',
    })
    expect(usage).toEqual({
      UButton: ['/src/patterns/A.vue', '/src/views/B.vue'],
      UFormField: ['/src/patterns/A.vue'],
    })
  })

  it('matches whole tag names only', () => {
    const usage = scanUsage({
      '/src/x.vue': '<UInputNumber /> <UInput> <UL> <Ui-thing> <ul> `UButton` UCard',
    })
    expect(Object.keys(usage).sort()).toEqual(['UInput', 'UInputNumber'])
  })

  it('counts the composables that stand for a component', () => {
    const usage = scanUsage({
      '/src/views/A.vue': 'const toast = useToast()\nconst u = useToaster',
    })
    expect(usage).toEqual({ useToast: ['/src/views/A.vue'] })
  })

  it('returns nothing for no sources', () => {
    expect(scanUsage({})).toEqual({})
  })
})

describe('shortPath', () => {
  it('drops the src/ prefix', () => {
    expect(shortPath('/src/patterns/SearchBar.vue')).toBe('patterns/SearchBar.vue')
    expect(shortPath('src/views/HomeView.vue')).toBe('views/HomeView.vue')
  })
})
