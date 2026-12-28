# Project Overview
A 2D top-down browser game based on the traditional Malaysian game **Batu Seremban**. Players control a hand from a top-down view to toss stones ("batu") high into the air, pick up or interact with stones on the ground if applicable, and move the hand underneath the falling stone to catch it when it drops low.

## Tech Stack & Libraries
- Pure **HTML5 (`<canvas>`), CSS3, and vanilla ES6+ JavaScript**.
- **No package managers (`npm`), no Node.js, and no build tools.** The game must run by opening `index.html` directly in a browser.
- **CDN libraries are allowed** only for lightweight visual/UI polish (e.g., Google Fonts, Lucide Icons, Canvas Confetti) or if explicitly requested. Ask before adding any heavy game framework.

## Project Structure
- `index.html` - Entry point containing the game `<canvas>` and HTML/CSS UI overlays (menu, HUD, end screen).
- `style.css` - All UI styling, menus, buttons, typography, animations, and responsive layout.
- `script.js` - Game state machine, game loop, input handling, stone physics (X, Y, and Z height), collision/catch detection, and Canvas rendering.

## Game Mechanics & 2D Top-Down Physics
- **Perspective & Height (Z-axis illusion):** Because the camera is top-down, simulate vertical height using a `z` value (altitude) for each stone:
  - `z = 0` means the stone is resting on the ground/mat.
  - Higher `z` values mean the stone is higher in the air: visually scale the stone **larger** and offset its **shadow** slightly to sell the depth.
  - Apply gravity to `z` velocity (`vz`) each frame so tossed stones rise, peak, and fall back down to `z = 0`.
- **Catch Detection System:**
  - Use simple 2D distance/circle-or-rectangle overlap detection between the player's **hand** and the **falling stone**.
  - A stone can **only be caught** when it is within the low "catchable height window" (e.g., `z` is low and falling, `vz < 0`) **and** the player's hand is positioned underneath its `(x, y)` coordinates.
  - If a tossed stone hits `z = 0` without being caught, register it as a miss/drop.
- **Controls:**
  - Keep controls intuitive and responsive (mouse/touch movement to position the hand, click/tap or Spacebar to throw/catch).
  - Decouple input logic cleanly so both desktop (mouse/keyboard) and mobile (touch) can be supported easily.

## Game States & UI Screens
Use a clean state machine (e.g., `MENU`, `PLAYING`, `GAME_OVER` or `ROUND_CLEAR`) that toggles HTML/CSS overlays over the `<canvas>` so UI stays crisp and easy to style:
- **Start Menu Screen:** Game title (*Batu Seremban*), brief/clear how-to-play instructions, and a prominent **Play** button.
- **In-Game HUD:** Minimal and uncluttered—show current score, round/stage ("buah") if applicable, remaining lives/attempts, and a Pause/Restart option.
- **End Game Screen:** Final score (and high score saved via `localStorage`), win/lose status message, and **Play Again** / **Back to Menu** buttons.
- **UI Design Rules:**
  - Cater all menu and end-screen styling to a cohesive, warm, traditional-inspired aesthetic (or the specific color palette/vibe I request).
  - Never hardcode messy text-only menus inside the Canvas; build menus and end screens with semantic HTML and CSS positioned cleanly over the Canvas.

## Coding Rules & Workflow
- Organize `script.js` into clear, readable sections/functions: `init()`, `setState()`, `update(deltaTime)`, `render()`, `handleInput()`, and `resetGame()`.
- Use `requestAnimationFrame()` with delta time so physics and animations feel consistent across different screen refresh rates.
- Add brief comments explaining the `z`-height math and catch detection thresholds so they are easy to tweak.
- Keep changes minimal and focused on what I ask for. Do not overwrite working mechanics or redesign existing UI unless requested.
- After making changes, briefly tell me what to test in the browser (e.g., throw height, catch timing, menu transitions, edge cases).