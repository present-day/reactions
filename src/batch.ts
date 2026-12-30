export type Outgoing<E extends string = string> = { e: E; n: number }

export type BatcherOptions = {
  /** At most one message goes out per this many milliseconds. Default 800. */
  windowMs?: number
  /** The most taps of one emoji a message carries. Default 20. */
  maxCount?: number
}

/**
 * Turns a flurry of taps into a trickle of messages.
 *
 * The first tap after a quiet spell goes out at once, so the other end
 * answers the thumb. Every tap in the window after it is counted, per emoji,
 * and goes out as one message with a count when the window closes. It holds
 * no timer: call `flush` when `dueAt` says to.
 */
export class ReactionBatcher<E extends string = string> {
  private pending = new Map<E, number>()
  private lastSentAt = Number.NEGATIVE_INFINITY
  private readonly windowMs: number
  private readonly maxCount: number

  constructor({ windowMs = 800, maxCount = 20 }: BatcherOptions = {}) {
    this.windowMs = windowMs
    this.maxCount = maxCount
  }

  /** A tap. Returns the message to send now, or null if it was counted for later. */
  tap(e: E, now: number): Outgoing<E> | null {
    if (this.pending.size === 0 && now - this.lastSentAt >= this.windowMs) {
      this.lastSentAt = now
      return { e, n: 1 }
    }
    this.pending.set(e, Math.min(this.maxCount, (this.pending.get(e) ?? 0) + 1))
    return null
  }

  /** When the counted taps are due to go out, or null when there are none. */
  dueAt(): number | null {
    return this.pending.size === 0 ? null : this.lastSentAt + this.windowMs
  }

  /** The counted taps, if they are due; empty otherwise. */
  flush(now: number): Outgoing<E>[] {
    const due = this.dueAt()
    if (due === null || now < due) return []
    const out = [...this.pending].map(([e, n]) => ({ e, n }))
    this.pending.clear()
    this.lastSentAt = now
    return out
  }
}
