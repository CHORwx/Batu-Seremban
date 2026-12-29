
"use strict";

/* ============================================================
 * main.js — game loop, level startup, and button wiring
 * ============================================================ */

/* ---------- Main loop ---------- */

let lastTime = performance.now();

function gameLoop(now) {
  const deltaTime = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  update(deltaTime);
  render();

  requestAnimationFrame(gameLoop);
}

/* ---------- Level startup ---------- */

function startLevel(n) {
  const rules = LEVELS[n];
  if (!rules) return;

  activeLevel = n;
  playground.toss = rules.toss;
  playground.nextGrab = rules.nextGrab;
  playground.nextDrop = rules.nextDrop;

  resetGame();
  setState("PLAYING");
  idleTime = 0;

  const levelName = LEVEL_NAMES[n] || `Level ${n}`;

  // Translate the tutorial text according to the selected language.
  const tutorialKey =
    rules.tutorial || ENCIK_TUTORIAL_FALLBACK[0].text;

  encikTeach([
    {
      text: gameText(tutorialKey, { level: levelName }),
      pose: ENCIK_SPRITES[2],
      holdAfter: 5000
    },
    {
      text: gameText(ENCIK_TUTORIAL_FALLBACK[1].text),
      pose: ENCIK_SPRITES[1]
    }
  ]);
}

/* ---------- Infinite mode ---------- */

// Only include levels that have configured rules.
function configuredLevels() {
  return Object.keys(LEVELS)
    .filter((key) => LEVELS[key])
    .map(Number);
}

// One Infinite round.
function startInfiniteRound(congrats) {
  const pool = configuredLevels();

  if (pool.length === 0) {
    console.warn("No configured levels available.");
    return;
  }

  const n = pool[Math.floor(Math.random() * pool.length)];
  const levelName = LEVEL_NAMES[n] || `Level ${n}`;

  activeLevel = n;

  const rules = LEVELS[n];

  playground.toss = rules.toss;
  playground.nextGrab = rules.nextGrab;
  playground.nextDrop = rules.nextDrop;

  resetGame();
  setState("PLAYING");
  idleTime = 0;

  const lines = congrats
    ? ENCIK_INFINITE_CONGRATS
    : ENCIK_INFINITE_START;

  // Translate each announcement and replace the level placeholder.
  const translatedLines = lines.map((line) => ({
    ...line,
    text: gameText(line.text, { level: levelName })
  }));

  encikTeach(translatedLines);
}

function startInfinite() {
  infiniteMode = true;
  startInfiniteRound(false);
}

/* ---------- Init ---------- */

function init() {
  pointer.x = window.innerWidth / 2;
  pointer.y = window.innerHeight / 2;

  hand.x = pointer.x;
  hand.y = pointer.y;

  spawnBatu(BATU_COUNT);
  refreshToolbar();
  updateTrackerDisplay();

  // Playground.
  document.getElementById("btn-playground").addEventListener("click", () => {
    activeLevel = null;
    resetGame();
    setState("PLAYING");
  });

  // Level selection.
  document.getElementById("btn-levels").addEventListener("click", () => {
    setState("LEVELS");
  });

  // Infinite mode.
  document.getElementById("btn-infinite").addEventListener("click", startInfinite);

  // Game over screen.
  document.getElementById("btn-gameover-menu").addEventListener("click", () => {
    setState("MENU");
  });

  // Back from level selection.
  document.getElementById("btn-levels-back").addEventListener("click", () => {
    setState("MENU");
  });

  // Level buttons.
  document.querySelectorAll(".level-btn[data-level]").forEach((btn) => {
    btn.addEventListener("click", () => {
      startLevel(Number(btn.dataset.level));
    });
  });

  // Playground toolbar.
  document.getElementById("btn-add-batu").addEventListener("click", addBatu);
  document.getElementById("btn-remove-batu").addEventListener("click", removeBatu);

  // Back to menu.
  document.getElementById("btn-back").addEventListener("click", () => {
    infiniteMode = false;
    setState("MENU");
  });

  // Toss stepper.
  document.getElementById("toss-inc").addEventListener("click", () => {
    playground.toss = Math.min(playground.toss + 1, 5);
    updateTrackerDisplay();
  });

  document.getElementById("toss-dec").addEventListener("click", () => {
    playground.toss = Math.max(playground.toss - 1, 1);
    updateTrackerDisplay();
  });

  setState("MENU");
  requestAnimationFrame(gameLoop);
}

init();

/* ---------- Settings button ---------- */

const settingsButton = document.getElementById("btn-settings");

if (settingsButton) {
  settingsButton.addEventListener("click", function () {
    window.location.href = "settings/settings.html";
  });
}
