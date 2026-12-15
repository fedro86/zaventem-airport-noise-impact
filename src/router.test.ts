import { describe, expect, it } from 'vitest'
import { buildRoutes } from '@/router'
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
      expect(paths(isDev)).toEqual(expect.arrayContaining(['/', '/settings']))
    }
  })
})
