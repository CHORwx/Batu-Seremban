"use strict";

/* ============================================================
 * effects.js — dust particles and En. Encik the menu mascot
 * ============================================================ */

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

/* ---------- En. Encik (menu mascot & level tutor) ---------- */

// Speech queue: lines are shown one after another. Each entry is
// { text, pose, holdAfter } — the pose is which sprite he uses for
// that line, and holdAfter is how long the bubble stays on screen
// after the jitter ends, before the next line begins (ms).
const encikQueue = [];
let encikTimer = null;

// showEncikLine: display one line, jitter while "speaking" (random
// 1-2 s), hold the bubble for holdAfter ms, then chain the next
// queued line. When the queue is empty after the hold, Encik pops
// back down into the corner — he only reappears when something makes
// him speak again (menu entry, level start, fail, idle repeat).
function showEncikLine(text, spriteSrc, holdAfter = 1500) {
  const encik = document.getElementById("encik");
  const bubble = document.getElementById("encik-bubble");
  const textEl = document.getElementById("encik-text");
  const sprite = document.getElementById("encik-sprite");

  textEl.textContent = text;
  if (spriteSrc) sprite.src = spriteSrc;

  bubble.classList.remove("hidden");
  encik.classList.add("visible");
  encik.classList.add("speaking");

  clearTimeout(encikTimer);
  const speakTime = ENCIK_SPEAK_MIN + Math.random() * (ENCIK_SPEAK_MAX - ENCIK_SPEAK_MIN);
  encikTimer = setTimeout(() => {
    encik.classList.remove("speaking");
    if (encikQueue.length > 0) {
      // Chain the next queued line after this line's hold.
      const next = encikQueue.shift();
      encikTimer = setTimeout(
        () => showEncikLine(next.text, next.pose, next.holdAfter),
        holdAfter
      );
    } else {
      // Speech finished: pop back down (bubble hides with him).
      encikTimer = setTimeout(() => encikHide(), holdAfter);
    }
  }, speakTime);
}

// Menu greeting: one random flavour line, random pose.
function encikSpeak() {
  const line = ENCIK_LINES[Math.floor(Math.random() * ENCIK_LINES.length)];
  const pose = ENCIK_SPRITES[Math.floor(Math.random() * ENCIK_SPRITES.length)];
  encikQueue.length = 0; // cancel any scripted speech
  clearTimeout(encikTimer);
  showEncikLine(line, pose);
}

// Scripted speech: queue lines, show the first immediately. Lines are
// [{ text, pose, holdAfter }] — used for level tutorials and fail
// advice. holdAfter on line N paces the gap before line N+1.
function encikTeach(lines) {
  encikQueue.length = 0;
  clearTimeout(encikTimer);
  for (const l of lines) encikQueue.push(l);
  const first = encikQueue.shift();
  showEncikLine(first.text, first.pose, first.holdAfter);
}

// Hide Encik (he pops back down into the corner).
function encikHide() {
  const encik = document.getElementById("encik");
  encikQueue.length = 0;
  clearTimeout(encikTimer);
  encik.classList.remove("visible", "speaking");
  document.getElementById("encik-bubble").classList.add("hidden");
}
