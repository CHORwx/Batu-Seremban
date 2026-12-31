"use strict";

/* ============================================================
 * render.js — all canvas drawing
 *
 * Layer order (back to front): background -> ground batu -> hand ->
 * batu on the hand -> thrown batu -> charge meter -> particles ->
 * level-fail red flash.
 * ============================================================ */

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

  // GAME_OVER and LEVEL_FINISHED freeze the play scene under their
  // overlays (same drawing path); DEMO draws the live scripted scene.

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

  // Encik transparency: fade when blocking the strength meter or when
  // the player's hand approaches / enters his box.
  updateEncikDimming();

  // Level fail: red flash washes over the frozen world.
  if (gameState === "LEVEL_FAILED" && fail.flash > 0) {
    ctx.fillStyle = `rgba(200, 30, 30, ${Math.min(fail.flash, 1) * 0.5})`;
    ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
  }
}

// Meter geometry mirrors drawChargeMeter (minus the shake, which the
// player doesn't need to read precisely).
const METER_W = 150, METER_H = 16;

// Hand-proximity fade: fully opaque until the hand is within
// HAND_FADE_RANGE px of Encik's box, then ramps to ENCIK_MIN_OPACITY
// as it reaches/enters the box.
const HAND_FADE_RANGE = 120;
const ENCIK_MIN_OPACITY = 0.35;

function updateEncikDimming() {
  const encikEl = document.getElementById("encik");
  if (!encikEl.classList.contains("visible")) return;

  let opacity = 1;

  // 1) Meter blocking: fixed heavy dim while charging on top of him.
  if (meter.active) {
    const mx = hand.x - METER_W / 2;
    const my = hand.y - HAND_SIZE * 0.68;
    const rect = encikEl.getBoundingClientRect();
    const overlaps =
      rect.left < mx + METER_W &&
      rect.right > mx &&
      rect.top < my + METER_H &&
      rect.bottom > my;
    if (overlaps) opacity = Math.min(opacity, 0.25);
  }

  // 2) Hand proximity: distance from the hand (centre) to Encik's box.
  //    Distance 0 (inside) -> ENCIK_MIN_OPACITY; HAND_FADE_RANGE -> 1.
  const rect = encikEl.getBoundingClientRect();
  const dx = Math.max(rect.left - hand.x, 0, hand.x - rect.right);
  const dy = Math.max(rect.top - hand.y, 0, hand.y - rect.bottom);
  const dist = Math.hypot(dx, dy);
  const t = Math.min(dist / HAND_FADE_RANGE, 1);
  opacity = Math.min(opacity, ENCIK_MIN_OPACITY + (1 - ENCIK_MIN_OPACITY) * t);

  encikEl.style.opacity = opacity.toFixed(2);
  // Keep the CSS class out of this path — inline style is authoritative.
  encikEl.classList.remove("dimmed");
}
