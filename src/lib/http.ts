export type FetchErrorKind = 'network' | 'timeout' | 'http' | 'parse' | 'empty'

/** A failed request, classified so panels can explain what went wrong. */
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
  signal?: AbortSignal
  fetchImpl?: typeof fetch
}

/**
 * GET a URL and parse JSON. Every failure (network, timeout, non-OK status,
 * malformed body) is turned into a FetchError; it never throws anything else.
 */
export async function fetchJson(url: string, options: FetchJsonOptions = {}): Promise<unknown> {
  const { timeoutMs = 10_000, signal, fetchImpl = globalThis.fetch } = options
  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)
  const onAbort = () => controller.abort()
  signal?.addEventListener('abort', onAbort)

  try {
    let response: Response
    try {
      response = await fetchImpl(url, { signal: controller.signal, headers: { Accept: 'application/json' } })
    } catch (error) {
      if (timedOut) {
        throw new FetchError('timeout', `Request timed out after ${Math.round(timeoutMs / 1000)} s`)
      }
      if (signal?.aborted) {
        throw new FetchError('network', 'Request cancelled')
      }
      throw new FetchError('network', `Network error: ${error instanceof Error ? error.message : String(error)}`)
    }

    if (!response.ok) {
      throw new FetchError('http', `Server answered HTTP ${response.status}${response.statusText ? ` ${response.statusText}` : ''}`, response.status)
    }

    let text: string
    try {
      text = await response.text()
    } catch {
      if (timedOut) {
        throw new FetchError('timeout', `Request timed out after ${Math.round(timeoutMs / 1000)} s`)
      }
      throw new FetchError('network', 'The response body could not be read')
    }
    if (!text.trim()) {
      throw new FetchError('empty', 'The server returned an empty response')
    }
    try {
      return JSON.parse(text) as unknown
    } catch {
      throw new FetchError('parse', 'The server returned malformed JSON')
    }
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
  }
}

export function describeError(error: unknown): string {
  if (error instanceof FetchError) return error.message
  if (error instanceof Error) return error.message
  return 'Unknown error'
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function finiteOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}
