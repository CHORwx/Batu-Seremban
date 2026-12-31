"use strict";

/* ============================================================
 * main.js — game loop, level startup, and button wiring
 *
 * This is the entry point: it ties every module together and starts
 * the requestAnimationFrame loop. Loaded last (see index.html).
 * ============================================================ */

/* ---------- Main loop ---------- */

let lastTime = performance.now();

function gameLoop(now) {
  // Clamp deltaTime so tab-switch pauses don't cause a huge jump.
  const deltaTime = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  update(deltaTime);
  render();

  requestAnimationFrame(gameLoop);
}

/* ---------- Level startup ---------- */

// True while the scripted demo should play before this level's first
// real attempt. Cleared once the demo has run so fail-restarts,
// replays, and infinite re-entries skip straight to gameplay.
let demoPending = false;

// Start a level: applies its configured rules from LEVELS, then sets
// up a clean board and the Encik tutorial for that buah stage. The
// FIRST entry into a level plays the scripted slow-mo demo first.
function startLevel(n) {
  const rules = LEVELS[n];
  if (!rules) return; // unconfigured level — do nothing
  activeLevel = n;
  playground.toss = rules.toss;
  playground.nextGrab = rules.nextGrab;
  playground.nextDrop = rules.nextDrop;
  resetsLeft = RESETS_MAX; // fresh attempt, fresh reset allowance

  if (demoPending) {
    // One-time scripted demo: system-controlled slow-mo walkthrough.
    // endDemo() re-enters here with demoPending cleared for real play.
    demoPending = false;
    idleTime = 0;
    startDemo();
    return;
  }

  resetGame();
  setState("PLAYING");
  idleTime = 0;
  // Line 1 is the level-specific rule text (a translation key); line 2
  // is the shared goal. {level} is substituted at display time.
  const levelName = LEVEL_NAMES[n] || `Level ${n}`;
  encikTeach([
    {
      text: rules.tutorial || ENCIK_TUTORIAL_FALLBACK[0].text,
      values: { level: levelName },
      pose: ENCIK_SPRITES[2],
    },
    { text: ENCIK_TUTORIAL_FALLBACK[1].text, pose: ENCIK_SPRITES[1] },
  ]);
}

/* ---------- Infinite mode ---------- */

// Levels with configured rules, for the random pool. Null entries
// (buah stages not yet implemented) are excluded — LEVELS[n].toss
// would crash the round startup if picked.
function configuredLevels() {
  return Object.keys(LEVELS).map(Number).filter((n) => LEVELS[n] !== null);
}

// One Infinite round: pick a random level from the pool, announce it
// via Encik, and start it. congrats=true means the previous level was
// just cleared, so Encik congratulates before announcing the new one.
function startInfiniteRound(congrats) {
  const pool = configuredLevels();
  const n = pool[Math.floor(Math.random() * pool.length)];
  const levelName = LEVEL_NAMES[n] || `Level ${n}`;

  activeLevel = n;
  const rules = LEVELS[n];
  playground.toss = rules.toss;
  playground.nextGrab = rules.nextGrab;
  playground.nextDrop = rules.nextDrop;
  resetsLeft = RESETS_MAX; // fresh round, fresh reset allowance
  resetGame();
  setState("PLAYING");
  idleTime = 0;
  // Level timer starts now — the clear award decays with elapsed time.
  score.levelStartTime = performance.now();

  const lines = congrats ? ENCIK_INFINITE_CONGRATS : ENCIK_INFINITE_START;
  // {level} is substituted at display time, after translation.
  encikTeach(lines.map((l) => ({ ...l, values: { level: levelName } })));
}

function startInfinite() {
  infiniteMode = true;
  score.total = 0; // fresh run, fresh score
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

  // Menu: Playground starts the free-play mode; Levels opens level
  // selection; other modes come later.
  document.getElementById("btn-playground").addEventListener("click", () => {
    activeLevel = null;
    resetGame();
    setState("PLAYING");
  });
  document.getElementById("btn-levels").addEventListener("click", () => {
    setState("LEVELS");
  });
  // Infinite: random levels chained back-to-back until a loss.
  document.getElementById("btn-infinite").addEventListener("click", startInfinite);
  // Game Over screen: Try Again restarts the Infinite run; the menu
  // button exits to the main menu.
  document.getElementById("btn-gameover-tryagain").addEventListener("click", () => {
    startInfinite();
  });
  document.getElementById("btn-gameover-menu").addEventListener("click", () => {
    setState("MENU");
  });
  // Finished screen: replay the same level, or return to the menu.
  document.getElementById("btn-replay-level").addEventListener("click", () => {
    startLevel(activeLevel);
  });
  document.getElementById("btn-finished-menu").addEventListener("click", () => {
    setState("MENU");
  });
  document.getElementById("btn-levels-back").addEventListener("click", () => {
    setState("MENU");
  });
  document.querySelectorAll(".level-btn[data-level]").forEach((btn) => {
    btn.addEventListener("click", () => {
      // First entry into a level from the selection screen plays the
      // scripted demo; replays and restarts skip it.
      demoPending = true;
      startLevel(Number(btn.dataset.level));
    });
  });

  // Playground toolbar.
  document.getElementById("btn-add-batu").addEventListener("click", addBatu);
  document.getElementById("btn-remove-batu").addEventListener("click", removeBatu);
  document.getElementById("btn-back").addEventListener("click", () => {
    infiniteMode = false; // leaving mid-run cancels the Infinite chain
    setState("MENU");
  });

  // Toss stepper: player-tunable toss count in Playground mode.
  // Range 1..5 — the playground is rule-free.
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

// The settings page is a separate HTML document; the game fully
// reloads when returning, which re-reads language + sensitivity.
const settingsButton = document.getElementById("btn-settings");
if (settingsButton) {
  settingsButton.addEventListener("click", () => {
    window.location.href = "settings/settings.html";
  });
}
