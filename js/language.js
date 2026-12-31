"use strict";

/* ============================================================
 * language.js — bilingual (EN / BM) text dictionary and helpers
 *
 * The settings page (settings/settings.js) stores the choice in
 * localStorage under "batuSerembanSettings".language. gameText(key)
 * resolves a key to the current language; {placeholder} values are
 * substituted from the optional second argument.
 * ============================================================ */

// =====================================
// BATU SEREMBAN - LANGUAGE SYSTEM
// =====================================

const GAME_TRANSLATIONS = {
    en: {
        /* --- Menu / screens --- */
        playground: "Playground",
        levels: "Levels",
        infinite: "Infinite",
        settings: "Settings",
        menuHint: "Hold space to charge a throw • Hold click to grab • R to reset",

        back: "← Back",
        gameOver: "Game Over",
        tryAgain: "Try Again",
        backToMenu: "← Back to Menu",

        finished: "Finished!",
        finishedSub: "You cleared {level}",
        replayLevel: "Replay level",
        returnMenu: "Return to menu",
        scoreLabel: "Score: ",

        addBatu: "+ Add 2 batu",
        removeBatu: "− Remove 2 batu",

        toss: "Toss: ",
        nextGrab: "Next grab: ",
        nextDrop: "Next drop: ",
        resetsLeft: "Resets left: ",

        buahSatu: "Buah Satu",
        buahDua: "Buah Dua",
        buahTiga: "Buah Tiga",
        buahEmpat: "Buah Empat",
        buahLima: "Buah Lima",

        /* --- Level tutorials --- */
        tutorial1: "For buah satu, throw one stone, pick up one stone, then catch the falling one before it lands",
        tutorial2: "For buah dua, throw your ibu stone, pick up TWO stones together, then catch it. Then throw again, pick up the last two, and catch it",
        tutorialFallback1: "{level}: throw one stone, pick up your stones, then catch the falling one",
        tutorialFallback2: "Don't drop it and don't touch the other stones while picking",

        /* --- Demo tutorial (scripted slow-mo intro) --- */
        demo1: "Hold click to grab, release to put into hand",
        demo2: "Hold space to charge throw",
        demo3: "Grab another batu before it falls",
        demo4: "Catch the thrown batu",
        demo5: "Do this for all 5 batu. Good luck!!",

        /* --- Fail advice --- */
        adviceDrop: "Don't drop a thrown batu",
        adviceOvergrab: "Don't pick up more stones than needed",
        adviceKnock: "Don't touch the other stones while picking",
        adviceUndergrab: "Pick up all the stones for this toss before catching the falling one",
        adviceNoreset: "You have no remaining resets left!",
        adviceNotoss: "Grab only while your batu is in the air",

        /* --- Encik menu lines --- */
        encik1: "Help me find bugs",
        encik2: "If you win i give 10 robux",
        encik3: "why my water bill so expensive this month...",
        encik4: "I bought all the batu seremban for only RM99",
        encik5: "wait did I push it to github",
        encik6: "ishowspeed went to my hometown??",

        /* --- Infinite announcements --- */
        infiniteStart1: "Infinite mode! {level} — throw, pick up, and catch before the stone lands",
        infiniteStart2: "Pass it and I'll pick the next level for you",
        infiniteCongrats1: "Nice! {level} cleared",
        infiniteCongrats2: "Next up: {level} — good luck!",
    },

    ms: {
        /* --- Menu / screens --- */
        playground: "Taman Permainan",
        levels: "Level",
        infinite: "Infinite",
        settings: "Settings",
        menuHint: "Tahan Space untuk balingan • Tahan klik untuk mengambil • R untuk set semula",

        back: "← Kembali",
        gameOver: "Permainan Tamat",
        tryAgain: "Cuba Lagi",
        backToMenu: "← Kembali ke Menu",

        finished: "Selesai!",
        finishedSub: "Anda telah melepasi {level}",
        replayLevel: "Main semula tahap",
        returnMenu: "Kembali ke menu",
        scoreLabel: "Skor: ",

        addBatu: "+ Tambah 2 batu",
        removeBatu: "− Buang 2 batu",

        toss: "Balingan: ",
        nextGrab: "Ambilan seterusnya: ",
        nextDrop: "Jatuhan seterusnya: ",
        resetsLeft: "Set semula tinggal: ",

        buahSatu: "Buah Satu",
        buahDua: "Buah Dua",
        buahTiga: "Buah Tiga",
        buahEmpat: "Buah Empat",
        buahLima: "Buah Lima",

        /* --- Level tutorials --- */
        tutorial1: "Untuk buah satu, baling satu batu, kutip satu batu, kemudian tangkap batu yang jatuh sebelum ia mencecah tanah",
        tutorial2: "Untuk buah dua, baling batu ibu anda, kutip DUA batu serentak, kemudian tangkap ia. Lepas itu baling lagi, kutip dua batu terakhir, dan tangkap ia",
        tutorialFallback1: "{level}: baling satu batu, kutip batu anda, kemudian tangkap batu yang jatuh",
        tutorialFallback2: "Jangan jatuhkannya dan jangan sentuh batu lain semasa mengutip",

        /* --- Demo tutorial (scripted slow-mo intro) --- */
        demo1: "Tahan klik untuk mengambil, lepas untuk masukkan ke tangan",
        demo2: "Tahan Space untuk balingan",
        demo3: "Kutip batu lain sebelum ia jatuh",
        demo4: "Tangkap batu yang dibaling",
        demo5: "Buat ini untuk semua 5 batu. Semoga berjaya!!",

        /* --- Fail advice --- */
        adviceDrop: "Jangan jatuhkan batu yang dibaling",
        adviceOvergrab: "Jangan kutip batu lebih daripada jumlah yang diperlukan",
        adviceKnock: "Jangan sentuh batu lain semasa mengutip",
        adviceUndergrab: "Kutip semua batu untuk balingan ini sebelum menangkap batu yang jatuh",
        adviceNoreset: "Anda tidak mempunyai set semula yang tinggal!",
        adviceNotoss: "Ambil hanya semasa batu anda berada di udara",

        /* --- Encik menu lines --- */
        encik1: "Tolong saya cari bug",
        encik2: "Kalau kamu menang, saya beri 10 Robux.",
        encik3: "Kenapa bil air saya mahal sangat bulan ini...",
        encik4: "Saya beli semua batu seremban dengan harga RM99 sahaja",
        encik5: "jap, ada tak saya push ke github tadi?",
        encik6: "ishowspeed pergi ke kampung saya??",

        /* --- Infinite announcements --- */
        infiniteStart1: "Mod Tanpa Had! {level} — baling, kutip, dan tangkap sebelum batu mencecah tanah",
        infiniteStart2: "Lepaskan tahap ini dan saya akan pilih tahap seterusnya untuk anda",
        infiniteCongrats1: "Bagus! {level} selesai",
        infiniteCongrats2: "Seterusnya: {level} — semoga berjaya!",
    },
};


// =====================================
// GET CURRENT LANGUAGE
// =====================================

function getGameLanguage() {
    try {
        const savedSettings = JSON.parse(
            localStorage.getItem("batuSerembanSettings") || "{}"
        );

        return savedSettings.language === "ms" ? "ms" : "en";
    } catch (error) {
        return "en";
    }
}


// =====================================
// TRANSLATE TEXT
// =====================================

function gameText(key, values = {}) {
    const language = getGameLanguage();
    const dictionary = GAME_TRANSLATIONS[language];

    let result = dictionary[key] || GAME_TRANSLATIONS.en[key] || key;

    Object.keys(values).forEach((name) => {
        result = result.replace(
            new RegExp("\\{" + name + "\\}", "g"),
            values[name]
        );
    });

    return result;
}


// =====================================
// APPLY LANGUAGE TO HTML
// =====================================

function applyGameLanguage() {
    const language = getGameLanguage();

    document.documentElement.lang = language;

    document.querySelectorAll("[data-i18n]").forEach((element) => {
        const key = element.dataset.i18n;

        if (GAME_TRANSLATIONS[language][key] !== undefined) {
            element.textContent = GAME_TRANSLATIONS[language][key];
        }
    });
}


// =====================================
// INITIALIZE
// =====================================

document.addEventListener("DOMContentLoaded", function () {
    applyGameLanguage();
});
