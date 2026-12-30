import { afterEach, expect, it, vi } from 'vitest'
import { MAX_FLOATING, float, floatFrames, floatLane, pop } from '../src/index.js'

const layer = () => document.querySelector('[data-reactions-layer]')
afterEach(() => { vi.useRealTimers(); layer()?.remove() })

it('gives each float its own sway, spin and speed, the same every time', () => {
  expect(floatLane(7)).toEqual(floatLane(7))
  expect(new Set([1, 2, 3, 4, 5, 6].map((k) => floatLane(k).phase)).size).toBe(6)
  for (const k of [1, 50, 999]) {
    const { durationMs, spin } = floatLane(k, 1000)
    expect(durationMs).toBeGreaterThanOrEqual(720)
    expect(durationMs).toBeLessThanOrEqual(1000)
    expect([1, -1]).toContain(spin)
  }
})

it('starts unseen, climbs the whole rise, and is gone at the end', () => {
  const frames = floatFrames({ rise: 400, size: 48, lane: floatLane(1) })
  expect(frames[0]).toMatchObject({ offset: 0, opacity: 0 })
  expect(frames.at(-1)).toMatchObject({ offset: 1, opacity: 0 })
  expect(frames.at(-1)!.transform).toContain(', -400px)')
  expect(frames.some((f) => f.opacity === 1)).toBe(true)
})

it('stays in place when motion is reduced', () => {
  for (const f of floatFrames({ rise: 400, size: 48, lane: floatLane(1), still: true })) expect(f.transform).toMatch(/^scale\([\d.]+\)$/)
})

it('floats from a point in a layer that cannot be tapped or read, and cleans up after itself', () => {
  vi.useFakeTimers()
  const el = float('🔥', { x: 100, y: 500 }, { size: 40, durationMs: 1000 })!
  expect(el.textContent).toBe('🔥')
  expect(el.style.left).toBe('80px')
  expect(el.style.top).toBe('480px')
  expect(layer()!.getAttribute('aria-hidden')).toBe('true')
  expect((layer() as HTMLElement).style.pointerEvents).toBe('none')
  vi.advanceTimersByTime(1001)
  expect(layer()).toBeNull()
})

it('floats from the middle of an element, and keeps the emoji inside the window', () => {
  const button = document.createElement('button')
  button.getBoundingClientRect = () => ({ left: 5, top: 300, width: 10, height: 40 }) as DOMRect
  expect(float('👏', button, { size: 40 })!.style.cssText).toContain('left: 0px; top: 300px')
})

it('launches no more than fit on a screen at once', () => {
  const made = Array.from({ length: MAX_FLOATING + 5 }, () => float('😮', { x: 10, y: 10 }))
  expect(made.filter(Boolean)).toHaveLength(MAX_FLOATING)
})

it('pops a button with the animation the browser offers, and does nothing without it', () => {
  const button = document.createElement('button')
  expect(() => pop(button)).not.toThrow()
  const animate = vi.fn()
  Object.assign(button, { animate, getAnimations: () => [] })
  pop(button)
  expect(animate).toHaveBeenCalledOnce()
})
