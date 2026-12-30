import { expect, it } from 'vitest'
import { ReactionBatcher, ReactionGate, moodOf } from '../src/index.js'

it('lets a sender burst, then holds them to one per interval', () => {
  const gate = new ReactionGate({ intervalMs: 1000, burst: 3 })
  expect([0, 0, 0, 0].map((t) => gate.admit('a', t))).toEqual([true, true, true, false])
  expect(gate.admit('a', 999)).toBe(false)
  expect(gate.admit('a', 2000)).toBe(true)
  expect(gate.admit('b', 0)).toBe(true)
})

it('never remembers more senders than it was told to', () => {
  const gate = new ReactionGate({ maxSenders: 10 })
  for (let n = 0; n < 500; n++) gate.admit(`s${n}`, n)
  expect(gate.size).toBeLessThanOrEqual(10)
})

it('sends the first tap at once and the rest of the flurry as counts', () => {
  const taps = new ReactionBatcher<'🔥' | '👏'>({ windowMs: 800, maxCount: 3 })
  expect(taps.tap('🔥', 0)).toEqual({ e: '🔥', n: 1 })
  expect(taps.dueAt()).toBeNull()
  for (const t of [100, 200, 300, 400]) expect(taps.tap('🔥', t)).toBeNull()
  taps.tap('👏', 500)
  expect(taps.dueAt()).toBe(800)
  expect(taps.flush(700)).toEqual([])
  expect(taps.flush(800)).toEqual([{ e: '🔥', n: 3 }, { e: '👏', n: 1 }])
  expect(taps.tap('👏', 900)).toBeNull()
  expect(taps.tap('👏', 5000)).toBeNull()
  expect(taps.flush(5000)).toEqual([{ e: '👏', n: 2 }])
  expect(taps.tap('🔥', 5800)).toEqual({ e: '🔥', n: 1 })
})

it('reads the mood from a rolling window, with ties going to the newest', () => {
  const emoji = ['🔥', '👏', '😮'] as const
  const events = [{ e: '🔥', at: 0 }, { e: '👏', at: 1000, n: 2 }, { e: '🔥', at: 2000 }, { e: '💩', at: 2000 }] as never
  expect(moodOf(emoji, events, 2500)).toEqual({ counts: { '🔥': 2, '👏': 2, '😮': 0 }, total: 4, dominant: '🔥' })
  expect(moodOf(emoji, events, 8500).dominant).toBe('👏')
  expect(moodOf(emoji, events, 60_000)).toEqual({ counts: { '🔥': 0, '👏': 0, '😮': 0 }, total: 0, dominant: null })
})
