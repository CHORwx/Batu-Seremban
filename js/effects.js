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

/* ---------- En. Encik (menu mascot) ---------- */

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
