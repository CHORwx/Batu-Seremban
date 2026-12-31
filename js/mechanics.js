"use strict";

/* ============================================================
 * mechanics.js — the game rules and physics
 *
 * Grabbing, pickup, throwing (volleys + strength meter), catching,
 * level fail/restart, and the per-frame update() entry point.
 * ============================================================ */

/* ---------- Pickup / throw / catch ---------- */

function pickUp(b) {
  b.state = "inHand";
  // First batu ever held = the ibu batu was claimed.
  ibuTaken = true;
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

// Stones picked up from the floor during the current volley. Official
// rules: nextGrab is the floor-pick quota per toss — exceeding it is a
// fail. Resets when a new volley leaves the hand and on board reset.
let floorPickCount = 0;

// True once any batu has been held this attempt. The FIRST pickup of a
// level is the ibu batu (mother stone) — it starts the game, so it's
// legal without a toss in the air. Cleared on board reset.
let ibuTaken = false;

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
  // New volley: reset the floor-pick counter — nextGrab limits how many
  // batu may be picked from the FLOOR during this volley's flight.
  floorPickCount = 0;
  for (let i = 0; i < tossCount; i++) {
    throwOneBatu(held[held.length - 1 - i], baseAngle);
  }

  // Buah Dua live tracker: once the ibu batu is tossed, this (and every
  // later) volley's floor quota is 2 stones — scoop them up together.
  // Buah Satu keeps its fixed quota (no liveGrabTracker flag).
  if (
    activeLevel !== null &&
    LEVELS[activeLevel] &&
    LEVELS[activeLevel].liveGrabTracker
  ) {
    playground.nextGrab = 2;
    updateTrackerDisplay();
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

/* ---------- Hitboxes and catchability ---------- */

// Shared definition of "catchable right now": the visual glow and the
// actual catch check both call this, so they can never disagree.
// Scramble-launched batu are never catchable — the grace flag covers
// their entire flight, so the hand can't accidentally snatch one while
// the board is being set up.
function isCatchable(b) {
  return (
    !scrambleGrace &&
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

// Wider contact test used for the "knocked another stone" rule: the
// FULL grab hand footprint (not just the sticky zone) touching a ground
// batu counts as knocking it, even if nothing sticks. The intended
// target (nearest ground stone) is exempted at the call site — see the
// knock rule in updateBatu().
function pointInGrabContact(x, y) {
  return (
    Math.abs(x - hand.x) <= GRAB_HITBOX_W / 2 &&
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

/* ---------- Per-frame updates ---------- */

function updateHand(deltaTime) {
  // Exponential smoothing toward the cursor; frame-rate independent
  // because deltaTime is measured in seconds.
  const t = 1 - Math.exp(-HAND_FOLLOW_SPEED * deltaTime);
  hand.x += (pointer.x - hand.x) * t;
  hand.y += (pointer.y - hand.y) * t;

  const prevMode = hand.mode;
  if (hand.mode === "closed") {
    hand.closeTimer -= deltaTime;
    if (hand.closeTimer <= 0) hand.mode = "open";
  }
  // Mode transitions (grab start/release/opening) re-evaluate whether
  // the toolbar should be ducked out of the way.
  if (prevMode !== hand.mode) refreshToolbarDucking();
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
    // Rule gate: in a level (post-scramble), grabbing from the floor is
    // only legal while a tossed batu is airborne — the window is
    // toss -> catch. EXCEPTION: the first pickup of the attempt (the
    // ibu batu / mother stone) is always legal — it starts the game.
    const tossAirborne = batu.some((b) => b.state === "thrown" && !scrambleGrace);
    const floorGrabLegal =
      activeLevel === null || scrambleGrace || tossAirborne || !ibuTaken;

    // Intended target: the ground stone closest to the hand. The knock
    // rule below exempts it — touching the stone you're reaching for
    // IS the pickup, not a foul. Without this exemption, a stone under
    // the RIGHT half of the grab hitbox (cursor left of its centre)
    // read as "knocked" even when it was the only stone touched, and
    // the grab succeeding or failing hinged on which side of the
    // hand's centre-x the stone landed on.
    let target = null;
    let targetDist = Infinity;
    for (const b of batu) {
      if (b.state !== "ground") continue;
      const d = Math.hypot(b.x - hand.x, b.y - hand.y);
      if (d < targetDist) {
        targetDist = d;
        target = b;
      }
    }

    for (const b of batu) {
      if (b.state === "ground" && pointInGrabHitbox(b.x, b.y)) {
        if (!floorGrabLegal) {
          noTossFail();
          break;
        }
        // Official rule: picking up more stones than the stage's floor
        // quota in one volley is a fail (checked in the over-grab rule
        // below). The stick still happens so the fail feedback reads.
        floorPickCount++;
        stickBatu(b);
      } else if (
        activeLevel !== null &&
        !scrambleGrace &&
        gameState === "PLAYING" &&
        floorGrabLegal &&
        b.state === "ground" &&
        b !== target && // the stone being reached for is never a "knock"
        pointInGrabContact(b.x, b.y)
      ) {
        // Official rule: touching/knocking any other stone while picking
        // (when it isn't part of the quota pick) fails the attempt.
        knockedFail();
      } else if (
        b.state === "thrown" &&
        !scrambleGrace && // scramble batu can't be snatched mid-air
        b.noCatchTimer <= 0 &&
        b.z <= STICK_MAX_Z &&
        pointInGrabHitbox(b.x, b.y)
      ) {
        stickBatu(b);
        checkUnderGrab();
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
      checkUnderGrab();
    }
  }

  // Over-grab rule (levels only, official Batu Seremban): nextGrab is
  // the number of stones to pick up from the floor per toss. Picking
  // more than the quota in one volley fails the attempt, exactly like
  // dropping a thrown batu.
  if (activeLevel !== null && gameState === "PLAYING") {
    if (floorPickCount > playground.nextGrab) {
      overGrabFail();
    }
  }
}

function update(deltaTime) {
  // Level fail sequence: frozen world, flashing red, then restart — or,
  // in Infinite mode, a Game Over screen after the freeze.
  if (gameState === "LEVEL_FAILED") {
    fail.timer -= deltaTime;
    // Flash pulses: full red at trigger, decaying as restart nears.
    fail.flash = Math.max(0, fail.timer / FAIL_FREEZE_TIME) *
      (0.55 + 0.45 * Math.sin(performance.now() / 90));
    if (fail.timer <= 0) {
      if (infiniteMode) {
        // Infinite run over: show the final score on the Game Over
        // screen. Try Again restarts the run; the menu button exits.
        infiniteMode = false;
        updateGameOverDisplay();
        setState("GAME_OVER");
      } else {
        restartLevel();
      }
    }
    return;
  }

  // Scripted demo tutorial: the system controls the hand; physics runs
  // in slow motion so 3-second phases are feasible. Level rules are
  // not enforced during the demo (the demo hand breaks them freely).
  if (gameState === "DEMO") {
    updateDemo(deltaTime); // advances phases on REAL time
    const scaled = deltaTime * DEMO_TIMESCALE;
    updateHand(scaled);
    updateBatu(scaled);
    updateParticles(scaled);
    return;
  }

  if (gameState !== "PLAYING") return;
  updateHand(deltaTime);
  updateCharge(deltaTime);
  updateBatu(deltaTime);
  updateParticles(deltaTime);

  // Win check (levels only): the stage is cleared once every batu is
  // held in the palm. In Infinite mode this chains into a new random
  // level with an Encik congrats; in normal level mode it re-runs the
  // level (no end-screen flow exists yet for single levels).
  if (activeLevel !== null && batu.length > 0 && heldBatu().length === batu.length) {
    onLevelWin();
  }

  // Idle watch (levels only): if the player hasn't acted in a while,
  // Encik repeats the tutorial. Any input re-arms the timer.
  if (activeLevel !== null) {
    idleTime += deltaTime;
    if (idleTime >= ENCIK_IDLE_REPEAT) {
      idleTime = 0;
      encikTeach(levelTutorialLines(activeLevel));
    }
  }
}

// Time since the player last did something meaningful (throw, grab,
// release). Triggers the idle tutorial repeat in levels.
let idleTime = 0;

/* ---------- Level fail / restart ---------- */

// All batu on the palm: the level is cleared. Infinite mode scores the
// clear (ceiling minus elapsed seconds) and chains a new random level
// with an Encik congrats; normal levels show the Finished screen.
function onLevelWin() {
  idleTime = 0;
  if (infiniteMode) {
    // Score: max(0, INFINITE_SCORE_MAX - seconds this level took).
    const elapsed = (performance.now() - score.levelStartTime) / 1000;
    const award = Math.max(0, Math.round(INFINITE_SCORE_MAX - elapsed));
    score.total += award;
    startInfiniteRound(true);
  } else {
    // Levels-screen victory: freeze the world and show the options.
    document.getElementById("finished-level-name").textContent = gameText(
      "finishedSub",
      { level: LEVEL_NAMES[activeLevel] || `Level ${activeLevel}` }
    );
    encikHide();
    setState("LEVEL_FINISHED");
  }
}

// Kick off the fail sequence: freeze everything, flash red, restart.
// Encik also delivers the fail advice immediately.
function triggerFail() {
  if (gameState !== "PLAYING") return; // already failing/elsewhere
  gameState = "LEVEL_FAILED";
  fail.timer = FAIL_FREEZE_TIME;
  fail.flash = 1;
  encikTeach([{ text: ENCIK_ADVICE_DROP, pose: ENCIK_SPRITES[0] }]);
}

// Over-grab fail: same freeze-flash-restart as dropping a batu, but
// with the over-grab advice. Only fires once per violation (the
// frozen state naturally stops re-triggering).
function overGrabFail() {
  if (gameState !== "PLAYING") return;
  gameState = "LEVEL_FAILED";
  fail.timer = FAIL_FREEZE_TIME;
  fail.flash = 1;
  encikTeach([{ text: ENCIK_ADVICE_OVERGRAB, pose: ENCIK_SPRITES[0] }]);
}

// Knocked-stone fail (official rule): touching any other stone on the
// floor while picking fails the attempt.
function knockedFail() {
  if (gameState !== "PLAYING") return;
  gameState = "LEVEL_FAILED";
  fail.timer = FAIL_FREEZE_TIME;
  fail.flash = 1;
  encikTeach([{ text: ENCIK_ADVICE_KNOCK, pose: ENCIK_SPRITES[0] }]);
}

// No-toss fail (official rule): grabbing from the floor is only legal
// between throwing a batu and catching it back. Grabbing with nothing
// airborne fails the attempt.
function noTossFail() {
  if (gameState !== "PLAYING") return;
  gameState = "LEVEL_FAILED";
  fail.timer = FAIL_FREEZE_TIME;
  fail.flash = 1;
  encikTeach([{ text: ENCIK_ADVICE_NOTOSS, pose: ENCIK_SPRITES[0] }]);
}

// Under-grab fail (official rule): the volley's full floor quota must
// be picked up BEFORE the tossed ibu is secured. When the ibu is caught
// (open hand) or stuck (grab hand), fewer picks than playground.nextGrab
// means the player shortcut the sequence — fail, unless no ground batu
// were even available to pick (final catch of the level).
// Called right after every path that secures a tossed ibu.
function checkUnderGrab() {
  if (activeLevel === null || gameState !== "PLAYING") return;
  if (floorPickCount >= playground.nextGrab) return;
  // Availability guard: if every remaining floor stone is stuck to the
  // grabbing hand, there was nothing left to pick — legal.
  const unpicked = batu.some(
    (b) => b.state === "ground" || (b.state === "stuck" && hand.mode !== "grab")
  );
  if (!unpicked) return;
  gameState = "LEVEL_FAILED";
  fail.timer = FAIL_FREEZE_TIME;
  fail.flash = 1;
  encikTeach([{ text: ENCIK_ADVICE_UNDERGRAB, pose: ENCIK_SPRITES[0] }]);
}

// Re-run the current level from a clean board.
function restartLevel() {
  if (activeLevel === null) {
    setState("PLAYING"); // safety: no level? back to plain play
    return;
  }
  startLevel(activeLevel);
}

/* ---------- Board reset / scramble ---------- */

function resetGame() {
  // Levels always play with the full BATU_COUNT board (never the
  // 2-batu demo board); playground keeps whatever count the player
  // set with the add/remove buttons.
  const count = activeLevel === null ? (batu.length || BATU_COUNT) : BATU_COUNT;
  spawnBatu(count);
  spaceHeld = false;
  particles = [];
  floorPickCount = 0;
  ibuTaken = false; // fresh attempt — the ibu batu is unclaimed again
  // Fresh board: back to the pre-ibu quota (Buah Dua's live tracker
  // raises it to 2 only once a toss leaves the hand).
  if (activeLevel !== null && LEVELS[activeLevel]) {
    playground.nextGrab = LEVELS[activeLevel].nextGrab;
    updateTrackerDisplay();
  }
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

/* ---------- Playground toolbar ---------- */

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
