# Batu Seremban 🪨

A 2D top-down browser game based on the traditional Malaysian game
*Batu Seremban* (five stones). Toss stones into the air, grab stones
from the ground, and catch the falling stone with your open hand.

**How to run:** just open `index.html` in a browser. No server, no
build tools, no `npm install` — the whole project is plain HTML/CSS/
vanilla JavaScript. (Internet is only needed for the Google Font; the
game falls back gracefully offline.)

## Project structure

```
index.html        Entry point: the <canvas> + all HTML UI overlays
style.css         All styling: menus, buttons, HUD, mascot, animations
js/               Game code, split by responsibility (load order matters!)
  config.js       EVERY tunable number — sizes, speeds, physics, limits
  state.js        Game states, hand/batu states, state machine (setState)
  assets.js       Canvas setup + image loading (hand, batu, hue-tinting)
  batu.js         Stone creation and board layout
  input.js        Mouse/touch/keyboard handlers (all gated on game state)
  mechanics.js    THE RULES: grab, pickup, throw, catch, fail, reset
  effects.js      Dust particles + En. Encik the mascot
  backgrounds.js  Wooden table (procedural) + kampung menu image
  render.js       All canvas drawing (layer order documented inside)
  main.js         Game loop, level startup, button wiring (entry point)
assets/
  hand/           Open.png, Grab.png, Close.png (hand sprites)
  batu/           Batu 1–4.png (stone sprites; extras get hue-shifted)
  backgrounds/    kampung.jpg (menu background)
  characters/     Huh.png, Thumbs-up.png, Point.png (En. Encik)
```

## How to play

- **Move the hand:** mouse / touch
- **Grab:** hold click — the open hand becomes a grab; batu touched by
  its (left-side) hitbox stick to it. Release to pull them into the palm.
- **Throw:** hold **Space** to charge the strength meter (it sweeps
  faster the longer you hold, and stops at full power). Release to
  throw. Where the indicator is = the strength.
- **Catch:** with an open hand, a falling stone glows gold when it is
  catchable — position the hand under it while it descends.
- **R:** scramble-reset the board (all batu launched from the centre).

### Modes

- **Playground** — free play. Toss count is player-tunable (1–5) with
  the −/+ buttons; board size 5–11 batu via the toolbar.
- **Levels** — Buah Satu (toss 1 → grab 1 → catch the toss) and Buah
  Dua (toss the ibu → grab 2 together → catch; then toss again, grab
  the last 2, catch) are playable. Level fails if a tossed stone lands
  uncaught, if you grab more or fewer stones than the toss's quota
  before catching, or if you touch other stones while picking. Buah
  Tiga–Lima are placeholders for future work.

## Where to contribute (good first tasks)

1. **Levels (buah tiga–lima)** — copy the pattern in `startLevel()` in
   `js/main.js` and the fail rule in `updateBatu()` in
   `js/mechanics.js`. The tracker values (`toss`, `nextGrab`,
   `nextDrop`) are already plumbed through `js/state.js`; Buah Dua
   shows how to update the grab quota live (see `liveGrabTracker` in
   `js/config.js` and `throwBatu()` in `js/mechanics.js`).
2. **Win conditions** — levels can currently only fail. Buah Satu is
   won when all stones are gathered onto the palm.
3. **Infinite & Settings modes** — buttons exist in the menu, wired to
   nothing yet.
4. **Sound** — nothing is wired up yet; `hit impact.mp3` etc. exist in
   the original asset collection if you want to copy them in.

## Rules of the codebase (please read AGENTS.md too)

- Pure vanilla JS. No frameworks, no build tools, no ES modules — the
  game must run by double-clicking `index.html`. Scripts are plain
  `<script>` tags loaded in dependency order (config → state → assets
  → entities → gameplay → presentation → main). If you add a file,
  add its tag in the right spot in `index.html`.
- All tunable numbers live in `js/config.js` — tweak feel there, not
  scattered through the code.
- Menus/HUD are HTML overlays (`index.html` + `style.css`), never drawn
  inside the canvas.
- Comments explain the math (z-height physics, catch windows, scatter
  formulas) — keep them updated when you change the numbers.

## Debugging tip

If something breaks, open the browser console first (F12). Runtime
errors (a misspelled variable, a missing element id) show up there in
red with the file and line number.
