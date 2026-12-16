import { describe, expect, it } from 'vitest'
import { effectScope, nextTick } from 'vue'
import { useLoad } from '@/composables/useLoad'

/** A loader whose answers the test releases by hand, recording the signals it was given. */
function controlled<T>() {
  const calls: { signal: AbortSignal; resolve: (v: T) => void; reject: (e: unknown) => void }[] = []
  const load = (signal: AbortSignal) =>
    new Promise<T>((resolve, reject) => calls.push({ signal, resolve, reject }))
  return { calls, load }
}

const settle = () => new Promise((resolve) => setTimeout(resolve))

describe('useLoad', () => {
  it('goes from loading to ready, or empty for an empty list', async () => {
    const full = useLoad(async () => [1, 2])
    const empty = useLoad(async () => [])
    expect(full.state.value).toBe('loading')
    await settle()
    expect(full.state.value).toBe('ready')
    expect(full.data.value).toEqual([1, 2])
    expect(empty.state.value).toBe('empty')
  })

  it('keeps the error and recovers on reload', async () => {
    let fail = true
    const boom = new Error('boom')
    const load = useLoad(async () => {
      if (fail) throw boom
      return 'ok'
    })
    await settle()
    expect(load.state.value).toBe('error')
    expect(load.error.value).toBe(boom)

    fail = false
    await load.reload()
    expect(load.state.value).toBe('ready')
    expect(load.error.value).toBeUndefined()
  })

  it('keeps the data on screen while it refreshes, then shows the new data', async () => {
    const { calls, load } = controlled<string>()
    const result = useLoad(load)
    calls[0]?.resolve('first')
    await settle()

    void result.reload()
    expect(result.state.value).toBe('ready')
    expect(result.refreshing.value).toBe(true)
    expect(result.data.value).toBe('first')

    calls[1]?.resolve('second')
    await settle()
    expect(result.panel.value).toEqual({ state: 'ready', refreshing: false, stale: false })
    expect(result.data.value).toBe('second')
  })

  it('keeps the old data, marked stale, when a refresh fails; a good reload clears it', async () => {
    const { calls, load } = controlled<string>()
    const result = useLoad(load)
    calls[0]?.resolve('first')
    await settle()

    const boom = new Error('boom')
    void result.reload()
    calls[1]?.reject(boom)
    await settle()
    expect(result.panel.value).toEqual({ state: 'ready', refreshing: false, stale: true })
    expect(result.data.value).toBe('first')
    expect(result.error.value).toBe(boom)

    void result.reload()
    calls[2]?.resolve('third')
    await settle()
    expect(result.panel.value).toEqual({ state: 'ready', refreshing: false, stale: false })
    expect(result.error.value).toBeUndefined()
  })

  it('lets the newest request win and cancels the older one', async () => {
    const { calls, load } = controlled<string>()
    const result = useLoad(load)
    void result.reload()
    expect(calls).toHaveLength(2)
    expect(calls[0]?.signal.aborted).toBe(true)

    calls[1]?.resolve('new')
    await settle()
    calls[0]?.resolve('old')
    await settle()
    expect(result.data.value).toBe('new')
  })

  it('ignores the failure of a cancelled request', async () => {
    const { calls, load } = controlled<string>()
    const result = useLoad(load)
    void result.reload()
    calls[0]?.reject(new Error('aborted'))
    await settle()
    expect(result.state.value).toBe('loading')
  })

  it('cancels the pending request when its scope ends, and stays quiet', async () => {
    const { calls, load } = controlled<string>()
    const scope = effectScope()
    const result = scope.run(() => useLoad(load))!
    scope.stop()
    expect(calls[0]?.signal.aborted).toBe(true)
    calls[0]?.reject(new DOMException('aborted', 'AbortError'))
    await settle()
    expect(result.state.value).toBe('loading')
  })

  it('waits for the first reload when not immediate, and takes its own idea of empty', async () => {
    const { calls, load } = controlled<{ rows: number[] }>()
    const result = useLoad(load, { immediate: false, isEmpty: (d) => d.rows.length === 0 })
    await nextTick()
    expect(calls).toHaveLength(0)
    void result.reload()
    calls[0]?.resolve({ rows: [] })
    await settle()
    expect(result.state.value).toBe('empty')
  })
})
