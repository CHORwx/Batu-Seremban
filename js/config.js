"use strict";

/* ============================================================
 * config.js — every tunable number in one place
 *
 * Designers: this is the file to tweak. Sizes, speeds, physics,
 * windows, limits — all gameplay feel knobs live here.
 * ============================================================ */

/* ---------- Hand ---------- */

const HAND_SIZE = 220; // on-screen size (px) of the square hand sprite
// Base follow speed; overridden by the settings-page sensitivity
// (batuSerembanSettings.sensitivity, 1..10) when one is saved.
let HAND_FOLLOW_SPEED = 14;

try {
  const savedSettings = JSON.parse(
    localStorage.getItem("batuSerembanSettings")
  );

  if (savedSettings && Number.isFinite(Number(savedSettings.sensitivity))) {
    const sensitivity = Math.max(
      1,
      Math.min(10, Number(savedSettings.sensitivity))
    );

    HAND_FOLLOW_SPEED = 2 + sensitivity * 2.4;
  }
} catch (error) {
  console.warn("Could not load mouse sensitivity:", error);
}
const HOLD_CLOSE_DURATION = 0.3; // s the closed sprite shows after a grab release

// Rectangle hitbox for the OPEN palm, fitted to the open-hand sprite.
const HAND_HITBOX_W = HAND_SIZE * 0.62;
const HAND_HITBOX_H = HAND_SIZE * 0.74;

// Thin rectangle hitbox for the GRAB sprite (side-view hand): wide and
// shallow, matching the stretched finger shape. Tweak to feel right.
const GRAB_HITBOX_W = HAND_SIZE * 0.26;
const GRAB_HITBOX_H = HAND_SIZE * 0.82;

// Sticky region of the grab sprite: only its LEFT side catches batu.
// Fraction of the grab hitbox width (from the left edge inward).
const STICK_ZONE_FRACTION = 0.5;

// Resting slots on the open palm, clustered close together but without
// exact overlap, so held batu read as one handful yet stay countable.
const HOLD_SLOTS = [
  { x: -40, y: -16 },
  { x: -20, y: 18 },
  { x: 0, y: -26 },
  { x: 20, y: 18 },
  { x: 40, y: -16 },
];

/* ---------- Batu ---------- */

// On-screen draw size (px) of a batu sprite (1000x1000 source images).
const BATU_SIZE = 64;
// Circle radius used for overlap/hitbox tests against a batu.
const BATU_RADIUS = 26;
// How many batu spawn at game start.
const BATU_COUNT = 5;
// Playground board limits for the add/remove batu buttons.
const BATU_MIN = 5;
const BATU_MAX = 11;

// The first four batu each get a unique sprite; any further batu reuse
// one of the four sprites with a hue shift applied (see assets.js).
const BATU_SPRITE_FILES = [
  "assets/batu/Batu 1.png",
  "assets/batu/Batu 2.png",
  "assets/batu/Batu 3.png",
  "assets/batu/Batu 4.png",
];
// Hue rotations (degrees) applied to sprites for batu beyond the first
// four. Hue-shifting preserves luminance, so black outlines stay black.
const BATU_HUE_SHIFTS = [120, 240, 60, 300, 180];

/* ---------- Throw physics ---------- */

// Raised gravity: throws feel faster/snappier. Throw speed is derived
// from this constant (vz = sqrt(2 * g * h)), so strength automatically
// compensates — peak heights stay the same, flights just happen quicker.
const GRAVITY = 3600; // px/s^2 pulling a thrown batu's z back to 0
const THROW_HEIGHT_MIN = 140; // z peak at zero charge
const THROW_HEIGHT_MAX = 720; // z peak at full charge
const MAX_SCATTER = 460; // landing scatter radius (px) at full charge
const THROW_GRACE = 0.3; // s after a throw during which it can't be caught

// Random spin speed (rad/s) magnitude given to a thrown batu.
const MAX_SPIN_SPEED = 6;

// Volley spread: each thrown batu's angle deviates from the volley's
// base direction by at most this (radians). PI/6 = 30° half-cone,
// so a 3-batu volley spans at most 60° — same general direction.
const VOLLEY_CONE = Math.PI / 6;

// Strength jitter (0..1) between batu in one volley. 0.12 means each
// stone's peak height differs a touch, staggering their fall times.
const VOLLEY_STRENGTH_JITTER = 0.12;

/* ---------- Catching ---------- */

const CATCH_MIN_Z = 40; // batu must be at least this high (z) to be catchable
const CATCH_MAX_Z = 340; // ...but no higher than this when caught (falling fast)
const STICK_MAX_Z = 300; // a thrown batu only sticks to a grab hand below this z

/* ---------- Strength meter ---------- */

const METER_BASE_ACCEL = 0.9; // indicator accel (units/s^2) at hold start
const METER_ACCEL_GROWTH = 1; // extra accel per second of holding
const METER_START_SPEED = 1; // indicator speed (units/s) when the sweep starts
const METER_MAX_VIBRATION = 4; // px of shake amplitude at full strength

/* ---------- Dust particles ---------- */

// Dust puff when a batu lands on the ground.
const DUST_COUNT = 10; // particles per landing
const DUST_MIN_SPEED = 40, DUST_MAX_SPEED = 160; // px/s outward
const DUST_LIFETIME = 0.6; // s until fully faded
const DUST_SIZE = 7; // base particle radius (px)

/* ---------- Level rules ---------- */

const FAIL_FREEZE_TIME = 1.2; // s of frozen red flash before a level restarts

// How many R-resets the player gets per level attempt. Refilled every
// time a level starts or restarts. Playground ignores this (infinite).
const RESETS_MAX = 3;

/* ---------- Demo tutorial (scripted slow-mo intro) ---------- */

// When entering a level, the system plays a one-time scripted demo:
// it takes control of the hand and walks through grab -> charge ->
// throw -> grab -> catch in slow motion, with Encik narrating each
// step. Afterwards the level resets and control returns to the player.

// Physics time-scale during the demo — everything moves at 1/4 speed.
const DEMO_TIMESCALE = 0.25;

// Real-time duration (ms) of each demo phase.
const DEMO_PHASE_MS = {
  GRAB: 3000,        // grab batu 1 and put it into hand
  CHARGE: 3000,      // charge the throw (releases at the end)
  GRAB2: 3000,       // grab batu 2 while batu 1 is airborne
  CATCH: 2000,       // catch the airborne batu
  FINISH: 3000,      // "good luck" line, then control returns
};

// Where the two demo batu sit, as fractions of the window size.
const DEMO_BATU_SPACING = 0.22; // horizontal gap between the two batu

// Level registry: rules per buah stage, following the official Batu
// Seremban sequence. nextGrab = stones to pick up from the floor per
// toss (Buah Tiga does 1 then 3; Buah Empat sweeps all 4). nextDrop is
// reserved for Buah Lima (place stones down, then catch + sweep).
// demo: true marks levels that open with the scripted slow-mo intro
// (Buah Satu only — later buah rely on Encik's spoken tutorial).
// Levels with rules: null are not configured yet and are EXCLUDED from
// the Infinite random pool (and still disabled on the Levels screen).
// Adding a level here automatically adds it to the Infinite pool.
const LEVELS = {
  1: { toss: 1, nextGrab: 1, nextDrop: 0, tutorial: "tutorial1", demo: true },
  // Buah Dua: two tosses. nextGrab is the quota for the FIRST toss's
  // floor pick; mechanics.js raises it to 2 once the ibu batu is thrown
  // (level 2 uses the live tracker). Buah Satu keeps nextGrab fixed at
  // its quota, so only level 2 mutates it.
  2: {
    toss: 1,
    nextGrab: 1,
    nextDrop: 0,
    liveGrabTracker: true,
    tutorial: "tutorial2",
  },
  3: null,
  3: null,
  4: null,
  5: null,
};

// The buah names shown on the Levels screen, by level number.
const LEVEL_NAMES = {
  1: "Buah Satu",
  2: "Buah Dua",
  3: "Buah Tiga",
  4: "Buah Empat",
  5: "Buah Lima",
};

/* ---------- Infinite mode ---------- */

// When true, the current run is an Infinite run: passing a level chains
// into a new random level; failing one ends the run (Game Over screen).
let infiniteMode = false;

// Infinite scoring: each cleared level awards
//   max(0, INFINITE_SCORE_MAX - elapsedSeconds)
// i.e. a fixed ceiling minus how long the level took. The run total is
// the sum across all chained levels.
const INFINITE_SCORE_MAX = 100; // points for an instant clear


/* ---------- En. Encik (menu mascot) ---------- */

// Menu lines are translation keys (see language.js); the current
// language resolves them at display time.
const ENCIK_LINES = [
  "encik1",
  "encik2",
  "encik3",
  "encik4",
  "encik5",
  "encik6",
];
const ENCIK_SPRITES = [
  "assets/characters/Huh.png",
  "assets/characters/Thumbs-up.png",
  "assets/characters/Point.png",
  "assets/characters/Shocked.png",
];
// Level speech: every line shows for exactly this long (ms), no
// matter the text length.
const ENCIK_LINE_TIME = 3000;

// Menu speech rhythm: he SPEAKS (jittering) for 2 s, pauses silently
// for 3 s (staying visible, bubble hidden), then moves to the next
// line — forever.
const ENCIK_MENU_SPEAK_TIME = 2000;
const ENCIK_MENU_PAUSE_TIME = 3000;

// Fail advice (shown right when the rule is broken) — translation keys.
const ENCIK_ADVICE_DROP = "adviceDrop";
const ENCIK_ADVICE_OVERGRAB = "adviceOvergrab";
const ENCIK_ADVICE_KNOCK = "adviceKnock";
// Said when the player catches the tossed ibu before picking up the
// volley's full floor quota (under-grab).
const ENCIK_ADVICE_UNDERGRAB = "adviceUndergrab";

// Said when the player presses R with no resets left.
const ENCIK_ADVICE_NORESET = "adviceNoreset";

// Said when the player grabs from the floor while no batu is airborne
// (the legal grab window is: toss -> catch).
const ENCIK_ADVICE_NOTOSS = "adviceNotoss";

// Infinite mode announcements — {level} is replaced with the buah name
// after translation.
const ENCIK_INFINITE_START = [
  { text: "infiniteStart1", pose: ENCIK_SPRITES[2] },
  { text: "infiniteStart2", pose: ENCIK_SPRITES[1] },
];
const ENCIK_INFINITE_CONGRATS = [
  { text: "infiniteCongrats1", pose: ENCIK_SPRITES[1] },
  { text: "infiniteCongrats2", pose: ENCIK_SPRITES[2] },
];

// Level tutorial fallback: per-level text comes from LEVELS[n].tutorial
// (a translation key); this is used if a level config omits it.
const ENCIK_TUTORIAL_FALLBACK = [
  { text: "tutorialFallback1", pose: ENCIK_SPRITES[2] },
  { text: "tutorialFallback2", pose: ENCIK_SPRITES[1] },
];

// Level tutorial pacing (ms), one entry per line above: line 1 is the
// rule explanation, so it speaks for 3 s then pauses silently 2 s (5 s
// total to read); line 2 is the short reminder — 2 s speak, 1 s pause.
const ENCIK_TUTORIAL_TIMING = [
  { speak: 3000, pause: 2000 },
  { speak: 2000, pause: 1000 },
];

// Build the two-line level tutorial speech for a buah stage: line 1 is
// the level's rule text (LEVELS[n].tutorial or the fallback), line 2
// the shared goal. Both get the slow speak-then-pause pacing above so
// players can read the rules. {level} is substituted at display time.
function levelTutorialLines(n) {
  const rules = LEVELS[n] || {};
  const levelName = LEVEL_NAMES[n] || `Level ${n}`;
  return [
    {
      text: rules.tutorial || ENCIK_TUTORIAL_FALLBACK[0].text,
      values: { level: levelName },
      pose: ENCIK_TUTORIAL_FALLBACK[0].pose,
      speakMs: ENCIK_TUTORIAL_TIMING[0].speak,
      pauseMs: ENCIK_TUTORIAL_TIMING[0].pause,
    },
    {
      text: ENCIK_TUTORIAL_FALLBACK[1].text,
      pose: ENCIK_TUTORIAL_FALLBACK[1].pose,
      speakMs: ENCIK_TUTORIAL_TIMING[1].speak,
      pauseMs: ENCIK_TUTORIAL_TIMING[1].pause,
    },
  ];
}

// If the player is idle this long (s) in a level, Encik repeats the
// tutorial speech.
const ENCIK_IDLE_REPEAT = 12;
