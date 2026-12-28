"use strict";

/* ============================================================
 * backgrounds.js — wooden table (in-game) and kampung menu image
 *
 * The wood table is generated procedurally into an offscreen canvas
 * (seeded PRNG, regenerated on resize). The kampung painting is
 * cover-fit to the window, blurred, with a warm scrim.
 * ============================================================ */

/* ---------- Procedural wooden table ---------- */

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

/* ---------- Kampung image for the menu ---------- */

// Blurred kampung painting (cover-fit to the window) behind the menu.
const kampungImage = new Image();
kampungImage.src = "assets/backgrounds/kampung.jpg";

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
