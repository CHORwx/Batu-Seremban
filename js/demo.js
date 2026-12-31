"use strict";

/* ============================================================
 * demo.js — scripted slow-motion level tutorial
 *
 * When a level starts, the system takes control of the hand and
 * performs one full toss-grab-catch cycle in slow motion while
 * Encik narrates. Player input is locked (the input handlers only
 * respond in PLAYING, and the demo runs in the DEMO state).
 *
 * Phases (real-time durations from DEMO_PHASE_MS):
 *   GRAB   — hand moves to batu 1, grabs it, releases into palm
 *   CHARGE — meter charges; the throw releases at phase end
 *   GRAB2  — hand grabs batu 2 from the floor while batu 1 flies
 *   CATCH  — hand moves under the falling batu and catches it
 *   FINISH — "good luck" line; then the level resets for real play
 * ============================================================ */

/* ---------- Demo state ---------- */

const demo = {
  active: false, // true while the scripted demo runs
  phase: null, // "GRAB" | "CHARGE" | "GRAB2" | "CATCH" | "FINISH"
  phaseTime: 0, // ms elapsed in the current phase
  batu1: null, // the ibu batu (grabbed, thrown, caught)
  batu2: null, // the second ground batu (grabbed mid-flight)
  grabbed1: false, // batu1 stuck + released into palm during GRAB?
  thrown: false, // the toss happened during CHARGE?
  caught: false, // the airborne batu was caught during CATCH?
};

// Start the scripted demo: board with exactly 2 ground batu, hand
// parked below them, Encik narrating. Called by startLevel().
function startDemo() {
  // Two batu on the floor, side by side, in the lower middle of the
  // screen. Everything else is cleared.
  batu = [];
  batu.push(makeBatu(0), makeBatu(1));
  const cx = window.innerWidth / 2;
  const y = window.innerHeight * 0.62;
  const gap = window.innerWidth * DEMO_BATU_SPACING;
  batu[0].x = cx - gap / 2;
  batu[0].y = y;
  batu[1].x = cx + gap / 2;
  batu[1].y = y;
  demo.batu1 = batu[0];
  demo.batu2 = batu[1];
  demo.batu1.rotation = 0;
  demo.batu2.rotation = 0;

  // Hand starts parked below the batu, open.
  hand.mode = "open";
  hand.closeTimer = 0;
  pointer.x = cx;
  pointer.y = y + 260;
  hand.x = pointer.x;
  hand.y = pointer.y;

  // Clean slate for effects and meters.
  particles = [];
  setMeterActive(false);
  meter.value = 0;
  spaceHeld = false;
  floorPickCount = 0;
  ibuTaken = false;

  demo.active = true;
  demo.phase = "GRAB";
  demo.phaseTime = 0;
  demo.grabbed1 = false;
  demo.thrown = false;
  demo.caught = false;

  setState("DEMO");
  encikTeach([{ text: "demo1", pose: ENCIK_SPRITES[2] }]);
}

// Per-frame demo driver. deltaTime is REAL seconds; the physics in
// mechanics.update() runs on DEMO_TIMESCALE-scaled time.
function updateDemo(deltaTime) {
  const b1 = demo.batu1;
  const b2 = demo.batu2;
  const total = DEMO_PHASE_MS[demo.phase];
  demo.phaseTime += deltaTime * 1000;
  // 0..1 progress through the current phase.
  const t = Math.min(demo.phaseTime / total, 1);
  // Eased hand target interpolation (ease-in-out for smooth motion).
  const ease = t * t * (3 - 2 * t);

  // Move the hand target depending on the phase; the hand itself
  // follows via the normal lerp in updateHand, so motion looks
  // player-like rather than teleporting.
  switch (demo.phase) {
    case "GRAB": {
      // Glide onto batu 1's sticky zone (left side of the grab).
      const tx = b1.x + 20;
      const ty = b1.y;
      pointer.x = lerp(pointer.x, tx, 0.08 + ease * 0.1);
      pointer.y = lerp(pointer.y, ty, 0.08 + ease * 0.1);
      // Once close, grab (system "holds click").
      if (!demo.grabbed1 && Math.hypot(pointer.x - tx, pointer.y - ty) < 30) {
        hand.mode = "grab";
        demo.grabbed1 = true;
      }
      // Near the end, release (system "releases click") — stuck batu
      // go into the palm via the normal releaseGrab path.
      if (demo.grabbed1 && demo.phaseTime > total * 0.8) {
        releaseGrab();
      }
      if (demo.phaseTime >= total) {
        demo.phase = "CHARGE";
        demo.phaseTime = 0;
        encikTeach([{ text: "demo2", pose: ENCIK_SPRITES[2] }]);
      }
      break;
    }

    case "CHARGE": {
      // The meter charges like a player holding Space.
      if (!meter.active) setMeterActive(true);
      // Aim for a toss whose slow-mo flight spans GRAB2 (3 s) + CATCH
      // (2 s) with margin: ~7 s real = ~1.75 s in-game flight, i.e.
      // zPeak ~460 px, which meter value ~0.55 produces.
      if (meter.value < 0.55) {
        meter.value = Math.min(0.55, meter.value + deltaTime * 0.25);
      }
      if (demo.phaseTime >= total) {
        // Release: the throw itself (throwBatu resets the meter).
        demo.thrown = true;
        throwBatu();
        // Slow the flight slightly more: re-derive flightTotal so the
        // toss stays airborne through the whole remaining demo.
        const flight = demo.batu1;
        if (flight && flight.state === "thrown") {
          flight.flightTotal = Math.max(flight.flightTotal, (DEMO_PHASE_MS.GRAB2 + DEMO_PHASE_MS.CATCH + 1500) / 1000 * DEMO_TIMESCALE);
          // Recompute the height to match the stretched flight.
          flight.vz = (flight.flightTotal * GRAVITY) / 2;
        }
        demo.phase = "GRAB2";
        demo.phaseTime = 0;
        encikTeach([{ text: "demo3", pose: ENCIK_SPRITES[2] }]);
      }
      break;
    }

    case "GRAB2": {
      // Glide to batu 2 and grab it while batu 1 is in the air.
      const tx = b2.x + 20;
      const ty = b2.y;
      pointer.x = lerp(pointer.x, tx, 0.08 + ease * 0.1);
      pointer.y = lerp(pointer.y, ty, 0.08 + ease * 0.1);
      if (hand.mode === "open" && Math.hypot(pointer.x - tx, pointer.y - ty) < 30) {
        hand.mode = "grab";
      }
      if (demo.phaseTime >= total) {
        releaseGrab();
        demo.phase = "CATCH";
        demo.phaseTime = 0;
        encikTeach([{ text: "demo4", pose: ENCIK_SPRITES[2] }]);
      }
      break;
    }

    case "CATCH": {
      // Track the falling batu with the open palm. The phase waits for
      // the actual catch (min 2 s), with a hard timeout so a missed
      // catch can't stall the demo forever.
      if (hand.mode !== "grab") {
        pointer.x = lerp(pointer.x, b1.x, 0.15);
        pointer.y = lerp(pointer.y, b1.y, 0.15);
      }
      const waited = demo.phaseTime >= total;
      if ((waited && demo.caught) || demo.phaseTime >= total * 3) {
        demo.phase = "FINISH";
        demo.phaseTime = 0;
        encikTeach([{ text: "demo5", pose: ENCIK_SPRITES[1] }]);
      }
      break;
    }

    case "FINISH": {
      // Just let the line sit; the level resets when time is up.
      if (demo.phaseTime >= total) {
        endDemo();
      }
      break;
    }
  }

  // Track catch success for phase transition.
  if (demo.phase === "CATCH" && b1.state === "inHand") {
    demo.caught = true;
  }
}

// End of the demo: restore normal speed, reset the board for real
// play, hand control back to the player.
function endDemo() {
  demo.active = false;
  demo.phase = null;
  encikHide();
  startLevel(activeLevel); // full board, tutorial, player control
}

// Simple linear interpolation helper (pointer easing).
function lerp(a, b, t) {
  return a + (b - a) * t;
}
