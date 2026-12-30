export type ReactionEvent<E extends string = string> = {
  e: E
  /** When it arrived, in milliseconds. */
  at: number
  /** Taps in the message. Absent means one. */
  n?: number
}

export type Mood<E extends string = string> = {
  counts: Record<E, number>
  total: number
  /** The most frequent emoji in the window. Ties go to the most recent. */
  dominant: E | null
}

/**
 * The mood right now: a rolling window over recent reactions. Pure, so a
 * display can ask again every few hundred milliseconds and watch the window
 * empty by itself. Events with an emoji outside `emoji` are ignored.
 */
export function moodOf<E extends string>(emoji: readonly E[], events: readonly ReactionEvent<E>[], now: number, windowMs = 8_000): Mood<E> {
  const zero = () => Object.fromEntries(emoji.map((e) => [e, 0])) as Record<E, number>
  const counts = zero()
  const latest = zero()
  let total = 0
  for (const { e, at, n = 1 } of events) {
    if (!(e in counts) || now - at >= windowMs) continue
    counts[e] += n
    total += n
    if (at > latest[e]) latest[e] = at
  }
  let dominant: E | null = null
  for (const e of emoji) {
    if (counts[e] === 0) continue
    if (dominant === null || counts[e] > counts[dominant] || (counts[e] === counts[dominant] && latest[e] > latest[dominant])) dominant = e
  }
  return { counts, total, dominant }
}
