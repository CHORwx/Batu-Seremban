
"use strict";

/* ============================================================
 * effects.js — dust particles and En. Encik the menu mascot
 * ============================================================ */

/* ---------- Dust particles ---------- */

function spawnDust(x, y) {
  for (let i = 0; i < DUST_COUNT; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = DUST_MIN_SPEED + Math.random() * (DUST_MAX_SPEED - DUST_MIN_SPEED);

    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed * 0.45,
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
    p.vx *= 1 - 2.5 * deltaTime;
    p.vy *= 1 - 2.5 * deltaTime;
    p.life -= deltaTime;
  }

  particles = particles.filter((p) => p.life > 0);
}

function drawParticles() {
  for (const p of particles) {
    const t = p.life / p.maxLife;

    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (1.6 - t * 0.6), 0, Math.PI * 2);
    ctx.fillStyle = `rgba(180, 140, 95, ${0.5 * t})`;
    ctx.fill();
  }
}

/* ---------- En. Encik ---------- */

const encikQueue = [];
let encikTimer = null;

// Translate a key before displaying it.
function showEncikLine(text, spriteSrc, holdAfter = 1500) {
  const encik = document.getElementById("encik");
  const bubble = document.getElementById("encik-bubble");
  const textEl = document.getElementById("encik-text");
  const sprite = document.getElementById("encik-sprite");

  // Automatically translate the text key.
  textEl.textContent = gameText(text);

  if (spriteSrc) sprite.src = spriteSrc;

  bubble.classList.remove("hidden");
  encik.classList.add("visible");
  encik.classList.add("speaking");

  clearTimeout(encikTimer);

  const speakTime = ENCIK_SPEAK_MIN +
    Math.random() * (ENCIK_SPEAK_MAX - ENCIK_SPEAK_MIN);

  encikTimer = setTimeout(() => {
    encik.classList.remove("speaking");

    if (encikQueue.length > 0) {
      const next = encikQueue.shift();

      encikTimer = setTimeout(
        () => showEncikLine(next.text, next.pose, next.holdAfter),
        holdAfter
      );
    } else {
      encikTimer = setTimeout(() => encikHide(), holdAfter);
    }
  }, speakTime);
}

// Random menu greeting.
function encikSpeak() {
  const line = ENCIK_LINES[
    Math.floor(Math.random() * ENCIK_LINES.length)
  ];

  const pose = ENCIK_SPRITES[
    Math.floor(Math.random() * ENCIK_SPRITES.length)
  ];

  encikQueue.length = 0;
  clearTimeout(encikTimer);

  showEncikLine(line, pose);
}

// Scripted speech.
function encikTeach(lines) {
  encikQueue.length = 0;
  clearTimeout(encikTimer);

  for (const l of lines) {
    encikQueue.push(l);
  }

  const first = encikQueue.shift();

  if (first) {
    showEncikLine(first.text, first.pose, first.holdAfter);
  }
}

// Hide Encik.
function encikHide() {
  const encik = document.getElementById("encik");

  encikQueue.length = 0;
  clearTimeout(encikTimer);

  encik.classList.remove("visible", "speaking");

  document.getElementById("encik-bubble").classList.add("hidden");
}
