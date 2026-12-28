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

// Start a level: sets the tracker requirements for its buah stage.
// Only Buah Satu exists for now — later levels get their own configs.
function startLevel(n) {
  activeLevel = n;
  playground.toss = 1;
  playground.nextGrab = 1;
  playground.nextDrop = 0; // 0 renders as "-" in level 1
  resetGame();
  setState("PLAYING");
  idleTime = 0;
  // Encik pops out to teach the rules on every level entry (and after
  // every fail-restart, since restartLevel() routes through here).
  encikTeach(ENCIK_TUTORIAL_SATU.map((l) => ({ ...l })));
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
  document.getElementById("btn-levels-back").addEventListener("click", () => {
    setState("MENU");
  });
  document.querySelectorAll(".level-btn[data-level]").forEach((btn) => {
    btn.addEventListener("click", () => startLevel(Number(btn.dataset.level)));
  });

  // Playground toolbar.
  document.getElementById("btn-add-batu").addEventListener("click", addBatu);
  document.getElementById("btn-remove-batu").addEventListener("click", removeBatu);
  document.getElementById("btn-back").addEventListener("click", () => {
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
