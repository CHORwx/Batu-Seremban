"use strict";

/* ============================================================
 * assets.js — canvas setup and image loading
 *
 * All images are loaded once here. The batu sprite system (unique
 * sprites + hue-shifted variants for extras) is also in this file.
 * ============================================================ */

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

/* ---------- Hand sprites ---------- */

const openImage = new Image();
openImage.src = "assets/hand/Open.png";

const closeImage = new Image();
closeImage.src = "assets/hand/Close.png";

const grabImage = new Image();
grabImage.src = "assets/hand/Grab.png";

/* ---------- Batu sprites ---------- */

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

/* ---------- Small shared helpers ---------- */

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}
