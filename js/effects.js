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
// { text, pose, values, speakMs?, pauseMs? } — the pose is which sprite
// he uses for that line; text is a translation key (language.js)
// resolved at display time, and values carries {placeholder}
// substitutions like { level: "Buah Satu" }.
// Default pacing: every line shows for exactly ENCIK_LINE_TIME. Lines
// may override with speakMs/pauseMs: he jitters (speaks) for speakMs,
// then stands still with the bubble readable for pauseMs before the
// next line — used by the level tutorials, whose rule text is long.
// When the queue empties after a scripted speech, Encik pops back
// down — unless cycling (menu mode), which requeues forever.
const encikQueue = [];
let encikTimer = null;
let encikCycling = false; // true = menu mode, never hide

// Bring Encik up on screen (pop-out). Clears any inline opacity left
// over from the in-game hand-proximity fade — he always reappears
// fully solid unless the hand gets near him again.
function showEncik() {
  const encik = document.getElementById("encik");
  encik.classList.add("visible");
  encik.style.opacity = "";
}

// Advance the speech queue once the current line is fully done (spoken
// AND its pause elapsed): chain the next line, hand over to the menu
// cycle, or pop down when the queue is empty.
function advanceEncikQueue() {
  if (encikQueue.length > 0) {
    // Chain the next queued line immediately.
    showEncikLine(encikQueue.shift());
  } else if (encikCycling) {
    // Menu rhythm: he finishes this line, then the speak-pause
    // cycle takes over (2 s speak, 3 s silent, next line).
    startMenuCycle();
  } else {
    // Scripted speech finished: pop back down into the corner.
    encikHide();
  }
}

// showEncikLine: display one line (jittering) for its speak phase, then
// stand silent for its pause phase (bubble stays readable), then chain
// the next queued line. The text is a translation key, resolved right
// before display so a language switch (settings page) takes effect on
// the next line.
function showEncikLine(line) {
  const encik = document.getElementById("encik");
  const bubble = document.getElementById("encik-bubble");
  const textEl = document.getElementById("encik-text");
  const sprite = document.getElementById("encik-sprite");

  textEl.textContent = gameText(line.text, line.values);
  if (line.pose) sprite.src = line.pose;

  bubble.classList.remove("hidden");
  showEncik();
  encik.classList.add("speaking");

  clearTimeout(encikTimer);
  // Per-line pacing: default is speak-only for ENCIK_LINE_TIME (pause
  // 0). Tutorial lines override with longer speak + a silent read
  // pause so players can actually finish reading the rule text.
  const speakMs = line.speakMs ?? ENCIK_LINE_TIME;
  const pauseMs = line.pauseMs ?? 0;
  encikTimer = setTimeout(() => {
    // Stop the jitter; the bubble text stays up through the pause.
    encik.classList.remove("speaking");
    if (pauseMs > 0) {
      encikTimer = setTimeout(advanceEncikQueue, pauseMs);
    } else {
      advanceEncikQueue();
    }
  }, speakMs);
}

// Menu rhythm controller: showMenuLine speaks one line for 2 s, then
// hides the bubble for a 3 s pause (Encik stays visible), then picks
// the next line — forever.
function showMenuLine(line) {
  const encik = document.getElementById("encik");
  const bubble = document.getElementById("encik-bubble");
  const textEl = document.getElementById("encik-text");
  const sprite = document.getElementById("encik-sprite");

  textEl.textContent = gameText(line.text);
  if (line.pose) sprite.src = line.pose;

  bubble.classList.remove("hidden");
  showEncik();
  encik.classList.add("speaking");

  clearTimeout(encikTimer);
  // Speak for 2 s...
  encikTimer = setTimeout(() => {
    // ...then pause silently for 3 s (he stays up, bubble hidden)...
    encik.classList.remove("speaking");
    bubble.classList.add("hidden");
    encikTimer = setTimeout(() => {
      // ...then the next line.
      showMenuLine(nextMenuLine());
    }, ENCIK_MENU_PAUSE_TIME);
  }, ENCIK_MENU_SPEAK_TIME);
}

// Kick off the rhythm from a currently-showing menu line: pause first,
// then continue the cycle.
function startMenuCycle() {
  const encik = document.getElementById("encik");
  const bubble = document.getElementById("encik-bubble");
  encik.classList.remove("speaking");
  bubble.classList.add("hidden");
  clearTimeout(encikTimer);
  encikTimer = setTimeout(() => {
    showMenuLine(nextMenuLine());
  }, ENCIK_MENU_PAUSE_TIME);
}

// Pick the next menu line (avoids repeating the one just shown).
// ENCIK_LINES hold translation keys, so the repeat-check compares the
// shown text against the CANDIDATE key's translation.
function nextMenuLine() {
  const lines = ENCIK_LINES.length;
  let idx = Math.floor(Math.random() * lines);
  const textEl = document.getElementById("encik-text");
  if (lines > 1 && textEl.textContent === gameText(ENCIK_LINES[idx])) {
    idx = (idx + 1) % lines; // skip the line he just said
  }
  const pose = ENCIK_SPRITES[Math.floor(Math.random() * ENCIK_SPRITES.length)];
  return { text: ENCIK_LINES[idx], pose };
}

// Menu greeting: enter cycling mode — Encik stays visible forever,
// cycling lines with the 2 s speak / 3 s pause rhythm.
function encikSpeak() {
  encikCycling = true;
  encikQueue.length = 0;
  showMenuLine(nextMenuLine());
}

// Scripted speech (levels): queue lines, show the first immediately.
// Lines are [{ text, pose, values? }] — text is a translation key;
// each shows for ENCIK_LINE_TIME, then the next; after the last, Encik
// pops back down.
function encikTeach(lines) {
  encikCycling = false;
  encikQueue.length = 0;
  clearTimeout(encikTimer);
  for (const l of lines) encikQueue.push(l);
  const first = encikQueue.shift();
  showEncikLine(first);
}

// Hide Encik (he pops back down into the corner) and stop any cycling.
// Also clears any hand-proximity fade so he doesn't stay transparent
// for his next appearance.
function encikHide() {
  encikCycling = false;
  encikQueue.length = 0;
  clearTimeout(encikTimer);
  const encik = document.getElementById("encik");
  encik.classList.remove("visible", "speaking");
  encik.style.opacity = "";
  document.getElementById("encik-bubble").classList.add("hidden");
}
