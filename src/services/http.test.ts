import { afterEach, describe, expect, it, vi } from 'vitest'
import { describeHttpError, fetchJson, HttpError, type HttpErrorKind } from '@/services/http'

const json = (body: unknown, init?: ResponseInit) =>
  new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' }, ...init })

/** A fetch that never answers until its signal aborts, like a server that hangs. */
const hanging = (_url: unknown, init?: RequestInit) =>
  new Promise<Response>((_, reject) =>
    init?.signal?.addEventListener('abort', () =>
      reject(new DOMException('aborted', 'AbortError')),
    ),
  )

const asNumbers = (data: unknown) => {
  if (!Array.isArray(data) || !data.every((n) => typeof n === 'number'))
    throw new Error('expected an array of numbers')
  return data as number[]
}

async function failure(promise: Promise<unknown>): Promise<HttpError> {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  )
  expect(error).toBeInstanceOf(HttpError)
  return error as HttpError
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('fetchJson', () => {
  it('returns the parsed payload and asks for JSON', async () => {
    const fetch = vi.fn().mockResolvedValue(json([1, 2, 3]))
    vi.stubGlobal('fetch', fetch)
    await expect(fetchJson('/api/n', asNumbers)).resolves.toEqual([1, 2, 3])
    expect(fetch.mock.calls[0]?.[1]?.headers).toMatchObject({ Accept: 'application/json' })
  })

  it.each<[string, () => Response | Promise<Response>, HttpErrorKind, boolean]>([
    ['a 404', () => json({}, { status: 404 }), 'http', false],
    ['a 503', () => json({}, { status: 503 }), 'http', true],
    ['a 429', () => json({}, { status: 429 }), 'http', true],
    ['a body that is not JSON', () => new Response('<html>'), 'invalid', false],
    ['a payload of the wrong shape', () => json({ n: 1 }), 'invalid', false],
    ['no connection', () => Promise.reject(new TypeError('Failed to fetch')), 'network', true],
  ])('sorts %s as its kind', async (_, answer, kind, retryable) => {
    vi.stubGlobal('fetch', vi.fn().mockImplementation(answer))
    const error = await failure(fetchJson('/api/n', asNumbers))
    expect(error.kind).toBe(kind)
    expect(error.retryable).toBe(retryable)
    expect(error.url).toBe('/api/n')
  })

  it('keeps the status of an HTTP error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json({}, { status: 404 })))
    expect((await failure(fetchJson('/api/n', asNumbers))).status).toBe(404)
  })

  it('gives up after the timeout', async () => {
    vi.stubGlobal('fetch', vi.fn().mockImplementation(hanging))
    const error = await failure(fetchJson('/api/n', asNumbers, { timeoutMs: 5 }))
    expect(error.kind).toBe('timeout')
    expect(error.retryable).toBe(true)
  })

  it('stops when the caller cancels, before or during the request', async () => {
    vi.stubGlobal('fetch', vi.fn().mockImplementation(hanging))
    const before = new AbortController()
    before.abort()
    expect((await failure(fetchJson('/a', asNumbers, { signal: before.signal }))).kind).toBe(
      'aborted',
    )

    const during = new AbortController()
    const request = fetchJson('/a', asNumbers, { signal: during.signal })
    during.abort()
    expect((await failure(request)).kind).toBe('aborted')
  })
})

describe('describeHttpError', () => {
  it.each<HttpErrorKind>(['network', 'timeout', 'aborted', 'http', 'invalid'])(
    'has words for %s',
    (kind) => {
      const { title, description } = describeHttpError(new HttpError(kind, '/a', 'x', 500))
      expect(title).not.toBe('')
      expect(description).not.toBe('')
    },
  )

  it('says "Not found" for a 404 and has a fallback for anything else', () => {
    expect(describeHttpError(new HttpError('http', '/a', 'x', 404)).title).toBe('Not found')
    expect(describeHttpError(new Error('boom')).title).toBe('Something went wrong')
  })
})
