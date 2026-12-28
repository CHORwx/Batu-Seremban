"use strict";

/* ============================================================
 * Batu Seremban — prototype
 * Stage: hand + batu with grab pickup, charge-throw, and catch,
 * plus a MENU state with an HTML overlay start screen.
 *
 * Game states: "MENU" | "PLAYING"
 * (set via setState; overlays live in index.html)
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

let gameState = "MENU"; // "MENU" | "LEVELS" | "PLAYING" | "LEVEL_FAILED"

// Active level mode (null in playground); drives tracker values.
let activeLevel = null;

// Level fail sequence: triggered when a level rule is broken (e.g. a
// thrown batu is not caught in time). Freezes the game, flashes red,
// then restarts the level.
const FAIL_FREEZE_TIME = 1.2; // s of frozen red flash before restart
const fail = {
  timer: 0, // > 0 while the fail sequence is running
  flash: 0, // 0..1 red overlay intensity
};

// True while the level-reset scramble launch is still airborne — those
// batu are not "your throw", so them landing is not a rule violation.
let scrambleGrace = false;

// Play/level tracker values — level modes will set these programmatically.
// nextDrop: stones to set down this turn (Buah Lima: toss 1 holding 4,
// drop those 4, catch the falling one; toss again and sweep all 4 up).
const playground = {
  toss: 1, // batu tossed per space release
  nextGrab: 1, // batu the player must grab after tossing
  nextDrop: 4, // batu to set down this turn (Buah Lima sequence)
};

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
  const toolbar = document.getElementById("pg-toolbar");
  toolbar.classList.toggle("ducked", active);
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
}

function setState(state) {
  gameState = state;
  document.getElementById("menu-screen").classList.toggle("hidden", state !== "MENU");
  document.getElementById("levels-screen").classList.toggle("hidden", state !== "LEVELS");
  document.getElementById("playground-ui").classList.toggle("hidden", state !== "PLAYING");
  // HUD tracker + toolbar show in every play mode; the player-tunable
  // toss stepper is playground-only (levels set it programmatically).
  const inGame = state === "PLAYING" || state === "LEVEL_FAILED";
  document.getElementById("tracker").classList.toggle("hidden", !inGame);
  document.getElementById("row-toss").classList.toggle("hidden", !(inGame && activeLevel === null));
  // The hand-cursor only makes sense while playing.
  canvas.style.cursor = inGame ? "none" : "default";
  // Re-render tracker values — they depend on the active mode.
  updateTrackerDisplay();
  // En. Encik greets us anew each time the menu is (re)loaded.
  if (state === "MENU") encikSpeak();
}

/* ---------- En. Encik (menu mascot) ---------- */

const ENCIK_LINES = [
  "This is W game come play",
  "If you win i give 10 robux",
  "why my water bill so expesive this month bruh",
  "i bought all the batu seremban for only RM99",
];

const ENCIK_SPRITES = ["assets/Huh.png", "assets/Thumbs-up.png", "assets/Point.png"];
// Random jitter duration range (ms) each time he speaks.
const ENCIK_SPEAK_MIN = 1000;
const ENCIK_SPEAK_MAX = 2000;

// Timer handle so re-entering the menu mid-speech restarts cleanly.
let encikTimer = null;

function encikSpeak() {
  const encik = document.getElementById("encik");
  const bubble = document.getElementById("encik-bubble");
  const text = document.getElementById("encik-text");
  const sprite = document.getElementById("encik-sprite");

  // Fresh random line + a different random pose each visit.
  const line = ENCIK_LINES[Math.floor(Math.random() * ENCIK_LINES.length)];
  const spriteSrc = ENCIK_SPRITES[Math.floor(Math.random() * ENCIK_SPRITES.length)];
  text.textContent = line;
  sprite.src = spriteSrc;

  bubble.classList.remove("hidden");
  encik.classList.add("speaking");

  clearTimeout(encikTimer);
  const speakTime = ENCIK_SPEAK_MIN + Math.random() * (ENCIK_SPEAK_MAX - ENCIK_SPEAK_MIN);
  encikTimer = setTimeout(() => {
    // He stops jittering but the bubble stays until the next visit.
    encik.classList.remove("speaking");
  }, speakTime);
}

/* ---------- Tunable constants ---------- */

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

// Resting slots on the open palm, clustered close together but without
// exact overlap, so held batu read as one handful yet stay countable.
const HOLD_SLOTS = [
  { x: -40, y: -16 },
  { x: -20, y: 18 },
  { x: 0, y: -26 },
  { x: 20, y: 18 },
  { x: 40, y: -16 },
];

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
// one of the four sprites with one of these tints layered on top.
const BATU_SPRITE_FILES = [
  "assets/Batu 1.png",
  "assets/Batu 2.png",
  "assets/Batu 3.png",
  "assets/Batu 4.png",
];
// Hue rotations (degrees) applied to sprites for batu beyond the first
// four. Hue-shifting preserves luminance, so black outlines stay black.
const BATU_HUE_SHIFTS = [120, 240, 60, 300, 180];

// Raised gravity: throws feel faster/snappier. Throw speed is derived
// from this constant (vz = sqrt(2 * g * h)), so strength automatically
// compensates — peak heights stay the same, flights just happen quicker.
const GRAVITY = 3600; // px/s^2 pulling a thrown batu's z back to 0
const THROW_HEIGHT_MIN = 140; // z peak at zero charge
const THROW_HEIGHT_MAX = 720; // z peak at full charge
const MAX_SCATTER = 460; // landing scatter radius (px) at full charge
const CATCH_MIN_Z = 40; // batu must be at least this high (z) to be catchable
const CATCH_MAX_Z = 340; // ...but no higher than this when caught (falling fast)
const STICK_MAX_Z = 300; // a thrown batu only sticks to a grab hand below this z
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

// Dust puff when a batu lands on the ground.
const DUST_COUNT = 10; // particles per landing
const DUST_MIN_SPEED = 40, DUST_MAX_SPEED = 160; // px/s outward
const DUST_LIFETIME = 0.6; // s until fully faded
const DUST_SIZE = 7; // base particle radius (px)

// Sticky region of the grab sprite: only its LEFT side catches batu.
// Fraction of the grab hitbox width (from the left edge inward).
const STICK_ZONE_FRACTION = 0.5;

/* ---------- Canvas setup ---------- */

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

// Device pixel ratio handling so the hand stays crisp on HiDPI screens.
let DPR = 1;

function resizeCanvas() {
  DPR = window.devicePixelRatio || 1;
  canvas.width = window.innerWidth * DPR;
  canvas.height = window.innerHeight * DPR;
  // Drawing happens in CSS pixel units; the transform is set each frame.
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();

/* ---------- Hand assets ---------- */

const openImage = new Image();
openImage.src = "assets/Open.png";

const closeImage = new Image();
closeImage.src = "assets/Close.png";

const grabImage = new Image();
grabImage.src = "assets/Grab.png";

/* ---------- Batu assets ---------- */

const batuImages = BATU_SPRITE_FILES.map((src) => {
  const img = new Image();
  img.src = src;
  return img;
});

// Pre-rendered hue-shifted variants (built once each image finishes
// loading) so per-frame drawing stays a single cheap drawImage call.
const batuTinted = new Map(); // key: `${spriteIndex}_${shiftIndex}` -> canvas

function buildTintedSprite(spriteIndex, shiftIndex) {
  const img = batuImages[spriteIndex];
  if (!img.complete || !img.naturalWidth) return;

  const c = document.createElement("canvas");
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const g = c.getContext("2d");

  // Hue-rotate the sprite onto the canvas; the filter keeps luminance
  // intact so blacks stay black and only the colours rotate.
  g.filter = `hue-rotate(${BATU_HUE_SHIFTS[shiftIndex]}deg)`;
  g.drawImage(img, 0, 0);
  g.filter = "none";

  batuTinted.set(`${spriteIndex}_${shiftIndex}`, c);
}

for (let s = 0; s < batuImages.length; s++) {
  for (let t = 0; t < BATU_HUE_SHIFTS.length; t++) {
    const img = batuImages[s];
    if (img.complete) buildTintedSprite(s, t);
    else img.addEventListener("load", () => buildTintedSprite(s, t));
  }
}

function batuImageFor(b) {
  if (b.tintIndex === -1) return batuImages[b.spriteIndex];
  const tinted = batuTinted.get(`${b.spriteIndex}_${b.tintIndex}`);
  return tinted || batuImages[b.spriteIndex]; // fall back if still building
}

/* ---------- Game state ---------- */

const pointer = { x: 0, y: 0 };

const hand = {
  x: 0,
  y: 0,
  // "open" | "grab" | "closed" — see the state notes at the top.
  mode: "open",
  closeTimer: 0, // countdown while mode is "closed"
};

let batu = []; // all five stones
let particles = []; // transient dust puffs from batu landings
let spaceHeld = false; // true while Space is held (input state)

// Throw-strength meter: a yellow indicator sweeps across a full
// green-yellow-red gradient, accelerating the longer Space is held.
// It STOPS at the right end (full strength) instead of bouncing.
// Wherever the indicator sits when Space is released is the throw
// strength (0..1).
const METER_BASE_ACCEL = 0.9; // indicator accel (units/s^2) at hold start
const METER_ACCEL_GROWTH = 1; // extra accel per second of holding
const METER_START_SPEED = 1; // indicator speed (units/s) when the sweep starts
const METER_MAX_VIBRATION = 4; // px of shake amplitude at full strength
const meter = {
  active: false, // true while Space is held with batu on the palm
  value: 0, // 0..1 indicator position == throw strength when released
  vel: 0.5, // indicator speed (units/s), sign = direction
  holdTime: 0, // seconds spent charging this hold
};

/* ---------- Batu ---------- */

function makeBatu(i) {
  // First four batu get a unique sprite each; extras reuse a RANDOM
  // one of the four sprites with a random hue shift so every stone
  // stays visually distinct.
  let spriteIndex, tintIndex;
  if (i < batuImages.length) {
    spriteIndex = i;
    tintIndex = -1;
  } else {
    spriteIndex = Math.floor(Math.random() * batuImages.length);
    tintIndex = Math.floor(Math.random() * BATU_HUE_SHIFTS.length);
  }
  return {
    spriteIndex,
    tintIndex,
    state: "ground",
    x: 0,
    y: 0,
    z: 0,
    vz: 0,
    // Flight interpolation (thrown only): lerp from start to target
    // over the total flight time so (x, y) and z land together.
    startX: 0,
    startY: 0,
    targetX: 0,
    targetY: 0,
    flightT: 0,
    flightTotal: 0,
    noCatchTimer: 0, // brief window after a throw where it can't be caught
    // Rotation: random orientation while held, random spin while thrown.
    rotation: 0,
    spinSpeed: 0,
    // Palm placement (inHand only) and hand-relative offset (stuck only).
    slot: -1,
    stickOffsetX: 0,
    stickOffsetY: 0,
  };
}

function layoutBatuLine() {
  // Arrange all batu in one horizontal line, centred, with spacing that
  // shrinks if the board count would overflow the window.
  const n = batu.length;
  const spacing = Math.min(190, (window.innerWidth - 120) / Math.max(n, 1));
  const y = window.innerHeight * 0.68;
  const startX = window.innerWidth / 2 - ((n - 1) * spacing) / 2;
  batu.forEach((b, i) => {
    b.x = startX + i * spacing;
    b.y = y;
  });
}

function spawnBatu(count) {
  batu = [];
  for (let i = 0; i < count; i++) {
    batu.push(makeBatu(i));
  }
  layoutBatuLine();
}

/* ---------- Input (mouse + touch unified) ---------- */

function onPointerMove(clientX, clientY) {
  pointer.x = clientX;
  pointer.y = clientY;
}

window.addEventListener("mousemove", (e) => onPointerMove(e.clientX, e.clientY));
window.addEventListener("touchmove", (e) => {
  const t = e.touches[0];
  if (t) onPointerMove(t.clientX, t.clientY);
}, { passive: true });
window.addEventListener("touchstart", (e) => {
  const t = e.touches[0];
  if (t) onPointerMove(t.clientX, t.clientY);
}, { passive: true });

// Hold click/tap: open hand turns into the grab sprite; batu touched by
// its thin hitbox stick to it while it sweeps around.
window.addEventListener("pointerdown", (e) => {
  if (gameState !== "PLAYING") return;
  onPointerMove(e.clientX, e.clientY);
  if (hand.mode === "open") hand.mode = "grab";
});

// Release: the stuck batu vanish into the fist, which shows the closed
// sprite briefly before returning to the open palm.
window.addEventListener("pointerup", (e) => {
  if (gameState !== "PLAYING") return;
  onPointerMove(e.clientX, e.clientY);
  if (hand.mode === "grab") releaseGrab();
});

window.addEventListener("keydown", (e) => {
  if (gameState !== "PLAYING") return;
  if (e.code === "Space") {
    e.preventDefault(); // stop the page from scrolling
    if (!e.repeat) {
      spaceHeld = true;
      // Start a fresh sweep each time charging begins.
      setMeterActive(heldBatu().length > 0);
      meter.value = 0;
      meter.vel = METER_START_SPEED;
      meter.holdTime = 0;
    }
  } else if (e.code === "KeyR") {
    resetGame();
  }
});

window.addEventListener("keyup", (e) => {
  if (e.code === "Space") {
    spaceHeld = false;
    if (meter.active) throwBatu();
  }
});

// Don't get stuck in grab mode / thinking space is held after tab switches.
window.addEventListener("blur", () => {
  spaceHeld = false;
  setMeterActive(false);
  if (hand.mode === "grab") releaseGrab();
});

/* ---------- Pickup / throw / catch ---------- */

function pickUp(b) {
  b.state = "inHand";
  // Claim the first free palm slot so batu stay spread out and countable.
  // Exclude b itself: its stale slot from a previous hold would pollute
  // the set, make every slot look taken, and drop it onto occupied slot 0.
  const used = new Set(
    batu.filter((o) => o !== b && o.state === "inHand").map((o) => o.slot)
  );
  b.slot = HOLD_SLOTS.findIndex((_, i) => !used.has(i));
  if (b.slot === -1) b.slot = 0; // more batu than slots — share the centre
  // Random orientation every time it lands on the palm.
  b.rotation = Math.random() * Math.PI * 2;
  b.spinSpeed = 0;
}

function heldBatu() {
  return batu.filter((b) => b.state === "inHand");
}

function stuckBatu() {
  return batu.filter((b) => b.state === "stuck");
}

// Release of a held click: every stuck batu is swallowed into the palm.
function releaseGrab() {
  for (const b of batu) {
    if (b.state === "stuck") pickUp(b);
  }
  hand.mode = "closed";
  hand.closeTimer = HOLD_CLOSE_DURATION;
}

function throwBatu() {
  setMeterActive(false);
  const held = heldBatu();
  if (held.length === 0) return;

  // Throw up to playground.toss batu at once (fewer if the palm is
  // running low) — the most recently placed stones go first. All batu
  // in one volley share a base direction, so they fan out like a
  // shotgun blast instead of flying apart in opposite directions.
  const tossCount = Math.min(playground.toss, held.length);
  const baseAngle = Math.random() * Math.PI * 2;
  for (let i = 0; i < tossCount; i++) {
    throwOneBatu(held[held.length - 1 - i], baseAngle);
  }
}

function throwOneBatu(b, baseAngle) {
  // Slight per-batu strength deviation within a volley: different
  // peaks -> different fall times -> staggered arrivals at the catch
  // window, instead of everything demanding a simultaneous catch.
  const strength = clamp(
    Math.max(0.08, meter.value) + (Math.random() * 2 - 1) * VOLLEY_STRENGTH_JITTER,
    0.08,
    1
  );

  // Throw height (z peak) grows with throw strength.
  const zPeak = THROW_HEIGHT_MIN + strength * (THROW_HEIGHT_MAX - THROW_HEIGHT_MIN);
  // vz needed to reach zPeak: vz = sqrt(2 * g * h)
  b.vz = Math.sqrt(2 * GRAVITY * zPeak);
  b.flightTotal = (2 * b.vz) / GRAVITY; // time up + time down

  // Landing scatter: a random point inside a circle whose radius is
  // proportional to the throw strength. Scaled quadratically (off the
  // MAX_SCATTER area) so inaccuracy grows sharply with power: a
  // half-strength throw lands in a quarter of the area, full strength
  // gets the whole thing.
  const scatter = strength * strength * MAX_SCATTER;
  const a = baseAngle + (Math.random() * 2 - 1) * VOLLEY_CONE;
  const r = Math.sqrt(Math.random()) * scatter; // sqrt -> uniform over the disc
  b.startX = hand.x;
  b.startY = hand.y;
  b.targetX = clamp(hand.x + Math.cos(a) * r, BATU_RADIUS, window.innerWidth - BATU_RADIUS);
  b.targetY = clamp(hand.y + Math.sin(a) * r, BATU_RADIUS, window.innerHeight - BATU_RADIUS);
  b.flightT = 0;
  b.z = 0;
  b.noCatchTimer = THROW_GRACE;
  // Random spin direction and speed (rad/s) for the flight.
  b.spinSpeed = (Math.random() * 2 - 1) * MAX_SPIN_SPEED;
  b.state = "thrown";
}

/* ---------- Dust particles ---------- */

function spawnDust(x, y) {
  // Ring of soft brown dust puffs bursting outward from the landing spot.
  for (let i = 0; i < DUST_COUNT; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = DUST_MIN_SPEED + Math.random() * (DUST_MAX_SPEED - DUST_MIN_SPEED);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed * 0.45, // squashed: reads as ground-level spread
      size: DUST_SIZE * (0.6 + Math.random() * 0.8),
      life: DUST_LIFETIME,
      maxLife: DUST_LIFETIME,
    });
  }
}

function updateParticles(deltaTime) {
  for (const p of particles) {
    p.x += p.vx * deltaTime;
    p.y += p.vy * deltaTime;
    // Friction slows the puff down as it spreads.
    p.vx *= 1 - 2.5 * deltaTime;
    p.vy *= 1 - 2.5 * deltaTime;
    p.life -= deltaTime;
  }
  particles = particles.filter((p) => p.life > 0);
}

function drawParticles() {
  for (const p of particles) {
    const t = p.life / p.maxLife; // 1 -> 0 over the lifetime
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (1.6 - t * 0.6), 0, Math.PI * 2);
    // Warm dust brown, fading out with its lifetime.
    ctx.fillStyle = `rgba(180, 140, 95, ${0.5 * t})`;
    ctx.fill();
  }
}

/* ---------- Update ---------- */

function updateHand(deltaTime) {
  // Exponential smoothing toward the cursor; frame-rate independent
  // because deltaTime is measured in seconds.
  const t = 1 - Math.exp(-HAND_FOLLOW_SPEED * deltaTime);
  hand.x += (pointer.x - hand.x) * t;
  hand.y += (pointer.y - hand.y) * t;

  if (hand.mode === "closed") {
    hand.closeTimer -= deltaTime;
    if (hand.closeTimer <= 0) hand.mode = "open";
  }
}

function updateCharge(deltaTime) {
  if (!meter.active) return;
  // Bail out (without throwing) if the palm was emptied mid-charge,
  // e.g. the batu was grabbed away by another input path.
  if (heldBatu().length === 0) {
    setMeterActive(false);
    return;
  }

  // The sweep accelerates the longer the player holds Space.
  meter.holdTime += deltaTime;
  const accel = METER_BASE_ACCEL + METER_ACCEL_GROWTH * meter.holdTime;
  meter.vel += accel * deltaTime;
  meter.value += meter.vel * deltaTime;

  // The indicator STOPS at the maximum: holding to the end means a
  // guaranteed full-strength throw, no bouncing back down.
  if (meter.value >= 1) {
    meter.value = 1;
    meter.vel = 0;
  }
}

// Shared definition of "catchable right now": the visual glow and the
// actual catch check both call this, so they can never disagree.
function isCatchable(b) {
  return (
    hand.mode === "open" &&
    b.noCatchTimer <= 0 &&
    b.vz < 0 && // descending
    b.z >= CATCH_MIN_Z &&
    b.z <= CATCH_MAX_Z
  );
}

function pointInHandHitbox(x, y) {
  return (
    Math.abs(x - hand.x) <= HAND_HITBOX_W / 2 &&
    Math.abs(y - hand.y) <= HAND_HITBOX_H / 2
  );
}

function pointInGrabHitbox(x, y) {
  // Only the LEFT portion of the grab hitbox is sticky.
  const zoneW = GRAB_HITBOX_W * STICK_ZONE_FRACTION;
  const relX = x - hand.x;
  return (
    relX >= -GRAB_HITBOX_W / 2 && // left edge of the hitbox
    relX <= -GRAB_HITBOX_W / 2 + zoneW && // ...up to the zone boundary
    Math.abs(y - hand.y) <= GRAB_HITBOX_H / 2
  );
}

function stickBatu(b) {
  // Stick where it was touched, clamped inside the left sticky zone so
  // a batu caught at the edge doesn't hang off the sprite.
  const zoneW = GRAB_HITBOX_W * STICK_ZONE_FRACTION;
  b.state = "stuck";
  b.stickOffsetX = clamp(b.x - hand.x, -GRAB_HITBOX_W / 2, -GRAB_HITBOX_W / 2 + zoneW);
  b.stickOffsetY = clamp(b.y - hand.y, -GRAB_HITBOX_H / 2, GRAB_HITBOX_H / 2);
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function updateBatu(deltaTime) {
  for (const b of batu) {
    // Stuck batu ride along with the hand.
    if (b.state === "stuck") {
      b.x = hand.x + b.stickOffsetX;
      b.y = hand.y + b.stickOffsetY;
      b.z = 0;
      b.vz = 0;
      continue;
    }

    if (b.state !== "thrown") continue;

    if (b.noCatchTimer > 0) b.noCatchTimer -= deltaTime;

    // z physics: gravity pulls vz down, z rises then falls back to 0.
    b.vz -= GRAVITY * deltaTime;
    b.z += b.vz * deltaTime;
    // Spin while airborne.
    b.rotation += b.spinSpeed * deltaTime;

    // (x, y) glide from the hand toward the landing target in sync
    // with the flight time so the batu lands where the scatter chose.
    b.flightT += deltaTime;
    const progress = Math.min(b.flightT / b.flightTotal, 1);
    b.x = b.startX + (b.targetX - b.startX) * progress;
    b.y = b.startY + (b.targetY - b.startY) * progress;

    if (b.z <= 0) {
      // Dropped: uncaught batu settles on the ground at its landing spot,
      // keeping the spin orientation it had when it touched down.
      b.z = 0;
      b.vz = 0;
      b.x = b.targetX;
      b.y = b.targetY;
      b.spinSpeed = 0;
      b.state = "ground";
      spawnDust(b.x, b.y);

      // Buah Satu rule: a thrown batu MUST be caught before it lands.
      // In level mode, letting one hit the ground fails the attempt —
      // freeze, flash red, restart. (The scramble launch at reset is
      // exempt; it's marked below via scrambleGrace.)
      if (activeLevel !== null && !scrambleGrace) {
        triggerFail();
      }
    }
  }

  // Scramble-launch grace expires once every launched batu has touched
  // down (or been caught) — after that, real throws must be caught.
  if (scrambleGrace && !batu.some((b) => b.state === "thrown")) {
    scrambleGrace = false;
  }

  // Grabbing: any ground batu swept by the thin grab hitbox sticks to
  // the hand; thrown batu stick too once they fall low enough.
  if (hand.mode === "grab") {
    for (const b of batu) {
      if (b.state === "ground" && pointInGrabHitbox(b.x, b.y)) {
        stickBatu(b);
      } else if (
        b.state === "thrown" &&
        b.noCatchTimer <= 0 &&
        b.z <= STICK_MAX_Z &&
        pointInGrabHitbox(b.x, b.y)
      ) {
        stickBatu(b);
      }
    }
  }

  // Catching: an OPEN hand catches a thrown batu that is catchable
  // (descending, inside the z window, past the grace period) and whose
  // (x, y) is inside the hand hitbox. See isCatchable() for the rules.
  for (const b of batu) {
    if (b.state !== "thrown") continue;
    if (isCatchable(b) && pointInHandHitbox(b.x, b.y)) {
      pickUp(b);
    }
  }
}

function update(deltaTime) {
  // Level fail sequence: frozen world, flashing red, then restart.
  if (gameState === "LEVEL_FAILED") {
    fail.timer -= deltaTime;
    // Flash pulses: full red at trigger, decaying as restart nears.
    fail.flash = Math.max(0, fail.timer / FAIL_FREEZE_TIME) *
      (0.55 + 0.45 * Math.sin(performance.now() / 90));
    if (fail.timer <= 0) {
      restartLevel();
    }
    return;
  }

  if (gameState !== "PLAYING") return;
  updateHand(deltaTime);
  updateCharge(deltaTime);
  updateBatu(deltaTime);
  updateParticles(deltaTime);
}

// Kick off the fail sequence: freeze everything, flash red, restart.
function triggerFail() {
  if (gameState !== "PLAYING") return; // already failing/elsewhere
  gameState = "LEVEL_FAILED";
  fail.timer = FAIL_FREEZE_TIME;
  fail.flash = 1;
}

// Re-run the current level from a clean board.
function restartLevel() {
  if (activeLevel === null) {
    setState("PLAYING"); // safety: no level? back to plain play
    return;
  }
  startLevel(activeLevel);
}

function resetGame() {
  spawnBatu(batu.length || BATU_COUNT);
  spaceHeld = false;
  particles = [];
  setMeterActive(false);
  meter.value = 0;
  hand.mode = "open";
  hand.closeTimer = 0;

  // Scramble: every batu is launched from the middle of the board in a
  // random direction (fireworks-style), reusing the normal thrown
  // flight so they spin, cast shadows, kick up dust on landing, and
  // can even be caught mid-air on the way down.
  scrambleGrace = true;
  const cx = window.innerWidth / 2;
  const cy = window.innerHeight / 2;
  for (const b of batu) {
    b.x = cx;
    b.y = cy;
    // Random height + direction per batu — no correlation wanted here.
    const zPeak = 200 + Math.random() * 380;
    b.vz = Math.sqrt(2 * GRAVITY * zPeak);
    b.flightTotal = (2 * b.vz) / GRAVITY;
    const a = Math.random() * Math.PI * 2;
    const r = 150 + Math.random() * 300;
    b.startX = cx;
    b.startY = cy;
    b.targetX = clamp(cx + Math.cos(a) * r, BATU_RADIUS, window.innerWidth - BATU_RADIUS);
    b.targetY = clamp(cy + Math.sin(a) * r, BATU_RADIUS, window.innerHeight - BATU_RADIUS);
    b.flightT = 0;
    b.z = 0;
    b.noCatchTimer = THROW_GRACE;
    b.spinSpeed = (Math.random() * 2 - 1) * MAX_SPIN_SPEED;
    b.rotation = Math.random() * Math.PI * 2;
    b.state = "thrown";
  }
}

// Playground toolbar: add/remove batu, clamped to board limits. Both
// reset the board (all batu to the line) so counts stay predictable.
function addBatu() {
  resetGame();
  spawnBatu(Math.min(batu.length + 2, BATU_MAX));
  refreshToolbar();
}

function removeBatu() {
  resetGame();
  spawnBatu(Math.max(batu.length - 2, BATU_MIN));
  refreshToolbar();
}

// Enable/disable the toolbar buttons at the board limits.
function refreshToolbar() {
  document.getElementById("btn-add-batu").disabled = batu.length >= BATU_MAX;
  document.getElementById("btn-remove-batu").disabled = batu.length <= BATU_MIN;
}

/* ---------- Background: procedural wooden table ---------- */

// Rendered once into an offscreen canvas (regenerated on resize) so the
// per-frame background is a single drawImage, not a re-run of the wood
// texture generation.
let woodCanvas = null;
let woodW = 0, woodH = 0;

// Small seeded PRNG (mulberry32) so the wood pattern is stable within a
// session instead of shimmering between frames — regenerated per resize.
function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildWoodBackground(width, height) {
  woodW = width;
  woodH = height;
  woodCanvas = document.createElement("canvas");
  woodCanvas.width = width;
  woodCanvas.height = height;
  const g = woodCanvas.getContext("2d");
  const rand = mulberry32(1337);

  // Base warm wood tone.
  g.fillStyle = "#8a5a33";
  g.fillRect(0, 0, width, height);

  // Horizontal planks with slightly varied tones and dark seams.
  const plankHeight = 130;
  const planks = Math.ceil(height / plankHeight) + 1;
  for (let p = 0; p < planks; p++) {
    const y = p * plankHeight;
    const shade = 0.9 + rand() * 0.2; // per-plank brightness variation
    g.fillStyle = `rgba(${Math.floor(150 * shade)}, ${Math.floor(98 * shade)}, ${Math.floor(55 * shade)}, 1)`;
    g.fillRect(0, y, width, plankHeight);

    // Grain: long horizontal streaks, lighter and darker than the plank.
    const streaks = 26;
    for (let s = 0; s < streaks; s++) {
      const sy = y + rand() * plankHeight;
      const sx = rand() * width;
      const len = width * (0.3 + rand() * 0.7);
      const alpha = 0.05 + rand() * 0.08;
      g.strokeStyle = rand() > 0.5
        ? `rgba(60, 34, 15, ${alpha})`   // dark grain
        : `rgba(224, 166, 110, ${alpha})`; // light grain
      g.lineWidth = 1 + rand() * 2;
      // Gentle wavy streak: a few connected segments drifting in y.
      g.beginPath();
      let px = sx, py = sy;
      g.moveTo(px, py);
      const segments = 4;
      for (let seg = 0; seg < segments; seg++) {
        px += len / segments;
        py += (rand() - 0.5) * 8;
        g.lineTo(Math.min(px, width), py);
      }
      g.stroke();
    }

    // Occasional knot: dark elliptical rings on some planks.
    if (rand() < 0.5) {
      const kx = rand() * width;
      const ky = y + plankHeight * (0.3 + rand() * 0.4);
      for (let r = 3; r > 0; r--) {
        g.beginPath();
        g.ellipse(kx, ky, r * 7, r * 4.5, 0, 0, Math.PI * 2);
        g.strokeStyle = `rgba(50, 28, 12, ${0.15 + r * 0.06})`;
        g.lineWidth = 2;
        g.stroke();
      }
      g.beginPath();
      g.ellipse(kx, ky, 4, 2.5, 0, 0, Math.PI * 2);
      g.fillStyle = "rgba(35, 18, 8, 0.55)";
      g.fill();
    }

    // Seam between planks: dark line plus a light edge below it.
    g.fillStyle = "rgba(30, 16, 7, 0.85)";
    g.fillRect(0, y, width, 3);
    g.fillStyle = "rgba(224, 166, 110, 0.25)";
    g.fillRect(0, y + 3, width, 2);
  }

  // Vignette: subtle darkening toward the edges for depth.
  const vg = g.createRadialGradient(
    width / 2, height / 2, Math.min(width, height) * 0.35,
    width / 2, height / 2, Math.max(width, height) * 0.75
  );
  vg.addColorStop(0, "rgba(0, 0, 0, 0)");
  vg.addColorStop(1, "rgba(0, 0, 0, 0.28)");
  g.fillStyle = vg;
  g.fillRect(0, 0, width, height);
}

function drawBackground() {
  if (!woodCanvas || woodW !== window.innerWidth || woodH !== window.innerHeight) {
    buildWoodBackground(window.innerWidth, window.innerHeight);
  }
  ctx.drawImage(woodCanvas, 0, 0);
}

/* ---------- Background: kampung image for the menu ---------- */

// Blurred kampung painting (cover-fit to the window) behind the menu.
const kampungImage = new Image();
kampungImage.src = "assets/kampung.jpg";

function drawKampungBackground() {
  if (!kampungImage.complete || !kampungImage.naturalWidth) return;

  // Cover-fit: scale so the image fully covers the window, cropping the
  // overflow evenly from both axes, whatever the window aspect ratio.
  const scale = Math.max(
    window.innerWidth / kampungImage.naturalWidth,
    window.innerHeight / kampungImage.naturalHeight
  );
  const w = kampungImage.naturalWidth * scale;
  const h = kampungImage.naturalHeight * scale;
  const dx = (window.innerWidth - w) / 2;
  const dy = (window.innerHeight - h) / 2;

  // Slight blur so the menu pops against it.
  ctx.filter = "blur(3px)";
  ctx.drawImage(kampungImage, dx, dy, w, h);
  ctx.filter = "none";
  // Warm dark scrim so yellow UI stays legible.
  ctx.fillStyle = "rgba(45, 25, 10, 0.35)";
  ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
}

/* ---------- Rendering ---------- */

function drawGroundBatu(b) {
  // Tiny contact shadow so resting stones don't look pasted on.
  ctx.beginPath();
  ctx.ellipse(b.x + 3, b.y + 4, BATU_RADIUS * 0.95, BATU_RADIUS * 0.55, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
  ctx.fill();

  drawBatuSprite(b, b.x, b.y, 1, b.rotation);
}

function drawHand() {
  const image =
    hand.mode === "grab" ? grabImage :
    hand.mode === "closed" ? closeImage :
    openImage;
  if (!image.complete || !image.naturalWidth) return; // skip until loaded

  // Sprites are 1500x1500 with the hand centered, so drawing the image
  // centered on (x, y) puts the hand at the pointer position.
  ctx.drawImage(
    image,
    hand.x - HAND_SIZE / 2,
    hand.y - HAND_SIZE / 2,
    HAND_SIZE,
    HAND_SIZE
  );
}

function drawHeldBatu() {
  // Batu only sit visibly on the open palm; inside the grab/closed
  // sprites they are hidden (stuck ones draw separately, on top).
  if (hand.mode !== "open") return;

  for (const b of heldBatu()) {
    const slot = HOLD_SLOTS[b.slot];
    drawBatuSprite(b, hand.x + slot.x, hand.y + slot.y, 1, b.rotation);
  }
}

function drawStuckBatu() {
  // Stuck batu ride on top of the grab sprite.
  for (const b of stuckBatu()) {
    drawBatuSprite(b, b.x, b.y, 1, b.rotation);
  }
}

function drawThrownBatu(b) {
  // z-height illusion: stone scales up as it rises, and its shadow
  // slips away from it and fades.
  const scale = 1 + b.z / 800;
  const shadowOffset = b.z * 0.18;
  const shadowAlpha = Math.max(0, 0.35 * (1 - b.z / 600));

  if (shadowAlpha > 0) {
    ctx.beginPath();
    ctx.ellipse(b.x + shadowOffset, b.y + shadowOffset, BATU_RADIUS, BATU_RADIUS * 0.6, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(0, 0, 0, ${shadowAlpha})`;
    ctx.fill();
  }

  // Catchable glow: pulsing warm halo around a batu that is inside the
  // catch window right now — a timing cue for the open-hand catch.
  if (isCatchable(b)) {
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 100);
    const glowR = BATU_SIZE * (0.75 + pulse * 0.2);
    const glow = ctx.createRadialGradient(b.x, b.y, BATU_SIZE * 0.3, b.x, b.y, glowR);
    glow.addColorStop(0, "rgba(255, 220, 100, 0.55)");
    glow.addColorStop(1, "rgba(255, 220, 100, 0)");
    ctx.beginPath();
    ctx.arc(b.x, b.y, glowR, 0, Math.PI * 2);
    ctx.fillStyle = glow;
    ctx.fill();
  }

  drawBatuSprite(b, b.x, b.y, scale, b.rotation);
}

function drawBatuSprite(b, x, y, scale, rotation) {
  const image = batuImageFor(b);
  // Canvas-based tinted variants have no .complete; only Images do.
  if (image instanceof HTMLImageElement && !image.complete) return;

  const size = BATU_SIZE * scale;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.drawImage(image, -size / 2, -size / 2, size, size);
  ctx.restore();
}

function drawChargeMeter() {
  if (!meter.active) return;

  const w = 150, h = 16;

  // The meter shakes harder the further right the indicator travels:
  // steady in the green, trembling by full strength.
  const vibration = meter.value * METER_MAX_VIBRATION;
  const shakeX = (Math.random() - 0.5) * 2 * vibration;
  const shakeY = (Math.random() - 0.5) * 2 * vibration;

  const x = hand.x - w / 2 + shakeX;
  const y = hand.y - HAND_SIZE * 0.68 + shakeY;

  // Backing plate.
  ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = "#3a2a1a";
  ctx.fillRect(x, y, w, h);

  // Full green -> yellow -> red gradient across the whole meter.
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, "#46a758"); // green (weak)
  grad.addColorStop(0.5, "#f5a524"); // yellow (medium)
  grad.addColorStop(1, "#e5484d"); // red (full power)
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  // Sliding yellow indicator line: its position IS the throw strength.
  const lineX = x + meter.value * w;
  ctx.fillStyle = "#ffd23f";
  ctx.fillRect(lineX - 2, y - 4, 4, h + 8);
  ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
  ctx.fillRect(lineX - 0.5, y - 4, 1, h + 8);
}

function render() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

  if (gameState === "MENU" || gameState === "LEVELS") {
    // Blurred kampung scene behind the HTML menu/level-select overlays.
    drawKampungBackground();
    return;
  }

  // Procedural wooden table (cached; regenerated on resize).
  drawBackground();

  // Layer order (back to front): ground batu -> hand -> batu on the
  // hand (held on the palm / stuck on the grab) -> thrown batu (always
  // on top) -> charge meter.
  for (const b of batu) {
    if (b.state === "ground") drawGroundBatu(b);
  }

  drawHand();
  drawHeldBatu();
  drawStuckBatu();

  for (const b of batu) {
    if (b.state === "thrown") drawThrownBatu(b);
  }

  drawChargeMeter();
  drawParticles();

  // Level fail: red flash washes over the frozen world.
  if (gameState === "LEVEL_FAILED" && fail.flash > 0) {
    ctx.fillStyle = `rgba(200, 30, 30, ${Math.min(fail.flash, 1) * 0.5})`;
    ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
  }
}

/* ---------- Main loop ---------- */

let lastTime = performance.now();

function gameLoop(now) {
  // Clamp deltaTime so tab-switch pauses don't cause a huge jump.
  const deltaTime = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  update(deltaTime);
  render();

  requestAnimationFrame(gameLoop);
}

/* ---------- Init ---------- */

// Start a level: sets the tracker requirements for its buah stage.
// Only Buah Satu exists for now — later levels get their own configs.
function startLevel(n) {
  activeLevel = n;
  playground.toss = 1;
  playground.nextGrab = 1;
  playground.nextDrop = 0; // 0 renders as "-" in level 1
  resetGame();
  setState("PLAYING");
}

function init() {
  pointer.x = window.innerWidth / 2;
  pointer.y = window.innerHeight / 2;
  hand.x = pointer.x;
  hand.y = pointer.y;
  spawnBatu(BATU_COUNT);
  refreshToolbar();
  updateTrackerDisplay();

  // Menu: Playground starts the free-play mode; Levels opens level
  // selection; other modes come later.
  document.getElementById("btn-playground").addEventListener("click", () => {
    activeLevel = null;
    resetGame();
    setState("PLAYING");
  });
  document.getElementById("btn-levels").addEventListener("click", () => {
    setState("LEVELS");
  });
  document.getElementById("btn-levels-back").addEventListener("click", () => {
    setState("MENU");
  });
  document.querySelectorAll(".level-btn[data-level]").forEach((btn) => {
    btn.addEventListener("click", () => startLevel(Number(btn.dataset.level)));
  });

  // Playground toolbar.
  document.getElementById("btn-add-batu").addEventListener("click", addBatu);
  document.getElementById("btn-remove-batu").addEventListener("click", removeBatu);
  document.getElementById("btn-back").addEventListener("click", () => {
    setState("MENU");
  });

  // Toss stepper: player-tunable toss count in Playground mode.
  // Range 1..5 — the playground is rule-free.
  document.getElementById("toss-inc").addEventListener("click", () => {
    playground.toss = Math.min(playground.toss + 1, 5);
    updateTrackerDisplay();
  });
  document.getElementById("toss-dec").addEventListener("click", () => {
    playground.toss = Math.max(playground.toss - 1, 1);
    updateTrackerDisplay();
  });

  setState("MENU");
  requestAnimationFrame(gameLoop);
}

init();
