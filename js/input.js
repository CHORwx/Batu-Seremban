"use strict";

/* ============================================================
 * input.js — mouse, touch, and keyboard handling
 *
 * One handler feeds both mouse and touch so mobile support costs
 * nothing extra. All gameplay input is gated on gameState.
 * ============================================================ */

function onPointerMove(clientX, clientY) {
  // During the scripted demo the system owns the hand — player cursor
  // movement is ignored until control returns.
  if (gameState === "DEMO") return;
  pointer.x = clientX;
  pointer.y = clientY;
}

window.addEventListener("mousemove", (e) => onPointerMove(e.clientX, e.clientY));
window.addEventListener("touchmove", (e) => {
  const t = e.touches[0];
  if (t) onPointerMove(t.clientX, t.clientY);
}, { passive: true });
window.addEventListener("touchstart", (e) => {
  const t = e.touches[0];
  if (t) onPointerMove(t.clientX, t.clientY);
}, { passive: true });

// Hold click/tap: open hand turns into the grab sprite; batu touched by
// its thin hitbox stick to it while it sweeps around. Charging a throw
// (holding Space) locks the hand — no grabbing mid-charge.
window.addEventListener("pointerdown", (e) => {
  if (gameState !== "PLAYING") return;
  onPointerMove(e.clientX, e.clientY);
  idleTime = 0; // player acted — re-arm the idle tutorial timer
  if (hand.mode === "open" && !meter.active) {
    hand.mode = "grab";
    // Duck the toolbar while grabbing, same as charging a throw.
    refreshToolbarDucking();
  }
});

// Release: the stuck batu vanish into the fist, which shows the closed
// sprite briefly before returning to the open palm.
window.addEventListener("pointerup", (e) => {
  if (gameState !== "PLAYING") return;
  onPointerMove(e.clientX, e.clientY);
  idleTime = 0;
  if (hand.mode === "grab") releaseGrab();
});

window.addEventListener("keydown", (e) => {
  if (gameState !== "PLAYING") return;
  if (e.code === "Space") {
    e.preventDefault(); // stop the page from scrolling
    if (!e.repeat) {
      spaceHeld = true;
      idleTime = 0;
      // Start a fresh sweep each time charging begins.
      setMeterActive(heldBatu().length > 0);
      meter.value = 0;
      meter.vel = METER_START_SPEED;
      meter.holdTime = 0;
    }
  } else if (e.code === "KeyR") {
    // Reset: unlimited in playground; levels have RESETS_MAX per
    // attempt (refilled on level start/restart). At zero, Encik
    // scolds and the reset is refused.
    if (activeLevel === null) {
      resetGame();
    } else if (resetsLeft > 0) {
      resetsLeft--;
      updateTrackerDisplay();
      resetGame();
    } else {
      encikTeach([{ text: ENCIK_ADVICE_NORESET, pose: ENCIK_SPRITES[0] }]);
    }
  }
});

window.addEventListener("keyup", (e) => {
  if (e.code === "Space") {
    spaceHeld = false;
    if (meter.active) throwBatu();
  }
});

// Don't get stuck in grab mode / thinking space is held after tab switches.
window.addEventListener("blur", () => {
  spaceHeld = false;
  setMeterActive(false);
  if (hand.mode === "grab") releaseGrab();
});
