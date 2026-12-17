import { describe, expect, it } from 'vitest'
import { buildRoutes, searchIntoHash } from '@/router'
import { flattenPaths } from '@/__tests__/helpers'

const paths = (isDev: boolean) => flattenPaths(buildRoutes(isDev))

describe('buildRoutes', () => {
  it('does not register /design-system in production', () => {
    expect(paths(false)).not.toContain('/design-system')
  })

  it('registers /design-system in development', () => {
    expect(paths(true)).toContain('/design-system')
  })

  it('always registers the app views', () => {
    for (const isDev of [true, false]) {
      expect(paths(isDev)).toContain('/')
    }
  })
})

describe('searchIntoHash', () => {
  it('moves the query written before the hash into the route', () => {
    expect(searchIntoHash('https://x.dev/?sample=1#/')).toBe('/#/?sample=1')
    expect(searchIntoHash('https://x.dev/?sample=1')).toBe('/#/?sample=1')
    expect(searchIntoHash('https://x.dev/app/?a=1&b=2#/map')).toBe('/app/#/map?a=1&b=2')
  })

  it("keeps the route's own query, which wins", () => {
    expect(searchIntoHash('https://x.dev/?zoom=9&sample=1#/map?zoom=2')).toBe(
      '/#/map?zoom=2&sample=1',
    )
  })

  it('leaves a URL without a query alone', () => {
    expect(searchIntoHash('https://x.dev/#/map?zoom=2')).toBeNull()
  })
})
