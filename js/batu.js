"use strict";

/* ============================================================
 * batu.js — stone creation and layout
 *
 * A batu's life: ground -> grabbed (stuck) -> held (inHand) ->
 * thrown -> caught | landed. State transitions live in mechanics.js.
 * ============================================================ */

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
