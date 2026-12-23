/** Public music databases ask clients to say who they are; this names the app and its public project page. */
export const USER_AGENT = "RetroBeats/0.2.9 (https://github.com/Deg028/Retro-Beats-App)"

/** The server could not be reached or answered with an error, as opposed to answering "not found". */
export class NetworkError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "NetworkError"
  }
}

export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

const TRIES = 3
// Every request to an outside service has a time limit, so a silent server never leaves a search hanging
export const TIMEOUT_MS = 12_000

/** How long one request took, kept when it was slow */
export type Timing = { host: string; path: string; ms: number; status: number | "error"; at: number }
// Requests slower than this are kept (the last 30) so the slow services can be found; while developing they are
// also written to the console. A light stand-in for request tracing: no server collects them
const SLOW_MS = 2500
export const slowRequests: Timing[] = []
export function trace(url: string, started: number, status: number | "error") {
  const ms = Date.now() - started
  if (ms < SLOW_MS) return
  let host = url
  let path = ""
  try {
    const u = new URL(url)
    host = u.host
    path = u.pathname
  } catch {
    // not a full address: kept as it is
  }
  slowRequests.unshift({ host, path, ms, status, at: Date.now() })
  slowRequests.length = Math.min(slowRequests.length, 30)
  if (__DEV__) console.warn(`[lenta] ${host}${path} ${ms} ms (${status})`)
}

// Answers already received, kept a while in memory (the most recent 200), and requests still on their way: the
// same address asked twice (the song that is playing and the library search, a screen opened twice) goes out once
const CACHE_MS = 10 * 60_000
const CACHE_MAX = 200
const answers = new Map<string, { at: number; value: unknown }>()
const pending = new Map<string, Promise<unknown>>()

/**
 * Runs `load` once for `key`: callers that ask while it is on its way share the same answer, and an answer is
 * reused for ten minutes. Failures are not kept, so the next call tries again.
 */
export function shared<T>(key: string, load: () => Promise<T>): Promise<T> {
  const kept = answers.get(key)
  if (kept && Date.now() - kept.at < CACHE_MS) {
    // Read again, it moves to the back of the queue of what is dropped first
    answers.delete(key)
    answers.set(key, kept)
    return Promise.resolve(kept.value as T)
  }
  const going = pending.get(key)
  if (going) return going as Promise<T>
  const p = load()
    .then((value) => {
      answers.set(key, { at: Date.now(), value })
      if (answers.size > CACHE_MAX) answers.delete(answers.keys().next().value as string)
      return value
    })
    .finally(() => pending.delete(key))
  pending.set(key, p)
  return p
}

/**
 * One request with a time limit and a few tries. Returns null when the server says the thing does not exist
 * (404) and throws NetworkError when it could not be asked, so the two are never confused.
 */
export async function request(url: string, method: "GET" | "HEAD" = "GET"): Promise<Response | null> {
  for (let attempt = 0; attempt < TRIES; attempt++) {
    const stop = new AbortController()
    const timer = setTimeout(() => stop.abort(), TIMEOUT_MS)
    let res: Response
    const started = Date.now()
    try {
      res = await fetch(url, { method, headers: { "User-Agent": USER_AGENT }, signal: stop.signal })
      trace(url, started, res.status)
    } catch {
      trace(url, started, "error")
      if (attempt === TRIES - 1) throw new NetworkError("Sin conexión o el servidor no responde")
      await sleep(800 * (attempt + 1))
      continue
    } finally {
      clearTimeout(timer)
    }
    if (res.ok) return res
    if (res.status === 404) return null
    // Busy, rate limited or briefly failing: wait a little longer each time. The person's phone got a 409 while
    // converting lyrics to romaji (Google's reading service; it did not happen from the PC), so it is tried again too
    if ([409, 429, 500, 502, 503, 504].includes(res.status) && attempt < TRIES - 1) {
      await sleep(1500 * (attempt + 1))
      continue
    }
    throw new NetworkError(`El servidor respondió ${res.status}`)
  }
  throw new NetworkError("El servidor no responde")
}

export function getJson<T>(url: string): Promise<T | null> {
  return shared(url, async () => {
    const res = await request(url)
    return res ? ((await res.json()) as T) : null
  })
}

export function exists(url: string) {
  return shared(`HEAD ${url}`, async () => (await request(url, "HEAD")) !== null)
}
