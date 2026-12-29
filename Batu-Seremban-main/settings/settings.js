
// =====================================
// BATU SEREMBAN - SETTINGS
// =====================================

// Default settings
const defaultSettings = {
    sound: true,
    music: true,
    sensitivity: 5,
    language: "en"
};


// =====================================
// GET SAVED SETTINGS
// =====================================

let settings;

try {
    settings = {
        ...defaultSettings,
        ...(JSON.parse(
            localStorage.getItem("batuSerembanSettings") || "{}"
        ))
    };
} catch (error) {
    settings = { ...defaultSettings };
}


// =====================================
// GET HTML ELEMENTS
// =====================================

const soundToggle = document.getElementById("soundToggle");
const musicToggle = document.getElementById("musicToggle");
const sensitivity = document.getElementById("sensitivity");
const sensitivityValue = document.getElementById("sensitivityValue");
const languageSelect = document.getElementById("languageSelect");
const resetButton = document.getElementById("resetButton");
const backButton = document.getElementById("backButton");


// =====================================
// TRANSLATIONS
// =====================================

const settingsTranslations = {

    en: {
        title: "GAME SETTINGS",
        sound: "Sound Settings",
        effects: "Sound Effects",
        music: "Background Music",
        mouse: "Mouse Sensitivity",
        low: "Low",
        high: "High",
        language: "Language",
        controls: "Game Controls",
        control1: "Hold click to grab the stones.",
        control2: "Press SPACE to charge a throw.",
        reset: "Reset Settings",
        back: "← Back",
        sensitivity: "Sensitivity: "
    },

    ms: {
        title: "TETAPAN PERMAINAN",
        sound: "Tetapan Bunyi",
        effects: "Kesan Bunyi",
        music: "Muzik Latar Belakang",
        mouse: "Kepekaan Tetikus",
        low: "Rendah",
        high: "Tinggi",
        language: "Bahasa",
        controls: "Kawalan Permainan",
        control1: "Tekan dan tahan klik untuk mengambil batu.",
        control2: "Tekan SPACE untuk menyediakan balingan.",
        reset: "Tetapkan Semula",
        back: "← Kembali",
        sensitivity: "Kepekaan: "
    }

};


// =====================================
// SAVE SETTINGS
// =====================================

function saveSettings() {

    localStorage.setItem(
        "batuSerembanSettings",
        JSON.stringify(settings)
    );

}


// =====================================
// UPDATE SETTINGS PAGE LANGUAGE
// =====================================

function updateLanguage() {

    const lang = settingsTranslations[settings.language] 
        || settingsTranslations.en;

    document.querySelector("h1").textContent = lang.title;

    const sectionTitles = document.querySelectorAll(
        ".settings-section h2"
    );

    sectionTitles[0].textContent = lang.sound;
    sectionTitles[1].textContent = lang.mouse;
    sectionTitles[2].textContent = lang.language;
    sectionTitles[3].textContent = lang.controls;

    const settingItems = document.querySelectorAll(
        ".setting-item > span"
    );

    settingItems[0].textContent = lang.effects;
    settingItems[1].textContent = lang.music;

    const sensitivityLabels = document.querySelectorAll(
        ".sensitivity-control span"
    );

    sensitivityLabels[0].textContent = lang.low;
    sensitivityLabels[1].textContent = lang.high;

    const controlTexts = document.querySelectorAll(
        ".settings-section p"
    );

    controlTexts[1].textContent = lang.control1;
    controlTexts[2].textContent = lang.control2;

    resetButton.textContent = lang.reset;
    backButton.textContent = lang.back;

    sensitivityValue.textContent =
        lang.sensitivity + settings.sensitivity;

    document.documentElement.lang = settings.language;

}


// =====================================
// LOAD SETTINGS
// =====================================

function loadSettings() {

    soundToggle.checked = settings.sound;
    musicToggle.checked = settings.music;

    sensitivity.value = settings.sensitivity;

    languageSelect.value = settings.language;

    updateLanguage();

}


// =====================================
// SOUND EFFECTS
// =====================================

soundToggle.addEventListener("change", function () {

    settings.sound = soundToggle.checked;

    saveSettings();

});


// =====================================
// BACKGROUND MUSIC
// =====================================

musicToggle.addEventListener("change", function () {

    settings.music = musicToggle.checked;

    saveSettings();

});


// =====================================
// MOUSE SENSITIVITY
// =====================================

sensitivity.addEventListener("input", function () {

    settings.sensitivity = Number(sensitivity.value);

    sensitivityValue.textContent =
        (settings.language === "ms" ? "Kepekaan: " : "Sensitivity: ")
        + settings.sensitivity;

    saveSettings();

});


// =====================================
// LANGUAGE
// =====================================

languageSelect.addEventListener("change", function () {

    settings.language = languageSelect.value;

    saveSettings();

    updateLanguage();

});


// =====================================
// RESET SETTINGS
// =====================================

resetButton.addEventListener("click", function () {

    settings = { ...defaultSettings };

    saveSettings();

    loadSettings();

});


// =====================================
// BACK TO MAIN MENU
// =====================================

backButton.addEventListener("click", function () {

    window.location.href = "../index.html";

});


// =====================================
// START
// =====================================

loadSettings();
