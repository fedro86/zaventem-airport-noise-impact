export type FetchErrorKind = 'network' | 'timeout' | 'http' | 'parse'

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
  fetchImpl?: typeof fetch
}

/**
 * GET a URL and parse JSON. Every failure (network, timeout, non-OK status,
 * malformed JSON) is turned into a FetchError so callers never see raw errors.
 */
export async function fetchJson(url: string, { timeoutMs = 10_000, fetchImpl }: FetchJsonOptions = {}): Promise<unknown> {
  const doFetch = fetchImpl ?? globalThis.fetch
  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)

  try {
    let response: Response
    try {
      response = await Promise.race([
        doFetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } }),
        new Promise<never>((_, reject) => {
          controller.signal.addEventListener('abort', () => reject(new Error('aborted')))
        })
      ])
    } catch (error) {
      if (timedOut) throw new FetchError('timeout', `No response within ${Math.round(timeoutMs / 1000)} s`)
      throw new FetchError('network', `Network error: ${error instanceof Error ? error.message : String(error)}`)
    }

    if (!response.ok) {
      throw new FetchError('http', `HTTP ${response.status}${response.statusText ? ` ${response.statusText}` : ''}`, response.status)
    }

    let text: string
    try {
      text = await response.text()
    } catch (error) {
      if (timedOut) throw new FetchError('timeout', `No response within ${Math.round(timeoutMs / 1000)} s`)
      throw new FetchError('network', `Could not read response: ${error instanceof Error ? error.message : String(error)}`)
    }
    try {
      return JSON.parse(text) as unknown
    } catch {
      throw new FetchError('parse', 'Response was not valid JSON')
    }
  } finally {
    clearTimeout(timer)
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
