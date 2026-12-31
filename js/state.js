"use strict";

/* ============================================================
 * state.js — global game state, modes, and the state machine
 *
 * Game states: "MENU" | "LEVELS" | "DEMO" | "PLAYING" |
 *              "LEVEL_FAILED" | "GAME_OVER" | "LEVEL_FINISHED"
 * (switched via setState; overlays live in index.html)
 *
 * Hand modes: "open" -> (hold click) "grab" -> (release) "closed"
 *           -> (0.3 s) "open"
 *
 * Batu states: "ground" -> (touched while grabbing) "stuck"
 *            -> (release click) "inHand"
 *            -> (space charge + release) "thrown"
 *            -> (caught | stuck | lands) -> "inHand" | "stuck" | "ground"
 * ============================================================ */

/* ---------- Game state ---------- */

let gameState = "MENU"; // "MENU" | "LEVELS" | "DEMO" | "PLAYING" | "LEVEL_FAILED" | "GAME_OVER" | "LEVEL_FINISHED"

// Active level number (null = playground); drives tracker values and
// which level rules are enforced.
let activeLevel = null;

// Level fail sequence: triggered when a level rule is broken (e.g. a
// thrown batu is not caught in time). Freezes the game, flashes red,
// then restarts the level.
const fail = {
  timer: 0, // > 0 while the fail sequence is running
  flash: 0, // 0..1 red overlay intensity
};

// True while the level-reset scramble launch is still airborne — those
// batu are not "your throw", so them landing is not a rule violation.
let scrambleGrace = false;

// Play/level tracker values — level modes set these programmatically.
// nextDrop: stones to set down this turn (Buah Lima: toss 1 holding 4,
// drop those 4, catch the falling one; toss again and sweep all 4 up).
const playground = {
  toss: 1, // batu tossed per space release
  nextGrab: 1, // batu the player must grab after tossing
  nextDrop: 4, // batu to set down this turn (Buah Lima sequence)
};

// R-resets remaining in the current level attempt. Refilled to
// RESETS_MAX whenever a level starts/restarts; unlimited (displayed
// as "-") in Playground.
let resetsLeft = RESETS_MAX;

/* ---------- Play entities ---------- */

const pointer = { x: 0, y: 0 };

const hand = {
  x: 0,
  y: 0,
  // "open" | "grab" | "closed" — see the state notes at the top.
  mode: "open",
  closeTimer: 0, // countdown while mode is "closed"
};

let batu = []; // all stones on the board
let particles = []; // transient dust puffs from batu landings
let spaceHeld = false; // true while Space is held (input state)

// Throw-strength meter: a yellow indicator sweeps across a full
// green-yellow-red gradient, accelerating the longer Space is held.
// It STOPS at the right end (full strength) instead of bouncing.
// Wherever the indicator sits when Space is released is the throw
// strength (0..1).
const meter = {
  active: false, // true while Space is held with batu on the palm
  value: 0, // 0..1 indicator position == throw strength when released
  vel: 0.5, // indicator speed (units/s), sign = direction
  holdTime: 0, // seconds spent charging this hold
};

// Infinite run scoring: the run total (sum of per-level awards) and
// how long the CURRENT level has been running (its award decays with
// elapsed time — see onLevelWin in mechanics.js).
const score = {
  total: 0, // run score across all cleared levels
  levelStartTime: 0, // performance.now() when the current level began
};

/* ---------- State machine ---------- */

// Plain numeric label. 0 means "not applicable" and renders as "-".
// (The Buah Tiga "X OR Y" convention is unused in the playground —
// rules don't matter there — and will return when level modes are
// implemented.)
function countLabel(n) {
  return n === 0 ? "-" : String(n);
}

// The strength meter is canvas-drawn but the toolbar is HTML above the
// canvas, so "meter in front" is achieved by fading the toolbar out
// while charging (and making it unclickable during the fade).
function setMeterActive(active) {
  meter.active = active;
  refreshToolbarDucking();
}

// Toolbar ducking: the toolbar fades out while the player is charging
// a throw OR holding a grab, so the canvas action is unobstructed.
// Both conditions are checked together — releasing one shouldn't
// un-hide the toolbar if the other is still held.
function refreshToolbarDucking() {
  const ducked = meter.active || hand.mode === "grab";
  document.getElementById("pg-toolbar").classList.toggle("ducked", ducked);
}

function updateTrackerDisplay() {
  document.getElementById("toss-value").textContent = countLabel(playground.toss);
  // In playground the grab/drop trackers are meaningless (rule-free);
  // in level modes they show the level's requirements.
  const freePlay = gameState === "PLAYING" && activeLevel === null;
  const dash = freePlay ? "-" : null;
  document.getElementById("grab-value").textContent =
    dash ?? countLabel(playground.nextGrab);
  document.getElementById("drop-value").textContent =
    dash ?? countLabel(playground.nextDrop);
  // Resets are unlimited in playground ("-"); levels show the count.
  document.getElementById("reset-value").textContent = freePlay
    ? "-"
    : String(resetsLeft);
}

// Fill the Game Over screen's score readout with the finished run's
// total (called right before switching to GAME_OVER).
function updateGameOverDisplay() {
  document.getElementById("gameover-score-value").textContent = score.total;
}

function setState(state) {
  gameState = state;
  document.getElementById("menu-screen").classList.toggle("hidden", state !== "MENU");
  document.getElementById("levels-screen").classList.toggle("hidden", state !== "LEVELS");
  document.getElementById("gameover-screen").classList.toggle("hidden", state !== "GAME_OVER");
  document.getElementById("finished-screen").classList.toggle("hidden", state !== "LEVEL_FINISHED");
  // Playground toolbar is play-mode only; the tracker shows in every
  // play mode (including an Infinite run's GAME_OVER moment). The DEMO
  // state hides both — the scripted intro is a clean, minimal view.
  const inGameForToolbar = state === "PLAYING" || state === "LEVEL_FAILED";
  document.getElementById("playground-ui").classList.toggle("hidden", !inGameForToolbar);
  // Add/remove batu is a Playground-only tool — board size is fixed by
  // the level in level modes. The Back button stays for both.
  const inLevel = activeLevel !== null;
  document.getElementById("btn-add-batu").classList.toggle("hidden", inLevel);
  document.getElementById("btn-remove-batu").classList.toggle("hidden", inLevel);
  // HUD tracker + toolbar show in every play mode; the player-tunable
  // toss stepper is playground-only (levels set it programmatically).
  const inGame = state === "PLAYING" || state === "LEVEL_FAILED";
  document.getElementById("tracker").classList.toggle("hidden", !inGame);
  document.getElementById("row-toss").classList.toggle("hidden", !(inGame && activeLevel === null));
  // The hand-cursor only makes sense while playing (the demo drives
  // the hand itself, so the cursor stays visible-neutral).
  const cursorless = inGame || state === "DEMO";
  canvas.style.cursor = cursorless ? "none" : "default";
  // Re-render tracker values — they depend on the active mode.
  updateTrackerDisplay();
  // En. Encik: greets on the menu, stays hidden in Playground and on
  // the level-select screen. (Level tutorials are fired by startLevel.)
  // He lives bottom-right in every scene; the tracker owns bottom-left.
  if (state === "MENU") {
    encikSpeak();
  } else if (
    state === "LEVELS" ||
    state === "GAME_OVER" ||
    state === "LEVEL_FINISHED" ||
    (state === "PLAYING" && activeLevel === null)
  ) {
    encikHide();
  }
}
