// أدوات مساعدة
function toArabicDigits(num) {
  return String(num).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
}

function formatAyahCount(n) {
  const ar = toArabicDigits(n);
  if (n === 1) return "آية واحدة";
  if (n === 2) return "آيتان";
  if (n >= 3 && n <= 10) return ar + " آيات";
  return ar + " آية";
}

function normalizeArabic(text) {
  return (text || "")
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .trim();
}

function addOption(select, value, text) {
  const opt = document.createElement("option");
  opt.value = value;
  opt.textContent = text;
  select.appendChild(opt);
}

// المظهر (ليلي زمردي / نهاري ورقي)
const themeToggle = document.getElementById("themeToggle");
const themeIcon = document.getElementById("themeIcon");
const themeLabel = document.getElementById("themeLabel");
const themeColorMeta = document.getElementById("themeColorMeta");

function applyTheme(mode) {
  const isLight = mode === "light";
  document.body.classList.toggle("theme-light", isLight);
  themeIcon.textContent = isLight ? "☾" : "☀";
  themeLabel.textContent = isLight ? "وضع ليلي" : "وضع نهاري";
  themeColorMeta.setAttribute("content", isLight ? "#f6efe0" : "#0f2a24");
  localStorage.setItem("theme", isLight ? "light" : "dark");
}

applyTheme(localStorage.getItem("theme") || "dark");
themeToggle.onclick = () => {
  applyTheme(document.body.classList.contains("theme-light") ? "dark" : "light");
};

// التنقل بين التبويبات
const tabButtons = document.querySelectorAll('nav button[role="tab"]');
const sections = document.querySelectorAll("main section");
const readingProgress = document.getElementById("readingProgress");
const scrollTopBtn = document.getElementById("scrollTopBtn");

function updateScrollUI() {
  const y = window.scrollY;
  scrollTopBtn.hidden = y < 450;

  const quranVisible = !document.getElementById("quran").hidden;
  if (!quranVisible) {
    readingProgress.style.width = "0%";
    return;
  }
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const pct = max > 0 ? Math.min(100, Math.max(0, (y / max) * 100)) : 0;
  readingProgress.style.width = pct.toFixed(1) + "%";
}

tabButtons.forEach(btn => {
  btn.onclick = () => {
    sections.forEach(s => { s.hidden = true; });
    document.getElementById(btn.dataset.tab).hidden = false;
    tabButtons.forEach(b => {
      b.classList.remove("active");
      b.setAttribute("aria-selected", "false");
    });
    btn.classList.add("active");
    btn.setAttribute("aria-selected", "true");
    window.scrollTo({ top: 0, behavior: "smooth" });
    updateScrollUI();
  };
});

window.addEventListener("scroll", updateScrollUI, { passive: true });
scrollTopBtn.onclick = () => window.scrollTo({ top: 0, behavior: "smooth" });

// التحكم في حجم خط المصحف
const ayahsEl = document.getElementById("ayahs");
const fontSizeLabel = document.getElementById("fontSizeLabel");
let ayahFontSize = Number(localStorage.getItem("ayahFontSize")) || 28;

function applyFontSize(size) {
  ayahFontSize = Math.min(44, Math.max(20, size));
  ayahsEl.style.setProperty("--ayah-size", ayahFontSize + "px");
  fontSizeLabel.textContent = toArabicDigits(ayahFontSize);
  localStorage.setItem("ayahFontSize", ayahFontSize);
}

applyFontSize(ayahFontSize);
document.getElementById("fontDown").onclick = () => applyFontSize(ayahFontSize - 2);
document.getElementById("fontUp").onclick = () => applyFontSize(ayahFontSize + 2);

// المسبحة (عداد مستقل لكل ذكر + هدف دائري)
const dhikrSelect = document.getElementById("dhikr");
const countEl = document.getElementById("count");
const goalStatus = document.getElementById("goalStatus");
const progressRingBar = document.getElementById("progressRingBar");
const goalPills = document.querySelectorAll(".goal-pill");

const RING_CIRCUMFERENCE = 2 * Math.PI * 100;
progressRingBar.style.strokeDasharray = RING_CIRCUMFERENCE;

let tasbihGoal = Number(localStorage.getItem("tasbihGoal"));
if (Number.isNaN(tasbihGoal)) tasbihGoal = 33;

let tasbihCounts = {};
try {
  tasbihCounts = JSON.parse(localStorage.getItem("tasbihCounts")) || {};
} catch (e) {
  tasbihCounts = {};
}

// نقل العداد القديم (count) إلى "سبحان الله" مرة واحدة فقط
const legacyCount = Number(localStorage.getItem("count"));
if (!Number.isNaN(legacyCount) && legacyCount > 0 && !localStorage.getItem("tasbihCounts")) {
  tasbihCounts["سبحان الله"] = legacyCount;
  localStorage.setItem("tasbihCounts", JSON.stringify(tasbihCounts));
}

function updateGoalPills() {
  goalPills.forEach(p => {
    p.classList.toggle("active", Number(p.dataset.goal) === tasbihGoal);
  });
}

function renderTasbih() {
  const key = dhikrSelect.value;
  const val = tasbihCounts[key] || 0;
  countEl.textContent = toArabicDigits(val);

  if (tasbihGoal > 0) {
    const progress = Math.min(1, (val % tasbihGoal === 0 && val > 0) ? 1 : (val % tasbihGoal) / tasbihGoal);
    progressRingBar.style.strokeDashoffset = RING_CIRCUMFERENCE * (1 - progress);
    if (val > 0 && val % tasbihGoal === 0) {
      const rounds = Math.floor(val / tasbihGoal);
      goalStatus.textContent = "ما شاء الله! أتممت " + toArabicDigits(tasbihGoal) + (rounds > 1 ? " (" + toArabicDigits(rounds) + " دورات)" : "");
    } else {
      const rem = tasbihGoal - (val % tasbihGoal);
      goalStatus.textContent = "المتبقي لإتمام " + toArabicDigits(tasbihGoal) + ": " + toArabicDigits(rem);
    }
  } else {
    progressRingBar.style.strokeDashoffset = 0;
    goalStatus.textContent = "وضع مفتوح";
  }
}

goalPills.forEach(p => {
  p.onclick = () => {
    tasbihGoal = Number(p.dataset.goal);
    localStorage.setItem("tasbihGoal", tasbihGoal);
    updateGoalPills();
    renderTasbih();
  };
});

dhikrSelect.onchange = renderTasbih;

document.getElementById("tap").onclick = () => {
  const key = dhikrSelect.value;
  const nextVal = (tasbihCounts[key] || 0) + 1;
  tasbihCounts[key] = nextVal;
  localStorage.setItem("tasbihCounts", JSON.stringify(tasbihCounts));
  renderTasbih();
  if (navigator.vibrate) {
    if (tasbihGoal > 0 && nextVal % tasbihGoal === 0) {
      navigator.vibrate([40, 60, 80]);
    } else {
      navigator.vibrate(25);
    }
  }
};

document.getElementById("reset").onclick = () => {
  const key = dhikrSelect.value;
  tasbihCounts[key] = 0;
  localStorage.setItem("tasbihCounts", JSON.stringify(tasbihCounts));
  renderTasbih();
};

updateGoalPills();
renderTasbih();

// المصحف (يُحمّل مرة واحدة ثم يعمل بدون إنترنت)
const surahSelect = document.getElementById("surahSelect");
const surahBanner = document.getElementById("surahBanner");
const surahTitle = document.getElementById("surahTitle");
const surahMeta = document.getElementById("surahMeta");
const prevSurahBtn = document.getElementById("prevSurahBtn");
const nextSurahBtn = document.getElementById("nextSurahBtn");
const dailyAyahCard = document.getElementById("dailyAyahCard");
const dailyAyahText = document.getElementById("dailyAyahText");
const dailyAyahRef = document.getElementById("dailyAyahRef");
const dailyAyahJump = document.getElementById("dailyAyahJump");

const QURAN_URL = "https://api.alquran.cloud/v1/quran/quran-uthmani";
const BASMALAH_TEXT = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ";
const BASMALAH_RE = /^[\uFEFF\s]*ب[\u0651\u0650]*سْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ\s*/;
let quranSurahs = null;
let currentSurahNum = 1;

async function getQuran() {
  if (quranSurahs) return quranSurahs;
  const cache = await caches.open("quran-data");
  let res = await cache.match(QURAN_URL);
  if (!res) {
    res = await fetch(QURAN_URL);
    if (!res.ok) throw new Error("download failed");
    await cache.put(QURAN_URL, res.clone());
  }
  const json = await res.json();
  quranSurahs = json.data.surahs;
  return quranSurahs;
}

function showDailyAyah() {
  const flat = [];
  quranSurahs.forEach(s => {
    s.ayahs.forEach((a, idx) => {
      let text = a.text.replace(/\uFEFF/g, "").trim();
      if (idx === 0 && s.number !== 1 && s.number !== 9) {
        text = text.replace(BASMALAH_RE, "").trim();
      }
      if (text.length >= 25 && text.length <= 165) {
        flat.push({ surah: s.number, surahName: s.name, ayah: a.numberInSurah, text });
      }
    });
  });
  if (!flat.length) return;
  const now = new Date();
  const seed = now.getFullYear() * 366 + (now.getMonth() + 1) * 31 + now.getDate();
  const pick = flat[seed % flat.length];
  dailyAyahText.textContent = "﴿ " + pick.text + " ﴾";
  dailyAyahRef.textContent = pick.surahName + " — آية " + toArabicDigits(pick.ayah);
  dailyAyahJump.onclick = () => {
    showSurah(pick.surah);
    document.getElementById("mushafCard").scrollIntoView({ behavior: "smooth" });
  };
  dailyAyahCard.hidden = false;
}

function showSurah(n) {
  const surah = quranSurahs[n - 1];
  if (!surah) return;
  currentSurahNum = n;
  surahSelect.value = String(n);
  localStorage.setItem("lastSurah", String(n));

  // ترويسة السورة (مكية / مدنية + عدد الآيات)
  surahTitle.textContent = surah.name;
  const typeLabel = surah.revelationType === "Meccan" ? "مكية" : "مدنية";
  surahMeta.textContent = typeLabel + " • " + formatAyahCount(surah.ayahs.length);
  surahBanner.hidden = false;

  prevSurahBtn.disabled = n <= 1;
  nextSurahBtn.disabled = n >= quranSurahs.length;

  ayahsEl.textContent = "";

  // فصل البسملة في سطر مستقل لكل السور عدا الفاتحة (آية 1) والتوبة (بدون بسملة)
  if (n !== 1 && n !== 9) {
    const basmalahEl = document.createElement("div");
    basmalahEl.className = "basmalah";
    basmalahEl.textContent = BASMALAH_TEXT;
    ayahsEl.appendChild(basmalahEl);
  }

  surah.ayahs.forEach((a, idx) => {
    let text = a.text.replace(/\uFEFF/g, "").trim();
    if (idx === 0 && n !== 1 && n !== 9) {
      text = text.replace(BASMALAH_RE, "").trim();
    }

    const ayahSpan = document.createElement("span");
    ayahSpan.textContent = text + "\u00A0";

    const numSpan = document.createElement("span");
    numSpan.className = "ayah-num";
    numSpan.textContent = "﴿" + toArabicDigits(a.numberInSurah) + "﴾";

    ayahSpan.appendChild(numSpan);
    ayahSpan.appendChild(document.createTextNode(" "));
    ayahsEl.appendChild(ayahSpan);
  });

  updateScrollUI();
}

prevSurahBtn.onclick = () => {
  if (currentSurahNum > 1) {
    showSurah(currentSurahNum - 1);
    document.getElementById("mushafCard").scrollIntoView({ behavior: "smooth" });
  }
};

nextSurahBtn.onclick = () => {
  if (quranSurahs && currentSurahNum < quranSurahs.length) {
    showSurah(currentSurahNum + 1);
    document.getElementById("mushafCard").scrollIntoView({ behavior: "smooth" });
  }
};

async function initQuran() {
  try {
    const surahs = await getQuran();
    surahs.forEach(s => addOption(surahSelect, s.number, toArabicDigits(s.number) + ". " + s.name));
    const savedSurah = Number(localStorage.getItem("lastSurah"));
    const initial = savedSurah >= 1 && savedSurah <= surahs.length ? savedSurah : 1;
    showDailyAyah();
    showSurah(initial);
  } catch (e) {
    ayahsEl.textContent = "يُحمّل المصحف مرة واحدة فقط. يرجى التأكد من الاتصال بالإنترنت ثم إعادة تحميل الصفحة، وبعدها سيعمل بدون إنترنت.";
  }
}

surahSelect.onchange = () => showSurah(Number(surahSelect.value));
initQuran();

// القرّاء
let allReciters = [];
let surahNames = {};
let activeObjectUrl = null;
const searchEl = document.getElementById("search");
const reciterSelect = document.getElementById("reciterSelect");
const moshafSelect = document.getElementById("moshafSelect");
const reciterSurah = document.getElementById("reciterSurah");
const player = document.getElementById("player");
const autoNext = document.getElementById("autoNext");
const statusEl = document.getElementById("status");
const savedInfo = document.getElementById("savedInfo");
const playBtn = document.getElementById("playBtn");
const prevAudioBtn = document.getElementById("prevAudioBtn");
const nextAudioBtn = document.getElementById("nextAudioBtn");
const saveBtn = document.getElementById("saveBtn");
const saveAllBtn = document.getElementById("saveAllBtn");
const stopBtn = document.getElementById("stopBtn");

autoNext.checked = localStorage.getItem("autoNext") !== "false";
autoNext.onchange = () => localStorage.setItem("autoNext", autoNext.checked ? "true" : "false");

function currentReciter() {
  return allReciters.find(r => r.id == reciterSelect.value) || null;
}

function currentMoshaf() {
  const r = currentReciter();
  if (!r || !r.moshaf) return null;
  return r.moshaf[Number(moshafSelect.value)] || null;
}

function audioUrlFor(m, n) {
  return m.server + String(n).padStart(3, "0") + ".mp3";
}

function currentAudioUrl() {
  const m = currentMoshaf();
  if (!m || !reciterSurah.value) return null;
  return audioUrlFor(m, reciterSurah.value);
}

function resetPlayer() {
  player.pause();
  player.removeAttribute("src");
  player.load();
  if (activeObjectUrl) {
    URL.revokeObjectURL(activeObjectUrl);
    activeObjectUrl = null;
  }
}

function updateAudioNavButtons() {
  const total = reciterSurah.options.length;
  const idx = reciterSurah.selectedIndex;
  prevAudioBtn.disabled = total === 0 || idx <= 0;
  nextAudioBtn.disabled = total === 0 || idx < 0 || idx >= total - 1;
}

function setReciterControlsEnabled(enabled) {
  playBtn.disabled = !enabled;
  saveBtn.disabled = !enabled;
  saveAllBtn.disabled = !enabled;
  updateAudioNavButtons();
}

async function playCurrentSurah() {
  const url = currentAudioUrl();
  if (!url) {
    statusEl.textContent = "لا يوجد قارئ أو سورة محددة للتشغيل.";
    return;
  }
  resetPlayer();
  updateAudioNavButtons();
  const r = currentReciter();
  const sName = surahNames[reciterSurah.value] || reciterSurah.value;
  try {
    const cache = await caches.open("audio");
    const saved = await cache.match(url);
    if (saved) {
      activeObjectUrl = URL.createObjectURL(await saved.blob());
      player.src = activeObjectUrl;
      statusEl.textContent = "يتم التشغيل من النسخة المحفوظة: " + (r ? r.name + " — " : "") + sName;
    } else {
      player.src = url;
      statusEl.textContent = "جارٍ تشغيل: " + (r ? r.name + " — " : "") + sName;
    }
  } catch (e) {
    player.src = url;
  }
  player.play().catch(() => {
    statusEl.textContent = "تعذّر تشغيل الصوت. يرجى تجربة قارئ أو سورة أخرى أو التحقق من الاتصال بالإنترنت.";
  });
}

// يضع علامة ✓ بجانب السور المحفوظة للتشغيل بدون إنترنت
async function markSaved() {
  const m = currentMoshaf();
  if (!m) {
    savedInfo.textContent = "";
    return;
  }
  try {
    const cache = await caches.open("audio");
    const keys = await cache.keys();
    const saved = new Set(keys.map(k => k.url));
    let n = 0;
    Array.from(reciterSurah.options).forEach(o => {
      const base = o.textContent.replace(/^✓ /, "");
      if (saved.has(audioUrlFor(m, o.value))) {
        o.textContent = "✓ " + base;
        n++;
      } else {
        o.textContent = base;
      }
    });
    savedInfo.textContent = "السور المحفوظة لهذا القارئ: " + toArabicDigits(n) + " من " + toArabicDigits(reciterSurah.options.length);
  } catch (e) {}
}

function fillSurahs() {
  reciterSurah.innerHTML = "";
  const m = currentMoshaf();
  if (!m) {
    savedInfo.textContent = "";
    setReciterControlsEnabled(false);
    return;
  }
  m.surah_list.split(",").forEach(n => {
    addOption(reciterSurah, n, toArabicDigits(n) + ". " + (surahNames[n] || ""));
  });
  setReciterControlsEnabled(reciterSurah.options.length > 0);
  markSaved();
}

function fillMoshaf() {
  moshafSelect.innerHTML = "";
  const r = currentReciter();
  if (!r || !r.moshaf || r.moshaf.length === 0) {
    reciterSurah.innerHTML = "";
    savedInfo.textContent = "";
    setReciterControlsEnabled(false);
    return;
  }
  r.moshaf.forEach((m, i) => addOption(moshafSelect, i, m.name));
  fillSurahs();
}

function fillReciters(list) {
  reciterSelect.innerHTML = "";
  resetPlayer();
  list.forEach(r => addOption(reciterSelect, r.id, r.name));
  if (list.length === 0) {
    statusEl.textContent = "لا يوجد قرّاء مطابقون للبحث.";
    moshafSelect.innerHTML = "";
    reciterSurah.innerHTML = "";
    savedInfo.textContent = "";
    setReciterControlsEnabled(false);
    return;
  }
  statusEl.textContent = "عدد القرّاء: " + toArabicDigits(list.length);
  fillMoshaf();
}

async function loadReciters() {
  setReciterControlsEnabled(false);
  try {
    const [r, s] = await Promise.all([
      fetch("https://mp3quran.net/api/v3/reciters?language=ar").then(x => x.json()),
      fetch("https://mp3quran.net/api/v3/suwar?language=ar").then(x => x.json())
    ]);
    allReciters = r.reciters.sort((a, b) => a.name.localeCompare(b.name, "ar"));
    s.suwar.forEach(x => { surahNames[x.id] = x.name; });
    fillReciters(allReciters);
  } catch (e) {
    statusEl.textContent = "تحتاج قائمة القرّاء إلى اتصال بالإنترنت مرة واحدة على الأقل.";
  }
}

searchEl.oninput = () => {
  const q = normalizeArabic(searchEl.value);
  fillReciters(allReciters.filter(r => normalizeArabic(r.name).includes(q)));
};

reciterSelect.onchange = () => {
  resetPlayer();
  fillMoshaf();
};

moshafSelect.onchange = () => {
  resetPlayer();
  fillSurahs();
};

reciterSurah.onchange = () => {
  resetPlayer();
  updateAudioNavButtons();
  const r = currentReciter();
  if (r) {
    statusEl.textContent = "جاهز للتشغيل: " + r.name + " — سورة " + (surahNames[reciterSurah.value] || reciterSurah.value);
  }
};

playBtn.onclick = playCurrentSurah;

prevAudioBtn.onclick = () => {
  if (reciterSurah.selectedIndex > 0) {
    reciterSurah.selectedIndex -= 1;
    playCurrentSurah();
  }
};

nextAudioBtn.onclick = () => {
  if (reciterSurah.selectedIndex < reciterSurah.options.length - 1) {
    reciterSurah.selectedIndex += 1;
    playCurrentSurah();
  }
};

player.addEventListener("ended", () => {
  if (autoNext.checked && reciterSurah.selectedIndex < reciterSurah.options.length - 1) {
    reciterSurah.selectedIndex += 1;
    playCurrentSurah();
  }
});

// حفظ سورة واحدة
saveBtn.onclick = async () => {
  const url = currentAudioUrl();
  if (!url) {
    statusEl.textContent = "لا يوجد قارئ أو سورة محددة للحفظ.";
    return;
  }
  statusEl.textContent = "جارٍ حفظ السورة... قد يستغرق ذلك بعض الوقت.";
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("bad");
    const cache = await caches.open("audio");
    await cache.put(url, res);
    statusEl.textContent = "تم حفظ السورة. يمكن تشغيلها بدون إنترنت.";
    markSaved();
  } catch (e) {
    statusEl.textContent = "تعذّر حفظ هذه السورة. يرجى تجربة سورة أخرى أو التحقق من الاتصال بالإنترنت.";
  }
};

// حفظ جميع سور القارئ
let stopFlag = false;
stopBtn.onclick = () => { stopFlag = true; };

saveAllBtn.onclick = async () => {
  const m = currentMoshaf();
  if (!m) {
    statusEl.textContent = "لا يوجد قارئ محدد للحفظ.";
    return;
  }
  const nums = m.surah_list.split(",");
  stopFlag = false;
  saveAllBtn.disabled = true;
  stopBtn.hidden = false;
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist();

  let done = 0;
  let failed = 0;
  let message = "";
  try {
    const cache = await caches.open("audio");
    for (const n of nums) {
      if (stopFlag) {
        message = "تم إيقاف الحفظ. ما تم حفظه سيبقى محفوظاً ويمكنك الاستكمال لاحقاً.";
        break;
      }
      const url = audioUrlFor(m, n);
      try {
        if (!(await cache.match(url))) {
          const res = await fetch(url);
          if (!res.ok) throw new Error("bad");
          await cache.put(url, res);
        }
        done++;
      } catch (e) {
        failed++;
        if (e && e.name === "QuotaExceededError") {
          message = "المساحة التخزينية غير كافية. يرجى توفير مساحة ثم المحاولة لاحقاً.";
          break;
        }
        if (done === 0 && failed >= 2) {
          message = "تعذّر حفظ الملفات الصوتية من الخادم حالياً.";
          break;
        }
      }
      statusEl.textContent = "جارٍ الحفظ: " + toArabicDigits(done) + " من " + toArabicDigits(nums.length) + (failed ? " (تعذّر " + toArabicDigits(failed) + ")" : "");
    }
        if (!message) {
      message = failed
        ? "اكتمل الحفظ: تم حفظ " + toArabicDigits(done) + " وتعذّر " + toArabicDigits(failed) + ". اضغط الزر مجدداً لاستكمال النواقص."
        : "تم حفظ جميع سور القارئ بنجاح.";
    }
  } catch (e) {
    message = "حدثت مشكلة أثناء الوصول للتخزين على الجهاز.";
  }
  statusEl.textContent = message;
  saveAllBtn.disabled = false;
  stopBtn.hidden = true;
  markSaved();
};

loadReciters();

// زر تثبيت التطبيق
let installPrompt = null;
const installBtn = document.getElementById("installBtn");

window.addEventListener("beforeinstallprompt", e => {
  e.preventDefault();
  installPrompt = e;
  installBtn.hidden = false;
});

installBtn.onclick = async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  installBtn.hidden = true;
};

window.addEventListener("appinstalled", () => { installBtn.hidden = true; });

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js");
}
// قوائم الاختيار المخصّصة المتناسقة مع الثيم (بديل قوائم المتصفح البيضاء)
const pickerModal = document.getElementById("pickerModal");
const pickerTitle = document.getElementById("pickerTitle");
const pickerClose = document.getElementById("pickerClose");
const pickerSearchWrap = document.getElementById("pickerSearchWrap");
const pickerSearch = document.getElementById("pickerSearch");
const pickerList = document.getElementById("pickerList");

const customPickers = new Map();
let activePickerSelect = null;

function closePicker() {
  pickerModal.hidden = true;
  document.body.classList.remove("picker-open");
  activePickerSelect = null;
}

function renderPickerOptions(select, filterText) {
  const q = normalizeArabic(filterText || "");
  const isQuranFont = select.id === "surahSelect";
  pickerList.innerHTML = "";
  let matched = 0;

  Array.from(select.options).forEach(opt => {
    const label = opt.textContent;
    if (q && !normalizeArabic(label).includes(q)) return;
    matched++;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "picker-option" + (isQuranFont ? " quran-font" : "") + (opt.value === select.value ? " selected" : "");
    btn.setAttribute("role", "option");
    btn.setAttribute("aria-selected", opt.value === select.value ? "true" : "false");

    const textSpan = document.createElement("span");
    textSpan.textContent = label;

    const checkSpan = document.createElement("span");
    checkSpan.className = "opt-check";
    checkSpan.setAttribute("aria-hidden", "true");
    checkSpan.textContent = opt.value === select.value ? "✓" : "";

    btn.appendChild(textSpan);
    btn.appendChild(checkSpan);

    btn.onclick = () => {
      if (select.value !== opt.value) {
        select.value = opt.value;
        select.dispatchEvent(new Event("change"));
      }
      refreshPicker(select);
      closePicker();
    };
    pickerList.appendChild(btn);
  });

  if (matched === 0) {
    const empty = document.createElement("div");
    empty.className = "picker-empty";
    empty.textContent = "لا توجد نتائج مطابقة.";
    pickerList.appendChild(empty);
  }
}

function openPicker(select, title) {
  if (select.options.length === 0) return;
  activePickerSelect = select;
  pickerTitle.textContent = title;
  pickerSearchWrap.hidden = select.options.length <= 8;
  pickerSearch.value = "";
  renderPickerOptions(select, "");
  pickerModal.hidden = false;
  document.body.classList.add("picker-open");

  const selectedRow = pickerList.querySelector(".picker-option.selected");
  if (selectedRow) {
    setTimeout(() => selectedRow.scrollIntoView({ block: "center" }), 30);
  }
}

function refreshPicker(select) {
  const entry = customPickers.get(select);
  if (!entry) return;
  const opt = select.options[select.selectedIndex];
  entry.labelEl.textContent = opt ? opt.textContent : "لا توجد خيارات";
  entry.btn.disabled = select.options.length === 0;
}

function syncSelectProperty(select, prop) {
  const desc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, prop);
  if (!desc || !desc.get || !desc.set) return;
  Object.defineProperty(select, prop, {
    configurable: true,
    get() { return desc.get.call(this); },
    set(v) {
      desc.set.call(this, v);
      refreshPicker(this);
    }
  });
}

function enhanceSelect(select, title, extraClass) {
  if (!select || customPickers.has(select)) return;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "custom-select-btn" + (extraClass ? " " + extraClass : "");
  btn.setAttribute("aria-haspopup", "listbox");
  btn.setAttribute("aria-label", title);

  const labelEl = document.createElement("span");
  labelEl.className = "select-label";

  const chev = document.createElement("span");
  chev.className = "select-chevron";
  chev.setAttribute("aria-hidden", "true");
  chev.textContent = "▾";

  btn.appendChild(labelEl);
  btn.appendChild(chev);
  btn.onclick = () => openPicker(select, title);

  select.classList.add("native-select-hidden");
  select.setAttribute("tabindex", "-1");
  select.parentNode.insertBefore(btn, select.nextSibling);

  customPickers.set(select, { btn, labelEl });

  // تحديث تلقائي عند تغيير الخيارات أو القيمة برمجياً
  new MutationObserver(() => refreshPicker(select)).observe(select, {
    childList: true,
    subtree: true,
    characterData: true
  });
  syncSelectProperty(select, "value");
  syncSelectProperty(select, "selectedIndex");
  select.addEventListener("change", () => refreshPicker(select));
  refreshPicker(select);
}

pickerSearch.oninput = () => {
  if (activePickerSelect) renderPickerOptions(activePickerSelect, pickerSearch.value);
};

pickerClose.onclick = closePicker;
pickerModal.querySelector("[data-close-picker]").onclick = closePicker;
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && !pickerModal.hidden) closePicker();
});

enhanceSelect(document.getElementById("surahSelect"), "اختر السورة", "quran-font");
enhanceSelect(document.getElementById("reciterSelect"), "اختر القارئ");
enhanceSelect(document.getElementById("moshafSelect"), "اختر الرواية أو المصحف");
enhanceSelect(document.getElementById("reciterSurah"), "اختر السورة للاستماع");
enhanceSelect(document.getElementById("dhikr"), "اختر الذكر", "is-centered");
