
"use strict";

/* ============================================================
 * config.js — every tunable number in one place
 * ============================================================ */

/* ---------- Hand ---------- */

const HAND_SIZE = 220;

let HAND_FOLLOW_SPEED = 14;

try {
    const savedSettings = JSON.parse(
        localStorage.getItem("batuSerembanSettings")
    );

    if (savedSettings && Number.isFinite(Number(savedSettings.sensitivity))) {
        const sensitivity = Math.max(
            1,
            Math.min(10, Number(savedSettings.sensitivity))
        );

        HAND_FOLLOW_SPEED = 2 + sensitivity * 2.4;
    }
} catch (error) {
    console.warn("Could not load mouse sensitivity:", error);
}

const HOLD_CLOSE_DURATION = 0.3;

const HAND_HITBOX_W = HAND_SIZE * 0.62;
const HAND_HITBOX_H = HAND_SIZE * 0.74;

const GRAB_HITBOX_W = HAND_SIZE * 0.26;
const GRAB_HITBOX_H = HAND_SIZE * 0.82;

const STICK_ZONE_FRACTION = 0.5;

const HOLD_SLOTS = [
    { x: -40, y: -16 },
    { x: -20, y: 18 },
    { x: 0, y: -26 },
    { x: 20, y: 18 },
    { x: 40, y: -16 },
];

/* ---------- Batu ---------- */

const BATU_SIZE = 64;
const BATU_RADIUS = 26;
const BATU_COUNT = 5;
const BATU_MIN = 5;
const BATU_MAX = 11;

const BATU_SPRITE_FILES = [
    "assets/batu/Batu 1.png",
    "assets/batu/Batu 2.png",
    "assets/batu/Batu 3.png",
    "assets/batu/Batu 4.png",
];

const BATU_HUE_SHIFTS = [120, 240, 60, 300, 180];

/* ---------- Throw physics ---------- */

const GRAVITY = 3600;
const THROW_HEIGHT_MIN = 140;
const THROW_HEIGHT_MAX = 720;
const MAX_SCATTER = 460;
const THROW_GRACE = 0.3;

const MAX_SPIN_SPEED = 6;
const VOLLEY_CONE = Math.PI / 6;
const VOLLEY_STRENGTH_JITTER = 0.12;

/* ---------- Catching ---------- */

const CATCH_MIN_Z = 40;
const CATCH_MAX_Z = 340;
const STICK_MAX_Z = 300;

/* ---------- Strength meter ---------- */

const METER_BASE_ACCEL = 0.9;
const METER_ACCEL_GROWTH = 1;
const METER_START_SPEED = 1;
const METER_MAX_VIBRATION = 4;

/* ---------- Dust particles ---------- */

const DUST_COUNT = 10;
const DUST_MIN_SPEED = 40, DUST_MAX_SPEED = 160;
const DUST_LIFETIME = 0.6;
const DUST_SIZE = 7;

/* ---------- Level rules ---------- */

const FAIL_FREEZE_TIME = 1.2;

const LEVELS = {
    1: {
        toss: 1,
        nextGrab: 1,
        nextDrop: 0,
        tutorial: "tutorial1"
    },
    2: null,
    3: null,
    4: null,
    5: null,
};

const LEVEL_NAMES = {
    1: "Buah Satu",
    2: "Buah Dua",
    3: "Buah Tiga",
    4: "Buah Empat",
    5: "Buah Lima",
};

/* ---------- Infinite mode ---------- */

let infiniteMode = false;

/* ---------- En. Encik (menu mascot) ---------- */

const ENCIK_LINES = [
    "encik1",
    "encik2",
    "encik3",
    "encik4"
];

const ENCIK_SPRITES = [
    "assets/characters/Huh.png",
    "assets/characters/Thumbs-up.png",
    "assets/characters/Point.png",
];

const ENCIK_SPEAK_MIN = 1000;
const ENCIK_SPEAK_MAX = 2000;

/* ---------- Fail advice ---------- */

const ENCIK_ADVICE_DROP = "adviceDrop";
const ENCIK_ADVICE_OVERGRAB = "adviceOvergrab";
const ENCIK_ADVICE_KNOCK = "adviceKnock";

/* ---------- Infinite announcements ---------- */

const ENCIK_INFINITE_START = [
    {
        text: "infiniteStart1",
        pose: ENCIK_SPRITES[2],
        holdAfter: 5000
    },
    {
        text: "infiniteStart2",
        pose: ENCIK_SPRITES[1]
    },
];

const ENCIK_INFINITE_CONGRATS = [
    {
        text: "infiniteCongrats1",
        pose: ENCIK_SPRITES[1],
        holdAfter: 4000
    },
    {
        text: "infiniteCongrats2",
        pose: ENCIK_SPRITES[2]
    },
];

/* ---------- Level tutorial fallback ---------- */

const ENCIK_TUTORIAL_FALLBACK = [
    {
        text: "tutorialFallback1",
        pose: ENCIK_SPRITES[2],
        holdAfter: 5000
    },
    {
        text: "tutorialFallback2",
        pose: ENCIK_SPRITES[1]
    },
];

/* ---------- Idle repeat ---------- */

const ENCIK_IDLE_REPEAT = 12;
