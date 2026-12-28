"use strict";

/* ============================================================
 * config.js — every tunable number in one place
 *
 * Designers: this is the file to tweak. Sizes, speeds, physics,
 * windows, limits — all gameplay feel knobs live here.
 * ============================================================ */

/* ---------- Hand ---------- */

const HAND_SIZE = 220; // on-screen size (px) of the square hand sprite
const HAND_FOLLOW_SPEED = 14; // higher = snappier, lower = floatier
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

/* ---------- En. Encik (menu mascot) ---------- */

const ENCIK_LINES = [
  "This is W game come play",
  "If you win i give 10 robux",
  "why my water bill so expesive this month bruh",
  "i bought all the batu seremban for only RM99",
];
const ENCIK_SPRITES = [
  "assets/characters/Huh.png",
  "assets/characters/Thumbs-up.png",
  "assets/characters/Point.png",
];
// Random jitter duration range (ms) each time he speaks.
const ENCIK_SPEAK_MIN = 1000;
const ENCIK_SPEAK_MAX = 2000;

// Tutorial speech for Buah Satu (pose index into ENCIK_SPRITES:
// 0 = Huh, 1 = Thumbs-up, 2 = Point). Line 1 holds ~5 s before line 2.
const ENCIK_TUTORIAL_SATU = [
  { text: "For buah satu, you have to throw one and catch one before the thrown batu lands", pose: ENCIK_SPRITES[2], holdAfter: 5000 },
  { text: "Do this until all batu is in your hands", pose: ENCIK_SPRITES[1] },
];

// Fail advice (shown right when the rule is broken).
const ENCIK_ADVICE_DROP = "Don't drop a thrown batu";
const ENCIK_ADVICE_OVERGRAB = "Don't grab more than needed";

// If the player is idle this long (s) in a level, Encik repeats the
// tutorial speech.
const ENCIK_IDLE_REPEAT = 12;
