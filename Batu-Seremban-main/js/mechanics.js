
"use strict";

/* ============================================================
 * mechanics.js — the game rules and physics
 * ============================================================ */

/* ---------- Pickup / throw / catch ---------- */

function pickUp(b) {
  b.state = "inHand";

  const used = new Set(
    batu.filter((o) => o !== b && o.state === "inHand").map((o) => o.slot)
  );

  b.slot = HOLD_SLOTS.findIndex((_, i) => !used.has(i));
  if (b.slot === -1) b.slot = 0;

  b.rotation = Math.random() * Math.PI * 2;
  b.spinSpeed = 0;
}

function heldBatu() {
  return batu.filter((b) => b.state === "inHand");
}

function stuckBatu() {
  return batu.filter((b) => b.state === "stuck");
}

let floorPickCount = 0;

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

  const tossCount = Math.min(playground.toss, held.length);
  const baseAngle = Math.random() * Math.PI * 2;

  floorPickCount = 0;

  for (let i = 0; i < tossCount; i++) {
    throwOneBatu(held[held.length - 1 - i], baseAngle);
  }
}

function throwOneBatu(b, baseAngle) {
  const strength = clamp(
    Math.max(0.08, meter.value) + (Math.random() * 2 - 1) * VOLLEY_STRENGTH_JITTER,
    0.08,
    1
  );

  const zPeak = THROW_HEIGHT_MIN + strength * (THROW_HEIGHT_MAX - THROW_HEIGHT_MIN);

  b.vz = Math.sqrt(2 * GRAVITY * zPeak);
  b.flightTotal = (2 * b.vz) / GRAVITY;

  const scatter = strength * strength * MAX_SCATTER;
  const a = baseAngle + (Math.random() * 2 - 1) * VOLLEY_CONE;
  const r = Math.sqrt(Math.random()) * scatter;

  b.startX = hand.x;
  b.startY = hand.y;

  b.targetX = clamp(
    hand.x + Math.cos(a) * r,
    BATU_RADIUS,
    window.innerWidth - BATU_RADIUS
  );

  b.targetY = clamp(
    hand.y + Math.sin(a) * r,
    BATU_RADIUS,
    window.innerHeight - BATU_RADIUS
  );

  b.flightT = 0;
  b.z = 0;
  b.noCatchTimer = THROW_GRACE;
  b.spinSpeed = (Math.random() * 2 - 1) * MAX_SPIN_SPEED;
  b.state = "thrown";
}

/* ---------- Hitboxes and catchability ---------- */

function isCatchable(b) {
  return (
    hand.mode === "open" &&
    b.noCatchTimer <= 0 &&
    b.vz < 0 &&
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
  const zoneW = GRAB_HITBOX_W * STICK_ZONE_FRACTION;
  const relX = x - hand.x;

  return (
    relX >= -GRAB_HITBOX_W / 2 &&
    relX <= -GRAB_HITBOX_W / 2 + zoneW &&
    Math.abs(y - hand.y) <= GRAB_HITBOX_H / 2
  );
}

function pointInGrabContact(x, y) {
  return (
    Math.abs(x - hand.x) <= GRAB_HITBOX_W / 2 &&
    Math.abs(y - hand.y) <= GRAB_HITBOX_H / 2
  );
}

function stickBatu(b) {
  const zoneW = GRAB_HITBOX_W * STICK_ZONE_FRACTION;

  b.state = "stuck";

  b.stickOffsetX = clamp(
    b.x - hand.x,
    -GRAB_HITBOX_W / 2,
    -GRAB_HITBOX_W / 2 + zoneW
  );

  b.stickOffsetY = clamp(
    b.y - hand.y,
    -GRAB_HITBOX_H / 2,
    GRAB_HITBOX_H / 2
  );
}

/* ---------- Per-frame updates ---------- */

function updateHand(deltaTime) {
  const t = 1 - Math.exp(-HAND_FOLLOW_SPEED * deltaTime);

  hand.x += (pointer.x - hand.x) * t;
  hand.y += (pointer.y - hand.y) * t;

  if (hand.mode === "closed") {
    hand.closeTimer -= deltaTime;

    if (hand.closeTimer <= 0) {
      hand.mode = "open";
    }
  }
}

function updateCharge(deltaTime) {
  if (!meter.active) return;

  if (heldBatu().length === 0) {
    setMeterActive(false);
    return;
  }

  meter.holdTime += deltaTime;

  const accel = METER_BASE_ACCEL + METER_ACCEL_GROWTH * meter.holdTime;

  meter.vel += accel * deltaTime;
  meter.value += meter.vel * deltaTime;

  if (meter.value >= 1) {
    meter.value = 1;
    meter.vel = 0;
  }
}

function updateBatu(deltaTime) {
  for (const b of batu) {
    if (b.state === "stuck") {
      b.x = hand.x + b.stickOffsetX;
      b.y = hand.y + b.stickOffsetY;
      b.z = 0;
      b.vz = 0;
      continue;
    }

    if (b.state !== "thrown") continue;

    if (b.noCatchTimer > 0) b.noCatchTimer -= deltaTime;

    b.vz -= GRAVITY * deltaTime;
    b.z += b.vz * deltaTime;

    b.rotation += b.spinSpeed * deltaTime;

    b.flightT += deltaTime;

    const progress = Math.min(b.flightT / b.flightTotal, 1);

    b.x = b.startX + (b.targetX - b.startX) * progress;
    b.y = b.startY + (b.targetY - b.startY) * progress;

    if (b.z <= 0) {
      b.z = 0;
      b.vz = 0;
      b.x = b.targetX;
      b.y = b.targetY;
      b.spinSpeed = 0;
      b.state = "ground";

      spawnDust(b.x, b.y);

      if (activeLevel !== null && !scrambleGrace) {
        triggerFail();
      }
    }
  }

  if (scrambleGrace && !batu.some((b) => b.state === "thrown")) {
    scrambleGrace = false;
  }

  if (hand.mode === "grab") {
    for (const b of batu) {
      if (b.state === "ground" && pointInGrabHitbox(b.x, b.y)) {
        floorPickCount++;
        stickBatu(b);

      } else if (
        activeLevel !== null &&
        !scrambleGrace &&
        gameState === "PLAYING" &&
        b.state === "ground" &&
        pointInGrabContact(b.x, b.y)
      ) {
        knockedFail();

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

  for (const b of batu) {
    if (b.state !== "thrown") continue;

    if (isCatchable(b) && pointInHandHitbox(b.x, b.y)) {
      pickUp(b);
    }
  }

  if (activeLevel !== null && gameState === "PLAYING") {
    if (floorPickCount > playground.nextGrab) {
      overGrabFail();
    }
  }
}

function update(deltaTime) {
  if (gameState === "LEVEL_FAILED") {
    fail.timer -= deltaTime;

    fail.flash = Math.max(0, fail.timer / FAIL_FREEZE_TIME) *
      (0.55 + 0.45 * Math.sin(performance.now() / 90));

    if (fail.timer <= 0) {
      if (infiniteMode) {
        infiniteMode = false;
        setState("GAME_OVER");
      } else {
        restartLevel();
      }
    }

    return;
  }

  if (gameState !== "PLAYING") return;

  updateHand(deltaTime);
  updateCharge(deltaTime);
  updateBatu(deltaTime);
  updateParticles(deltaTime);

  if (
    activeLevel !== null &&
    batu.length > 0 &&
    heldBatu().length === batu.length
  ) {
    onLevelWin();
  }

  // Idle tutorial
  if (activeLevel !== null) {
    idleTime += deltaTime;

    if (idleTime >= ENCIK_IDLE_REPEAT) {
      idleTime = 0;

      const levelName = LEVEL_NAMES[activeLevel] || `Level ${activeLevel}`;

      const tutorialText =
        (LEVELS[activeLevel] && LEVELS[activeLevel].tutorial) ||
        "tutorialFallback1";

      encikTeach([
        {
          text: tutorialText,
          pose: ENCIK_SPRITES[2],
          holdAfter: 5000,
        },
        {
          text: "tutorialFallback2",
          pose: ENCIK_SPRITES[1],
        },
      ]);
    }
  }
}

let idleTime = 0;

/* ---------- Level fail / restart ---------- */

function onLevelWin() {
  idleTime = 0;

  if (infiniteMode) {
    startInfiniteRound(true);
  } else {
    startLevel(activeLevel);
  }
}

function triggerFail() {
  if (gameState !== "PLAYING") return;

  gameState = "LEVEL_FAILED";
  fail.timer = FAIL_FREEZE_TIME;
  fail.flash = 1;

  encikTeach([
    {
      text: ENCIK_ADVICE_DROP,
      pose: ENCIK_SPRITES[0]
    }
  ]);
}

function overGrabFail() {
  if (gameState !== "PLAYING") return;

  gameState = "LEVEL_FAILED";
  fail.timer = FAIL_FREEZE_TIME;
  fail.flash = 1;

  encikTeach([
    {
      text: ENCIK_ADVICE_OVERGRAB,
      pose: ENCIK_SPRITES[0]
    }
  ]);
}

function knockedFail() {
  if (gameState !== "PLAYING") return;

  gameState = "LEVEL_FAILED";
  fail.timer = FAIL_FREEZE_TIME;
  fail.flash = 1;

  encikTeach([
    {
      text: ENCIK_ADVICE_KNOCK,
      pose: ENCIK_SPRITES[0]
    }
  ]);
}

function restartLevel() {
  if (activeLevel === null) {
    setState("PLAYING");
    return;
  }

  startLevel(activeLevel);
}

/* ---------- Board reset / scramble ---------- */

function resetGame() {
  spawnBatu(batu.length || BATU_COUNT);

  spaceHeld = false;
  particles = [];
  floorPickCount = 0;

  setMeterActive(false);

  meter.value = 0;
  hand.mode = "open";
  hand.closeTimer = 0;

  scrambleGrace = true;

  const cx = window.innerWidth / 2;
  const cy = window.innerHeight / 2;

  for (const b of batu) {
    b.x = cx;
    b.y = cy;

    const zPeak = 200 + Math.random() * 380;

    b.vz = Math.sqrt(2 * GRAVITY * zPeak);
    b.flightTotal = (2 * b.vz) / GRAVITY;

    const a = Math.random() * Math.PI * 2;
    const r = 150 + Math.random() * 300;

    b.startX = cx;
    b.startY = cy;

    b.targetX = clamp(
      cx + Math.cos(a) * r,
      BATU_RADIUS,
      window.innerWidth - BATU_RADIUS
    );

    b.targetY = clamp(
      cy + Math.sin(a) * r,
      BATU_RADIUS,
      window.innerHeight - BATU_RADIUS
    );

    b.flightT = 0;
    b.z = 0;
    b.noCatchTimer = THROW_GRACE;
    b.spinSpeed = (Math.random() * 2 - 1) * MAX_SPIN_SPEED;
    b.rotation = Math.random() * Math.PI * 2;
    b.state = "thrown";
  }
}

/* ---------- Playground toolbar ---------- */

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

function refreshToolbar() {
  document.getElementById("btn-add-batu").disabled = batu.length >= BATU_MAX;
  document.getElementById("btn-remove-batu").disabled = batu.length <= BATU_MIN;
}
