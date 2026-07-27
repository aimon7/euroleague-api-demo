/**
 * Sliding-window rate gate for live.euroleague.net Points feeds.
 *
 * Cloudflare in front of live.euroleague.net enforces roughly 30 requests /
 * minute / IP and answers bursts with `429 error code: 1015`. The ban
 * escalates while requests keep arriving, so recovery mid-burst is
 * unreliable — the only robust strategy is to never trip the limit.
 * The gate grants at most `limit` acquisitions per rolling `windowMs`,
 * queueing the rest; it is shared module-wide so concurrent components
 * stay under one IP budget.
 */

interface Waiter {
  resolve: () => void
  reject: (reason: unknown) => void
  settled: boolean
}

export interface RateGate {
  /** Resolves when a request slot is available; rejects if the signal aborts first. */
  acquire: (signal?: AbortSignal) => Promise<void>
}

export function createRateGate(limit: number, windowMs: number): RateGate {
  const grants: number[] = []
  const queue: Waiter[] = []
  let timer: ReturnType<typeof setTimeout> | undefined

  function pump() {
    if (timer !== undefined) {
      clearTimeout(timer)
      timer = undefined
    }
    const now = Date.now()
    while (grants.length > 0 && grants[0] + windowMs <= now) grants.shift()
    while (queue.length > 0 && grants.length < limit) {
      const waiter = queue.shift()
      if (!waiter || waiter.settled) continue
      waiter.settled = true
      grants.push(now)
      waiter.resolve()
    }
    if (queue.some((w) => !w.settled) && grants.length > 0) {
      timer = setTimeout(pump, Math.max(grants[0] + windowMs - now, 25))
    }
  }

  return {
    acquire(signal) {
      return new Promise<void>((resolve, reject) => {
        if (signal?.aborted) {
          reject(abortReason(signal))
          return
        }
        const waiter: Waiter = { resolve, reject, settled: false }
        signal?.addEventListener(
          "abort",
          () => {
            if (waiter.settled) return
            waiter.settled = true
            const idx = queue.indexOf(waiter)
            if (idx >= 0) queue.splice(idx, 1)
            reject(abortReason(signal))
          },
          { once: true },
        )
        queue.push(waiter)
        pump()
      })
    },
  }
}

function abortReason(signal: AbortSignal): unknown {
  return signal.reason ?? new DOMException("Aborted", "AbortError")
}

/**
 * Shared gate for all Points-feed fetches. The Cloudflare rule allows ~30
 * requests/min/IP across euroleague.net hosts and answers overflow with an
 * escalating ban, so the burst budget must leave headroom for the ~8
 * api-live calls a player page makes plus any other open tabs. 20 grants
 * per 65s loads the first 20 games instantly and drains the tail one
 * window later without ever tripping the limit.
 */
export const liveFeedGate = createRateGate(20, 65_000)
