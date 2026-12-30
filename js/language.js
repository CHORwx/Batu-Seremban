
"use strict";

// =====================================
// BATU SEREMBAN - LANGUAGE SYSTEM
// =====================================

const GAME_TRANSLATIONS = {
    en: {
        playground: "Playground",
        levels: "Levels",
        infinite: "Infinite",
        settings: "Settings",
        menuHint: "Hold click to grab • Space to charge a throw",

        back: "← Back",
        gameOver: "Game Over",
        backToMenu: "← Back to Menu",

        addBatu: "+ Add 2 batu",
        removeBatu: "− Remove 2 batu",

        toss: "Toss: ",
        nextGrab: "Next grab: ",
        nextDrop: "Next drop: ",

        buahSatu: "Buah Satu",
        buahDua: "Buah Dua",
        buahTiga: "Buah Tiga",
        buahEmpat: "Buah Empat",
        buahLima: "Buah Lima",

        tutorial1: "For buah satu, throw one stone, pick up one stone, then catch the falling one before it lands.",
        tutorialFallback1: "Complete the task for {level}.",
        tutorialFallback2: "Be careful and don't drop the stones!",

        adviceDrop: "Don't drop a thrown batu.",
        adviceOvergrab: "Don't pick up more stones than needed.",
        adviceKnock: "Don't touch the other stones while picking.",

        encik1: "This is W game come play",
        encik2: "If you win I give 10 robux",
        encik3: "Why my water bill so expensive this month bruh",
        encik4: "I bought all the batu seremban for only RM99",

        infiniteStart1: "Welcome to level {level}!",
        infiniteStart2: "Let's see how far you can go!",
        infiniteCongrats1: "Congratulations! You completed level {level}!",
        infiniteCongrats2: "Keep going!"
    },

    ms: {
        playground: "Taman Permainan",
        levels: "Tahap",
        infinite: "Tanpa Had",
        settings: "Tetapan",
        menuHint: "Tahan klik untuk mengambil • Tekan Space untuk menyediakan balingan",

        back: "← Kembali",
        gameOver: "Permainan Tamat",
        backToMenu: "← Kembali ke Menu",

        addBatu: "+ Tambah 2 batu",
        removeBatu: "− Buang 2 batu",

        toss: "Balingan: ",
        nextGrab: "Ambilan seterusnya: ",
        nextDrop: "Jatuhan seterusnya: ",

        buahSatu: "Buah Satu",
        buahDua: "Buah Dua",
        buahTiga: "Buah Tiga",
        buahEmpat: "Buah Empat",
        buahLima: "Buah Lima",

        tutorial1: "Untuk buah satu, baling satu batu, kutip satu batu, kemudian tangkap batu yang jatuh sebelum ia mencecah tanah.",
        tutorialFallback1: "Selesaikan tugasan untuk {level}.",
        tutorialFallback2: "Berhati-hati dan jangan jatuhkan batu!",

        adviceDrop: "Jangan jatuhkan batu yang dibaling.",
        adviceOvergrab: "Jangan kutip batu lebih daripada jumlah yang diperlukan.",
        adviceKnock: "Jangan sentuh batu lain semasa mengutip.",

        encik1: "Ini permainan W, mari bermain!",
        encik2: "Kalau kamu menang, saya beri 10 Robux.",
        encik3: "Kenapa bil air saya mahal sangat bulan ini?",
        encik4: "Saya beli semua batu seremban dengan harga RM99 sahaja.",

        infiniteStart1: "Selamat datang ke tahap {level}!",
        infiniteStart2: "Mari lihat sejauh mana kamu boleh pergi!",
        infiniteCongrats1: "Tahniah! Kamu telah menyelesaikan tahap {level}!",
        infiniteCongrats2: "Teruskan usaha!"
    }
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

    Object.keys(values).forEach(name => {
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

    document.querySelectorAll("[data-i18n]").forEach(element => {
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
