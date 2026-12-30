/** The longest a float takes to rise and fade, in milliseconds. */
export const FLOAT_MS = 3_600
/** The most floating at once. More reads as spam. */
export const MAX_FLOATING = 12

export type FloatLane = { phase: number; spin: -1 | 1; durationMs: number }

/** A sway, spin and speed for one float, spread out so neighbors in `key` look unalike. Pure. */
export function floatLane(key: number, durationMs = FLOAT_MS): FloatLane {
  const a = ((key * 2654435761) >>> 0) % 1000
  const b = ((key * 40503 + 7919) >>> 0) % 1000
  const c = ((key * 1103515245 + 12345) >>> 0) % 1000
  return { phase: (b / 1000) * Math.PI * 2, spin: a % 2 === 0 ? 1 : -1, durationMs: Math.round(durationMs * (0.72 + (c / 1000) * 0.28)) }
}

export type FloatFrame = { offset: number; opacity: number; transform: string }

/**
 * The keyframes of one float: a pop at launch, a slow sway on the way up,
 * gone before the top. With `still`, it pops and fades in place.
 */
export function floatFrames({ rise, size, lane, still = false, steps = 24 }: { rise: number; size: number; lane: FloatLane; still?: boolean; steps?: number }): FloatFrame[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const p = i / steps
    // Fast off the bottom, slowing toward the top, like something lighter than air.
    const climb = 1 - (1 - p) * (1 - p)
    const pop = p < 0.1 ? 0.5 + (p / 0.1) * 0.65 : p < 0.22 ? 1.15 - ((p - 0.1) / 0.12) * 0.15 : 1
    const opacity = p < 0.06 ? p / 0.06 : p < 0.72 ? 1 : 1 - (p - 0.72) / 0.28
    const wave = Math.sin(p * Math.PI * 2.5 + lane.phase)
    const n = (v: number) => Math.round(v * 100) / 100
    const transform = still
      ? `scale(${n(pop)})`
      : `translate(${n(wave * size * 0.45)}px, ${n(-rise * climb)}px) rotate(${n(wave * 10 * lane.spin)}deg) scale(${n(pop)})`
    return { offset: p, opacity: n(opacity), transform }
  })
}

export type FloatOptions = {
  /** How big the emoji is, in pixels. Default: scaled to the window, 36 to 64. */
  size?: number
  /** How far it climbs, in pixels. Default: to the top of the window. */
  rise?: number
  /** The longest a float lasts, in milliseconds. Default `FLOAT_MS`. */
  durationMs?: number
  /** Hold before launching, in milliseconds, for later floats of one volley. */
  delayMs?: number
  /** Pop and fade in place instead of traveling. Default: the visitor's reduced-motion setting. */
  still?: boolean
}

type Point = { x: number; y: number }
const LAYER = 'data-reactions-layer'
let launched = 0

const center = (from: Element | Point): Point => {
  if (!('getBoundingClientRect' in from)) return from
  const r = from.getBoundingClientRect()
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
}

function layer(doc: Document): HTMLElement {
  const found = doc.querySelector<HTMLElement>(`[${LAYER}]`)
  if (found) return found
  const made = doc.createElement('div')
  made.setAttribute(LAYER, '')
  made.setAttribute('aria-hidden', 'true')
  made.style.cssText = 'position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:2147483647'
  doc.body.append(made)
  return made
}

/**
 * Floats an emoji up the window from an element, or from a point in viewport
 * coordinates such as a tap's `clientX` and `clientY`. It is decoration:
 * hidden from screen readers and never in the way of the next tap. Returns
 * the floating element, or null when nothing was launched (no document, or
 * `MAX_FLOATING` already in flight).
 */
export function float(emoji: string, from: Element | Point, options: FloatOptions = {}): HTMLElement | null {
  if (typeof document === 'undefined') return null
  const view = document.defaultView
  const [width, height] = [view?.innerWidth ?? 0, view?.innerHeight ?? 0]
  const host = layer(document)
  if (host.childElementCount >= MAX_FLOATING) return null

  const size = options.size ?? Math.round(Math.min(64, Math.max(36, Math.min(width, height) * 0.11)))
  const at = center(from)
  const left = Math.min(Math.max(0, width - size), Math.max(0, at.x - size / 2))
  const top = at.y - size / 2
  const lane = floatLane(++launched, options.durationMs)
  const still = options.still ?? Boolean(view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

  const el = document.createElement('span')
  el.textContent = emoji
  el.style.cssText = `position:absolute;left:${left}px;top:${top}px;width:${size}px;height:${size}px;font-size:${size * 0.82}px;line-height:${size}px;text-align:center;opacity:0;will-change:transform,opacity;text-shadow:0 2px 14px rgba(0,0,0,.35)`
  host.append(el)

  const done = () => {
    el.remove()
    if (!host.childElementCount) host.remove()
  }
  const duration = still ? Math.min(lane.durationMs, 900) : lane.durationMs
  const frames = floatFrames({ rise: options.rise ?? Math.max(0, top), size, lane, still })
  if (typeof el.animate === 'function') el.animate(frames, { duration, delay: options.delayMs ?? 0, easing: 'linear', fill: 'both' }).finished.then(done, done)
  else setTimeout(done, duration + (options.delayMs ?? 0))
  return el
}

/** A quick pop on the tapped button, so the button throws and the emoji goes. A tap mid-pop restarts it. */
export function pop(button: Element, scale = 1.3): void {
  if (typeof button.animate !== 'function') return
  for (const a of button.getAnimations?.() ?? []) if (a.id === 'reactions-pop') a.cancel()
  button.animate([{ transform: 'scale(1)' }, { transform: `scale(${scale})`, offset: 0.4 }, { transform: 'scale(1)' }], { duration: 230, easing: 'ease-out', id: 'reactions-pop' })
}
