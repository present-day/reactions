# @present-day/reactions

Emoji reactions for the web. A tap pops the button and floats the emoji up
from under the thumb. Behind that are the three pieces a live reaction bar
needs: a rate limit, a tap batcher and a rolling mood count.

No framework and no dependencies. The motion uses the Web Animations API, so
there is no stylesheet to load.

```sh
npm install @present-day/reactions
```

## Float an emoji

```js
import { float, pop } from '@present-day/reactions'

button.addEventListener('click', (event) => {
  pop(button)
  float('🔥', { x: event.clientX, y: event.clientY })
  // then save or send the reaction however your app does
})
```

`float(emoji, from, options?)` takes an element or a point in viewport
coordinates. Keyboard taps have no point, so pass the button itself there.

| Option | Default | What it does |
| --- | --- | --- |
| `size` | 36 to 64, by window size | Emoji size in pixels |
| `rise` | To the top of the window | How far it climbs, in pixels |
| `durationMs` | `3600` | The longest a float lasts. Each one varies a little |
| `delayMs` | `0` | Hold before launching, for a volley |
| `still` | The visitor's reduced-motion setting | Pop and fade in place, with no travel |

At most 12 float at once; `float` returns `null` for the rest. The floats sit
in a fixed layer that is hidden from screen readers and passes taps through.
On a server, `float` does nothing.

`floatLane(key)` and `floatFrames(...)` are the pure math behind it, exported
for drawing the same motion somewhere else, such as a canvas.

## Limit, batch and count

These have no DOM in them and run anywhere.

```js
import { ReactionBatcher, ReactionGate, moodOf } from '@present-day/reactions'

// On the sender: tap as fast as you like, send at most one message per window.
const taps = new ReactionBatcher({ windowMs: 800, maxCount: 20 })
const now = taps.tap('🔥', Date.now())   // { e, n: 1 } to send now, or null
const later = taps.flush(Date.now())     // counted taps, once taps.dueAt() has passed

// On the receiver: a burst of 3, then one per interval, for each sender.
const gate = new ReactionGate({ intervalMs: 800, burst: 3 })
if (gate.admit(senderId, Date.now())) show(reaction)

// For a display: what the last few seconds felt like.
const { counts, total, dominant } = moodOf(['🔥', '👏', '😮'], events, Date.now(), 8000)
```

`ReactionGate` limits each sender id. It cannot stop someone who makes up a
new id for every message, so pair it with a limit by network address when
reactions are saved.

## Contributing

Commits here do not credit AI agents: no `Co-authored-by` or "Generated with"
lines naming one. `bun install` sets up a hook that stops such a commit, and
CI checks every commit again.

## License

MIT
