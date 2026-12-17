/**
 * SERVICE helper — the one way the app talks HTTP (AGENTS.md > Supporting folders).
 * `fetchJson` adds a timeout, cancellation and errors sorted by kind, and makes every response
 * go through a parser: a payload is `unknown` until it has been checked, so views and domain/
 * only ever see the app's own types. Start a client with `npm run new -- service <name>`.
 * ESLint refuses `fetch` everywhere else in src/ (`app/http-only-here`).
 */

/** Why a request failed: what a view needs to choose its message and whether to offer a retry. */
export type HttpErrorKind =
  /** No response: offline, DNS, CORS, connection refused. Worth a retry. */
  | 'network'
  /** No answer within `timeoutMs`. Worth a retry. */
  | 'timeout'
  /** Cancelled by the caller's `signal` (a newer request, the view unmounting). Show nothing. */
  | 'aborted'
  /** The server answered with a non-2xx status (see `status`). Retry only for 5xx and 429. */
  | 'http'
  /** The body is not JSON, or `parse` rejected its shape. A retry won't help. */
  | 'invalid'

export class HttpError extends Error {
  override readonly name = 'HttpError'
  readonly kind: HttpErrorKind
  readonly url: string
  /** The HTTP status, for kind `http`. */
  readonly status: number | undefined

  constructor(
    kind: HttpErrorKind,
    url: string,
    message: string,
    status?: number,
    options?: { cause?: unknown },
  ) {
    super(message, options)
    this.kind = kind
    this.url = url
    this.status = status
  }

  /** Whether trying again may succeed. */
  get retryable(): boolean {
    if (this.kind === 'network' || this.kind === 'timeout') return true
    return this.kind === 'http' && (this.status === 429 || (this.status ?? 0) >= 500)
  }
}

export interface FetchJsonOptions extends Omit<RequestInit, 'signal'> {
  /** Milliseconds before the request fails with kind `timeout`, body included. Default 10 s. */
  timeoutMs?: number
  /** The caller's cancellation: aborting it fails the request with kind `aborted`. */
  signal?: AbortSignal
}

export const DEFAULT_TIMEOUT_MS = 10_000

/**
 * GETs (or sends, with `method`/`body`) `url` and returns `parse(json)`.
 * `parse` checks the payload's shape and converts it to the app's types; let it throw on
 * anything unexpected and the call fails with kind `invalid`.
 * Throws only `HttpError`.
 */
export async function fetchJson<T>(
  url: string | URL,
  parse: (data: unknown) => T,
  { timeoutMs = DEFAULT_TIMEOUT_MS, signal, headers, ...init }: FetchJsonOptions = {},
): Promise<T> {
  const where = String(url)
  if (signal?.aborted) throw new HttpError('aborted', where, `Request to ${where} was cancelled.`)
  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)
  const cancel = () => controller.abort()
  signal?.addEventListener('abort', cancel, { once: true })

  /** A failure while waiting: the reason depends on who stopped the request. */
  const stopped = (cause: unknown) =>
    signal?.aborted
      ? new HttpError('aborted', where, `Request to ${where} was cancelled.`, undefined, { cause })
      : timedOut
        ? new HttpError(
            'timeout',
            where,
            `No answer from ${where} within ${timeoutMs} ms.`,
            undefined,
            {
              cause,
            },
          )
        : null

  try {
    let response: Response
    try {
      response = await fetch(url, {
        ...init,
        headers: { Accept: 'application/json', ...headers },
        signal: controller.signal,
      })
    } catch (cause) {
      throw (
        stopped(cause) ??
        new HttpError('network', where, `Could not reach ${where}.`, undefined, { cause })
      )
    }

    if (!response.ok) {
      throw new HttpError(
        'http',
        where,
        `${where} answered ${response.status} ${response.statusText}`.trim(),
        response.status,
      )
    }

    let data: unknown
    try {
      data = await response.json()
    } catch (cause) {
      throw (
        stopped(cause) ??
        new HttpError('invalid', where, `${where} did not answer with JSON.`, undefined, { cause })
      )
    }

    try {
      return parse(data)
    } catch (cause) {
      const detail = cause instanceof Error ? `: ${cause.message}` : ''
      throw new HttpError('invalid', where, `Unexpected answer from ${where}${detail}`, undefined, {
        cause,
      })
    }
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', cancel)
  }
}

/**
 * A default title and description for a failed request, for a view's error state
 * (`PanelState`). Override them where the product has better words.
 */
export function describeHttpError(error: unknown): { title: string; description: string } {
  if (!(error instanceof HttpError))
    return { title: 'Something went wrong', description: 'Try again in a moment.' }
  switch (error.kind) {
    case 'network':
      return {
        title: 'Can’t reach the server',
        description: 'Check your connection and try again.',
      }
    case 'timeout':
      return { title: 'The server is slow to answer', description: 'Try again in a moment.' }
    case 'aborted':
      return { title: 'Cancelled', description: 'The request was cancelled.' }
    case 'http':
      return error.retryable
        ? { title: 'The server is having trouble', description: 'Try again in a moment.' }
        : {
            title: error.status === 404 ? 'Not found' : 'The request was refused',
            description: `The server answered ${error.status}.`,
          }
    case 'invalid':
      return {
        title: 'Unexpected data',
        description: 'The server’s answer could not be read.',
      }
  }
}
