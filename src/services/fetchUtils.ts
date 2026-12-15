import { DEFAULT_TIMEOUT_MS } from '../domain/constants'

export type FetchErrorKind = 'network' | 'timeout' | 'http' | 'parse'

export class ServiceFetchError extends Error {
  readonly kind: FetchErrorKind
  readonly status?: number

  constructor(kind: FetchErrorKind, message: string, status?: number) {
    super(message)
    this.name = 'ServiceFetchError'
    this.kind = kind
    this.status = status
  }
}

export interface FetchJsonOptions {
  timeoutMs?: number
  fetchImpl?: typeof fetch
  signal?: AbortSignal
}

export async function fetchJsonWithTimeout(
  url: string,
  options: FetchJsonOptions = {}
): Promise<unknown> {
  const fetchImpl = options.fetchImpl ?? globalThis.fetch
  if (typeof fetchImpl !== 'function') {
    throw new ServiceFetchError('network', 'Fetch API is not available in this environment.')
  }

  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const controller = new AbortController()
  let timedOut = false

  const onExternalAbort = () => controller.abort()
  if (options.signal) {
    if (options.signal.aborted) {
      controller.abort()
    } else {
      options.signal.addEventListener('abort', onExternalAbort, { once: true })
    }
  }

  const timerId = globalThis.setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)

  let response: Response
  try {
    response = await fetchImpl(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal
    })
  } catch (err) {
    if (timedOut) {
      throw new ServiceFetchError(
        'timeout',
        `Request timed out after ${Math.round(timeoutMs / 1000)}s.`
      )
    }
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ServiceFetchError('timeout', 'Request was aborted or timed out.')
    }
    const detail = err instanceof Error ? err.message : 'Unable to reach remote server.'
    throw new ServiceFetchError('network', `Network error: ${detail}`)
  } finally {
    globalThis.clearTimeout(timerId)
    if (options.signal) {
      options.signal.removeEventListener('abort', onExternalAbort)
    }
  }

  if (!response.ok) {
    const statusText = response.statusText ? ` ${response.statusText}` : ''
    throw new ServiceFetchError(
      'http',
      `HTTP ${response.status}${statusText} from upstream service.`,
      response.status
    )
  }

  try {
    return await response.json()
  } catch {
    throw new ServiceFetchError('parse', 'Received malformed JSON from upstream service.')
  }
}
