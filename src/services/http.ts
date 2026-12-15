/**
 * SERVICE — fetch JSON with a timeout, turning every failure into a typed FetchError.
 * Imported only by views and other services.
 */

export type FetchErrorKind = 'network' | 'timeout' | 'http' | 'parse'

export class FetchError extends Error {
  readonly kind: FetchErrorKind
  readonly status?: number

  constructor(kind: FetchErrorKind, message: string, status?: number) {
    super(message)
    this.name = 'FetchError'
    this.kind = kind
    this.status = status
  }
}

export interface FetchJsonOptions {
  timeoutMs?: number
  /** Injected in tests; defaults to the global fetch. */
  fetchImpl?: typeof fetch
  signal?: AbortSignal
}

export async function fetchJson(url: string, options: FetchJsonOptions = {}): Promise<unknown> {
  const { timeoutMs = 10_000, fetchImpl = globalThis.fetch, signal } = options
  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)
  const onAbort = () => controller.abort()
  signal?.addEventListener('abort', onAbort)

  let response: Response
  try {
    response = await fetchImpl(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    })
  } catch (error) {
    if (timedOut) throw new FetchError('timeout', `No answer after ${timeoutMs / 1000} s.`)
    const detail = error instanceof Error ? error.message : String(error)
    throw new FetchError('network', `Network error: ${detail}`)
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
  }

  if (!response.ok) {
    throw new FetchError(
      'http',
      `HTTP ${response.status}${response.statusText ? ` ${response.statusText}` : ''}`,
      response.status,
    )
  }
  try {
    return await response.json()
  } catch {
    throw new FetchError('parse', 'The response is not valid JSON.')
  }
}

/** A short, human message for any error thrown while loading data. */
export function describeError(error: unknown): string {
  if (error instanceof FetchError) return error.message
  if (error instanceof Error) return error.message
  return 'Unknown error.'
}
