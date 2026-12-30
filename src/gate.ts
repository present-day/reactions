type Bucket = { tokens: number; at: number }

export type GateOptions = {
  /** One more reaction is allowed every this many milliseconds. Default 800. */
  intervalMs?: number
  /** How many a sender may fire at once before the interval applies. Default 3. */
  burst?: number
  /** The most senders remembered at once. Default 1024. */
  maxSenders?: number
}

/**
 * A per-sender rate limit: a token bucket holding `burst` tokens, refilled at
 * one per `intervalMs`. Run it where reactions are received, because a
 * sender's own cooldown is a courtesy any client can skip.
 *
 * It cannot tell two ids from one sender apart. A sender minting fresh ids is
 * bounded in memory by `maxSenders`, not in rate.
 */
export class ReactionGate {
  private readonly buckets = new Map<string, Bucket>()
  private readonly intervalMs: number
  private readonly burst: number
  private readonly maxSenders: number

  constructor({ intervalMs = 800, burst = 3, maxSenders = 1024 }: GateOptions = {}) {
    this.intervalMs = intervalMs
    this.burst = burst
    this.maxSenders = maxSenders
  }

  /** True if this sender may react now, which spends a token. `now` is in milliseconds. */
  admit(from: string, now: number): boolean {
    const bucket = this.buckets.get(from)
    const tokens = bucket ? this.refilled(bucket, now) : this.burst
    if (tokens < 1) {
      if (bucket) Object.assign(bucket, { tokens, at: now })
      return false
    }
    if (bucket) {
      Object.assign(bucket, { tokens: tokens - 1, at: now })
    } else {
      if (this.buckets.size >= this.maxSenders) this.sweep(now)
      this.buckets.set(from, { tokens: tokens - 1, at: now })
    }
    return true
  }

  /** How many senders are remembered. */
  get size(): number {
    return this.buckets.size
  }

  private refilled(bucket: Bucket, now: number): number {
    return Math.min(this.burst, bucket.tokens + Math.max(0, now - bucket.at) / this.intervalMs)
  }

  // A sender whose bucket has refilled is indistinguishable from one never seen.
  private sweep(now: number): void {
    for (const [from, bucket] of this.buckets) {
      if (this.refilled(bucket, now) >= this.burst) this.buckets.delete(from)
    }
    let excess = this.buckets.size - this.maxSenders + 1
    for (const from of this.buckets.keys()) {
      if (excess-- <= 0) break
      this.buckets.delete(from)
    }
  }
}
