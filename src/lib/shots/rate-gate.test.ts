import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { createRateGate } from "./rate-gate"

describe("createRateGate", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it("grants up to the limit immediately", async () => {
    const gate = createRateGate(3, 1000)
    const settled = [false, false, false]
    for (const [i] of settled.entries()) {
      void gate.acquire().then(() => {
        settled[i] = true
      })
    }
    await vi.advanceTimersByTimeAsync(0)
    expect(settled).toEqual([true, true, true])
  })

  it("queues beyond the limit until the window slides", async () => {
    const gate = createRateGate(2, 1000)
    let fourth = false
    void gate.acquire()
    void gate.acquire()
    void gate.acquire().then(() => {
      fourth = true
    })
    await vi.advanceTimersByTimeAsync(500)
    expect(fourth).toBe(false)
    await vi.advanceTimersByTimeAsync(600)
    expect(fourth).toBe(true)
  })

  it("rejects queued waiters when their signal aborts", async () => {
    const gate = createRateGate(1, 1000)
    void gate.acquire()
    const controller = new AbortController()
    const waiting = gate.acquire(controller.signal)
    const outcome = waiting.then(
      () => "granted",
      () => "aborted",
    )
    controller.abort()
    await expect(outcome).resolves.toBe("aborted")
  })

  it("rejects immediately when the signal is already aborted", async () => {
    const gate = createRateGate(5, 1000)
    const controller = new AbortController()
    controller.abort()
    await expect(gate.acquire(controller.signal)).rejects.toBeDefined()
  })

  it("skips aborted waiters and grants the next in line", async () => {
    const gate = createRateGate(1, 1000)
    void gate.acquire()
    const controller = new AbortController()
    void gate.acquire(controller.signal).catch(() => {})
    let third = false
    void gate.acquire().then(() => {
      third = true
    })
    controller.abort()
    await vi.advanceTimersByTimeAsync(1100)
    expect(third).toBe(true)
  })
})
