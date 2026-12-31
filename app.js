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
  countEl.textContent = val;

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
  dailyAyahText.textContent = "﴿\u00A0" + pick.text + "\u00A0﴾";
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
  if (typeof refreshPicker === "function") refreshPicker(surahSelect);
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
    ayahSpan.id = "ayah-" + n + "-" + a.numberInSurah;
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
  if (typeof refreshPicker === "function") refreshPicker(reciterSurah);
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
    if (typeof refreshPicker === "function") refreshPicker(reciterSurah);
  } catch (e) {}
}

function fillSurahs() {
  reciterSurah.innerHTML = "";
  const m = currentMoshaf();
  if (!m) {
    savedInfo.textContent = "";
    setReciterControlsEnabled(false);
    if (typeof refreshPicker === "function") refreshPicker(reciterSurah);
    return;
  }
  m.surah_list.split(",").forEach(n => {
    addOption(reciterSurah, n, toArabicDigits(n) + ". " + (surahNames[n] || ""));
  });
  setReciterControlsEnabled(reciterSurah.options.length > 0);
  if (typeof refreshPicker === "function") refreshPicker(reciterSurah);
  markSaved();
}

function fillMoshaf() {
  moshafSelect.innerHTML = "";
  const r = currentReciter();
  if (!r || !r.moshaf || r.moshaf.length === 0) {
    reciterSurah.innerHTML = "";
    savedInfo.textContent = "";
    setReciterControlsEnabled(false);
    if (typeof refreshAllPickers === "function") refreshAllPickers();
    return;
  }
  r.moshaf.forEach((m, i) => addOption(moshafSelect, i, m.name));
  if (typeof refreshPicker === "function") refreshPicker(moshafSelect);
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
    if (typeof refreshAllPickers === "function") refreshAllPickers();
    return;
  }
  if (typeof refreshPicker === "function") refreshPicker(reciterSelect);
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
  if (typeof refreshPicker === "function") refreshPicker(reciterSurah);
  const r = currentReciter();
  if (r) {
    statusEl.textContent = "جاهز للتشغيل: " + r.name + " — سورة " + (surahNames[reciterSurah.value] || reciterSurah.value);
  }
};

playBtn.onclick = () => {
  if (player.getAttribute("src")) {
    if (player.paused) {
      player.play().catch(() => {});
    } else {
      player.pause();
    }
  } else {
    playCurrentSurah();
  }
};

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
  if (sleepMode !== "end" && autoNext.checked && reciterSurah.selectedIndex < reciterSurah.options.length - 1) {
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
  const showSearch = select.options.length > 8;
  pickerSearchWrap.hidden = !showSearch;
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

// تفعيل القوائم المخصّصة على جميع عناصر <select>
enhanceSelect(document.getElementById("surahSelect"), "اختر السورة", "quran-font");
enhanceSelect(document.getElementById("reciterSelect"), "اختر القارئ");
enhanceSelect(document.getElementById("moshafSelect"), "اختر الرواية أو المصحف");
enhanceSelect(document.getElementById("reciterSurah"), "اختر السورة للاستماع");
enhanceSelect(document.getElementById("dhikr"), "اختر الذكر", "is-centered");

// تحديث تلقائي عند تغيير أي قيمة برمجياً أو عند تحميل البيانات
function refreshAllPickers() {
  customPickers.forEach((_, select) => refreshPicker(select));
}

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

// =========================================
// v5: البحث الذكي داخل القرآن (بدون إنترنت)
// =========================================
const quranSearchEl = document.getElementById("quranSearch");
const quranSearchClear = document.getElementById("quranSearchClear");
const quranSearchMeta = document.getElementById("quranSearchMeta");
const quranSearchResults = document.getElementById("quranSearchResults");

let quranSearchIndex = null;
let lastSearchMatches = [];
let shownSearchCount = 0;
let searchDebounceTimer = null;

const QURAN_SHORTCUTS = [
  { keys: ["ايه الكرسي", "آية الكرسي"], label: "آية الكرسي", surah: 2, ayah: 255 },
  { keys: ["اواخر البقره", "خواتيم البقره"], label: "أواخر سورة البقرة", surah: 2, ayah: 285 },
  { keys: ["الكهف", "سوره الكهف"], label: "سورة الكهف", surah: 18, ayah: 1 },
  { keys: ["يس", "ياسين", "سوره يس"], label: "سورة يس", surah: 36, ayah: 1 },
  { keys: ["الملك", "تبارك", "سوره الملك"], label: "سورة الملك", surah: 67, ayah: 1 },
  { keys: ["الواقعه", "سوره الواقعه"], label: "سورة الواقعة", surah: 56, ayah: 1 }
];

function normUthmani(text) {
  let t = (text || "").replace(/\uFEFF/g, "");
  t = t.replace(/\u0648\u0670/g, "ا"); // وٰ -> ا (صلوة/زكوة/حيوة)
  t = t.replace(/\u0649\u0670/g, "ي"); // ىٰ -> ي (موسىٰ)
  t = t.replace(/\u064A\u0670/g, "ي");
  t = t.replace(/\u0626\u0670/g, "ي");
  t = t.replace(/[\u064B-\u065F\u06D6-\u06ED\u0640]/g, "");
  t = t.replace(/ءا/g, "ا");
  t = t.replace(/\u0670/g, "ا");
  t = t.replace(/[ٱأإآ]/g, "ا");
  t = t.replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي");
  t = t.replace(/اء/g, "ا").replace(/اا/g, "ا");
  t = t.replace(/يا ايها/g, "يايها").replace(/ياايها/g, "يايها");
  t = t.replace(/يا بني/g, "يابني").replace(/يا قوم/g, "ياقوم");
  t = t.replace(/رحمان/g, "رحمن");
  t = t.replace(/السموات/g, "السماوات");
  t = t.replace(/الصلوه/g, "الصلاه").replace(/الزكوه/g, "الزكاه").replace(/الحيوه/g, "الحياه");
  return t.replace(/\s+/g, " ").trim();
}

function normNoDagger(text) {
  let t = (text || "").replace(/\uFEFF/g, "");
  t = t.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "");
  t = t.replace(/ءا/g, "ا");
  t = t.replace(/[ٱأإآ]/g, "ا");
  t = t.replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي");
  t = t.replace(/يا ايها/g, "يايها").replace(/ياايها/g, "يايها");
  return t.replace(/\s+/g, " ").trim();
}

function buildQuranIndex() {
  if (quranSearchIndex || !quranSurahs) return quranSearchIndex;
  const list = [];
  quranSurahs.forEach(s => {
    const sNorm = normUthmani(s.name);
    s.ayahs.forEach((a, idx) => {
      let text = a.text.replace(/\uFEFF/g, "").trim();
      if (idx === 0 && s.number !== 1 && s.number !== 9) {
        text = text.replace(BASMALAH_RE, "").trim();
      }
      const n1 = normUthmani(text);
      const n2 = normNoDagger(text);
      list.push({
        surah: s.number,
        surahName: s.name,
        sNorm,
        ayah: a.numberInSurah,
        text,
        n1,
        n2,
        nWithSurah: sNorm + " " + n1
      });
    });
  });
  quranSearchIndex = list;
  return list;
}

function jumpToAyah(surahNum, ayahNum) {
  // فتح تبويب المصحف إن لم يكن مفتوحاً
  const quranSection = document.getElementById("quran");
  if (quranSection.hidden) {
    document.getElementById("tab-quran").click();
  }
  showSurah(surahNum);
  quranSearchResults.hidden = true;
  quranSearchMeta.hidden = true;
  setTimeout(() => {
    document.querySelectorAll(".ayah-highlight").forEach(el => el.classList.remove("ayah-highlight"));
    const target = document.getElementById("ayah-" + surahNum + "-" + ayahNum);
    if (target) {
      target.classList.add("ayah-highlight");
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(() => target.classList.remove("ayah-highlight"), 3500);
    } else {
      document.getElementById("mushafCard").scrollIntoView({ behavior: "smooth" });
    }
  }, 60);
}
function appendSearchResultCard(item) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "search-result-item" + (item.isShortcut ? " is-shortcut" : "");
  btn.setAttribute("role", "listitem");

  const head = document.createElement("div");
  head.className = "result-head";
  const titleSpan = document.createElement("span");
  titleSpan.textContent = item.title;
  head.appendChild(titleSpan);

  if (item.badge) {
    const badge = document.createElement("span");
    badge.className = "result-badge";
    badge.textContent = item.badge;
    head.appendChild(badge);
  }
  btn.appendChild(head);

  if (item.text) {
    const txt = document.createElement("div");
    txt.className = "result-text";
    txt.textContent = item.text;
    btn.appendChild(txt);
  }

  btn.onclick = () => jumpToAyah(item.surah, item.ayah);
  quranSearchResults.appendChild(btn);
}

function renderMoreSearchResults() {
  const existingMore = quranSearchResults.querySelector(".search-more-btn");
  if (existingMore) existingMore.remove();

  const nextBatch = lastSearchMatches.slice(shownSearchCount, shownSearchCount + 25);
  nextBatch.forEach(m => {
    appendSearchResultCard({
      surah: m.surah,
      ayah: m.ayah,
      title: m.surahName + " — آية " + toArabicDigits(m.ayah),
      text: m.text,
      badge: m.matchType === "exact" ? "" : "تطابق كلمات"
    });
  });
  shownSearchCount += nextBatch.length;

  if (shownSearchCount < lastSearchMatches.length) {
    const more = document.createElement("button");
    more.type = "button";
    more.className = "btn btn-secondary search-more-btn";
    more.textContent = "عرض المزيد (" + toArabicDigits(lastSearchMatches.length - shownSearchCount) + " نتيجة متبقية)";
    more.onclick = renderMoreSearchResults;
    quranSearchResults.appendChild(more);
  }
}

function runQuranSearch() {
  const raw = quranSearchEl.value.trim();
  quranSearchClear.hidden = raw.length === 0;
  if (raw.length < 2) {
    quranSearchMeta.hidden = true;
    quranSearchResults.hidden = true;
    quranSearchResults.innerHTML = "";
    return;
  }

  if (!quranSurahs) {
    quranSearchMeta.hidden = false;
    quranSearchMeta.textContent = "جارٍ تحميل المصحف للبحث...";
    quranSearchResults.hidden = true;
    return;
  }

  const index = buildQuranIndex();
  const q1 = normUthmani(raw);
  const q2 = normNoDagger(raw);
  const words = q1.split(" ").filter(w => w.length > 0);
  const rawNoSpaces = q1.replace(/\s+/g, "");

  quranSearchResults.innerHTML = "";
  const addedShortcuts = new Set();

  // اختصارات مشهورة (مثل: آية الكرسي)
  QURAN_SHORTCUTS.forEach(sc => {
    if (sc.keys.some(k => normUthmani(k) === q1 || normUthmani(k).includes(q1) && q1.length >= 3)) {
      const k = sc.surah + ":" + sc.ayah;
      if (!addedShortcuts.has(k)) {
        addedShortcuts.add(k);
        appendSearchResultCard({
          surah: sc.surah,
          ayah: sc.ayah,
          title: sc.label,
          badge: "انتقال سريع",
          text: "",
          isShortcut: true
        });
      }
    }
  });

  // مطابقة مباشرة لاسم السورة
  quranSurahs.forEach(s => {
    const sn = normUthmani(s.name).replace(/^سوره /, "");
    const cleanQ = q1.replace(/^سوره /, "");
    if (cleanQ.length >= 2 && (sn === cleanQ || sn === "ال" + cleanQ || sn.replace(/^ال/, "") === cleanQ)) {
      const k = s.number + ":1";
      if (!addedShortcuts.has(k)) {
        addedShortcuts.add(k);
        appendSearchResultCard({
          surah: s.number,
          ayah: 1,
          title: s.name,
          badge: "فتح السورة",
          text: formatAyahCount(s.ayahs.length) + " • " + (s.revelationType === "Meccan" ? "مكية" : "مدنية"),
          isShortcut: true
        });
      }
    }
  });

  // البحث داخل الآيات: تطابق حرفي ثم تطابق متعدد الكلمات ثم (سورة + آية)
  const exactHits = [];
  const wordHits = [];
  const crossHits = [];

  for (let i = 0; i < index.length; i++) {
    const a = index[i];
    if (a.n1.includes(q1) || (q2 && a.n2.includes(q2))) {
      exactHits.push({ ...a, matchType: "exact" });
    } else if (words.length >= 2 && words.every(w => a.n1.includes(w) || a.n2.includes(w))) {
      wordHits.push({ ...a, matchType: "words" });
    } else if (words.length >= 2 && rawNoSpaces.length >= 5 && words.every(w => a.nWithSurah.includes(w))) {
      crossHits.push({ ...a, matchType: "words" });
    }
  }

  lastSearchMatches = exactHits.length >= 3 ? exactHits.concat(wordHits) : exactHits.concat(wordHits, crossHits);
  shownSearchCount = 0;

  quranSearchMeta.hidden = false;
  quranSearchResults.hidden = false;

  if (lastSearchMatches.length === 0 && addedShortcuts.size === 0) {
    quranSearchMeta.textContent = "لم يتم العثور على نتائج.";
    const empty = document.createElement("div");
    empty.className = "search-empty";
    empty.textContent = "جرّب كتابة كلمة أبسط أو جزء أقصر من الآية.";
    quranSearchResults.appendChild(empty);
    return;
  }

  quranSearchMeta.textContent = lastSearchMatches.length > 0
    ? "تم العثور على " + toArabicDigits(lastSearchMatches.length) + " آية"
    : "نتيجة مطابقة";

  renderMoreSearchResults();
}

quranSearchEl.addEventListener("input", () => {
  clearTimeout(searchDebounceTimer);
  searchDebounceTimer = setTimeout(runQuranSearch, 180);
});

quranSearchClear.onclick = () => {
  quranSearchEl.value = "";
  quranSearchClear.hidden = true;
  quranSearchMeta.hidden = true;
  quranSearchResults.hidden = true;
  quranSearchResults.innerHTML = "";
  quranSearchEl.focus();
};
// =========================================
// v5: مؤقّت النوم + المشغّل المصغّر + شاشة القفل
// =========================================
const sleepPills = document.querySelectorAll(".sleep-pill");
const sleepStatus = document.getElementById("sleepStatus");
let sleepMode = "0";
let sleepEndTime = null;
let sleepInterval = null;

function clearSleepTimer(resetLabel) {
  clearInterval(sleepInterval);
  sleepInterval = null;
  sleepEndTime = null;
  sleepMode = "0";
  sleepPills.forEach(p => p.classList.toggle("active", p.dataset.sleep === "0"));
  if (resetLabel) sleepStatus.textContent = "";
}

function updateSleepCountdown() {
  if (!sleepEndTime) return;
  const remMs = sleepEndTime - Date.now();
  if (remMs <= 0) {
    player.pause();
    clearSleepTimer(false);
    sleepStatus.textContent = "تم إيقاف الصوت تلقائياً بواسطة مؤقّت النوم.";
    updateMiniPlayer();
    return;
  }
  const totalSec = Math.ceil(remMs / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  sleepStatus.textContent = "سيتوقف الصوت بعد " + String(mins).padStart(2, "0") + ":" + String(secs).padStart(2, "0");
}

sleepPills.forEach(pill => {
  pill.onclick = () => {
    const val = pill.dataset.sleep;
    clearInterval(sleepInterval);
    sleepInterval = null;
    sleepEndTime = null;
    sleepMode = val;
    sleepPills.forEach(p => p.classList.toggle("active", p === pill));

    if (val === "0") {
      sleepStatus.textContent = "";
    } else if (val === "end") {
      sleepStatus.textContent = "سيتوقف الصوت تلقائياً عند نهاية السورة الحالية.";
    } else {
      const minutes = Number(val);
      sleepEndTime = Date.now() + minutes * 60 * 1000;
      updateSleepCountdown();
      sleepInterval = setInterval(updateSleepCountdown, 1000);
    }
  };
});

// المشغّل المصغّر
const miniPlayer = document.getElementById("miniPlayer");
const miniOpenReciters = document.getElementById("miniOpenReciters");
const miniSurah = document.getElementById("miniSurah");
const miniReciter = document.getElementById("miniReciter");
const miniToggleBtn = document.getElementById("miniToggleBtn");
const miniNextBtn = document.getElementById("miniNextBtn");
const miniCloseBtn = document.getElementById("miniCloseBtn");

function updateMediaSession() {
  if (!("mediaSession" in navigator)) return;
  const r = currentReciter();
  const sName = surahNames[reciterSurah.value] || "";
  if (!r || !sName) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: "سورة " + sName,
      artist: r.name,
      album: "قرآن كريم",
      artwork: [
        { src: "icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "icon-512.png", sizes: "512x512", type: "image/png" }
      ]
    });
    navigator.mediaSession.setActionHandler("play", () => player.play());
    navigator.mediaSession.setActionHandler("pause", () => player.pause());
    navigator.mediaSession.setActionHandler("previoustrack", () => {
      if (reciterSurah.selectedIndex > 0) {
        reciterSurah.selectedIndex -= 1;
        playCurrentSurah();
      }
    });
    navigator.mediaSession.setActionHandler("nexttrack", () => {
      if (reciterSurah.selectedIndex < reciterSurah.options.length - 1) {
        reciterSurah.selectedIndex += 1;
        playCurrentSurah();
      }
    });
  } catch (e) {}
}

function updateMiniPlayer() {
  const hasSrc = Boolean(player.getAttribute("src"));
  const recitersVisible = !document.getElementById("reciters").hidden;
  const showMini = hasSrc && !recitersVisible;

  miniPlayer.hidden = !showMini;
  document.body.classList.toggle("has-mini-player", showMini);
  playBtn.textContent = hasSrc && !player.paused ? "إيقاف مؤقت" : "تشغيل";

  if (hasSrc) {
    const r = currentReciter();
    const sName = surahNames[reciterSurah.value] || "";
    miniSurah.textContent = sName ? "سورة " + sName : "تلاوة جارية";
    miniReciter.textContent = r ? r.name : "قرآن كريم";
    miniToggleBtn.textContent = player.paused ? "▶" : "❚❚";
    miniNextBtn.disabled = reciterSurah.selectedIndex < 0 || reciterSurah.selectedIndex >= reciterSurah.options.length - 1;
    updateMediaSession();
  }
}

player.addEventListener("play", updateMiniPlayer);
player.addEventListener("pause", updateMiniPlayer);
player.addEventListener("loadstart", updateMiniPlayer);
player.addEventListener("emptied", updateMiniPlayer);

// احترام مؤقّت النوم عند اختيار "نهاية السورة"
player.addEventListener("ended", () => {
  if (sleepMode === "end") {
    player.pause();
    clearSleepTimer(false);
    sleepStatus.textContent = "تم إيقاف الصوت بنهاية السورة.";
  }
  updateMiniPlayer();
}, true);

miniToggleBtn.onclick = () => {
  if (player.paused) {
    player.play().catch(() => {});
  } else {
    player.pause();
  }
};

miniNextBtn.onclick = () => {
  if (reciterSurah.selectedIndex < reciterSurah.options.length - 1) {
    reciterSurah.selectedIndex += 1;
    playCurrentSurah();
  }
};

miniCloseBtn.onclick = () => {
  resetPlayer();
  clearSleepTimer(true);
  updateMiniPlayer();
};

miniOpenReciters.onclick = () => document.getElementById("tab-reciters").click();
miniOpenReciters.addEventListener("keydown", e => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    document.getElementById("tab-reciters").click();
  }
});

// تحديث المشغّل المصغّر عند تغيير التبويب
document.querySelectorAll('nav button[role="tab"]').forEach(btn => {
  btn.addEventListener("click", () => setTimeout(updateMiniPlayer, 10));
});
// مشغّل الصوت المخصّص (بديل شريط المتصفح الأبيض)
const customPlayer = document.getElementById("customPlayer");
const audioTrackTitle = document.getElementById("audioTrackTitle");
const audioSeek = document.getElementById("audioSeek");
const audioCurrentTime = document.getElementById("audioCurrentTime");
const audioDuration = document.getElementById("audioDuration");
const audioPlayBtn = document.getElementById("audioPlayBtn");
const audioPlayIcon = document.getElementById("audioPlayIcon");
const audioBack10 = document.getElementById("audioBack10");
const audioFwd10 = document.getElementById("audioFwd10");
const audioMuteBtn = document.getElementById("audioMuteBtn");
const audioVolIcon = document.getElementById("audioVolIcon");
const audioSpeedBtn = document.getElementById("audioSpeedBtn");

const PLAY_SVG = '<polygon points="7,4 20,12 7,20"/>';
const PAUSE_SVG = '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>';
const VOL_ON_SVG = '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>';
const VOL_OFF_SVG = '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>';
const SPEEDS = [1, 1.25, 1.5, 0.75];
let speedIdx = 0;
let isSeeking = false;

function fmtTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return m + ":" + String(s).padStart(2, "0");
}

function syncCustomPlayerUI() {
  const hasSrc = Boolean(player.getAttribute("src"));
  const playing = hasSrc && !player.paused;
  customPlayer.classList.toggle("is-playing", playing);
  audioPlayIcon.innerHTML = playing ? PAUSE_SVG : PLAY_SVG;

  const r = currentReciter();
  const sName = surahNames[reciterSurah.value] || "";
  if (hasSrc && sName) {
    audioTrackTitle.textContent = "سورة " + sName + (r ? " • " + r.name : "");
  } else if (sName) {
    audioTrackTitle.textContent = "سورة " + sName + " (جاهزة للتشغيل)";
  } else {
    audioTrackTitle.textContent = "اختر سورة واضغط تشغيل";
  }

  const dur = Number.isFinite(player.duration) ? player.duration : 0;
  const cur = Number.isFinite(player.currentTime) ? player.currentTime : 0;
  audioDuration.textContent = fmtTime(dur);
  if (!isSeeking) {
    audioCurrentTime.textContent = fmtTime(cur);
    const pct = dur > 0 ? Math.min(100, (cur / dur) * 100) : 0;
    audioSeek.value = pct;
    audioSeek.style.setProperty("--seek-pct", pct + "%");
  }

  audioMuteBtn.classList.toggle("is-muted", player.muted);
  audioVolIcon.innerHTML = player.muted ? VOL_OFF_SVG : VOL_ON_SVG;
}

audioPlayBtn.onclick = () => {
  if (player.getAttribute("src")) {
    if (player.paused) {
      player.play().catch(() => {});
    } else {
      player.pause();
    }
  } else {
    playCurrentSurah();
  }
};

audioBack10.onclick = () => {
  if (player.getAttribute("src")) {
    player.currentTime = Math.max(0, player.currentTime - 10);
    syncCustomPlayerUI();
  }
};

audioFwd10.onclick = () => {
  if (player.getAttribute("src") && Number.isFinite(player.duration)) {
    player.currentTime = Math.min(player.duration, player.currentTime + 10);
    syncCustomPlayerUI();
  }
};

audioMuteBtn.onclick = () => {
  player.muted = !player.muted;
  syncCustomPlayerUI();
};

audioSpeedBtn.onclick = () => {
  speedIdx = (speedIdx + 1) % SPEEDS.length;
  const rate = SPEEDS[speedIdx];
  player.playbackRate = rate;
  audioSpeedBtn.textContent = rate + "x";
};

audioSeek.addEventListener("input", () => {
  isSeeking = true;
  const pct = Number(audioSeek.value);
  audioSeek.style.setProperty("--seek-pct", pct + "%");
  if (Number.isFinite(player.duration) && player.duration > 0) {
    audioCurrentTime.textContent = fmtTime((pct / 100) * player.duration);
  }
});

audioSeek.addEventListener("change", () => {
  if (Number.isFinite(player.duration) && player.duration > 0) {
    player.currentTime = (Number(audioSeek.value) / 100) * player.duration;
  }
  isSeeking = false;
  syncCustomPlayerUI();
});

["play", "pause", "timeupdate", "loadedmetadata", "durationchange", "emptied", "loadstart", "ended"].forEach(ev => {
  player.addEventListener(ev, syncCustomPlayerUI);
});

[reciterSelect, moshafSelect, reciterSurah].forEach(el => {
  el.addEventListener("change", () => setTimeout(syncCustomPlayerUI, 20));
});

syncCustomPlayerUI();
