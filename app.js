// التنقل بين التابات
document.querySelectorAll("nav button").forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll("section").forEach(s => s.hidden = true);
    document.getElementById(btn.dataset.tab).hidden = false;
    document.querySelectorAll("nav button").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
  };
});

// المسبحة
let count = Number(localStorage.getItem("count")) || 0;
const countEl = document.getElementById("count");
countEl.textContent = count;

document.getElementById("tap").onclick = () => {
  count++;
  countEl.textContent = count;
  localStorage.setItem("count", count);
  if (navigator.vibrate) navigator.vibrate(30);
};

document.getElementById("reset").onclick = () => {
  count = 0;
  countEl.textContent = 0;
  localStorage.setItem("count", 0);
};

function addOption(select, value, text) {
  const opt = document.createElement("option");
  opt.value = value;
  opt.textContent = text;
  select.appendChild(opt);
}

// المصحف (بيتحمّل مرة واحدة وبعدها يشتغل من غير نت)
const surahSelect = document.getElementById("surahSelect");
const ayahsEl = document.getElementById("ayahs");
const QURAN_URL = "https://api.alquran.cloud/v1/quran/quran-uthmani";
let quranSurahs = null;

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

function showSurah(n) {
  ayahsEl.textContent = "";
  quranSurahs[n - 1].ayahs.forEach(a => {
    const span = document.createElement("span");
    span.textContent = a.text + " ﴿" + a.numberInSurah + "﴾ ";
    ayahsEl.appendChild(span);
  });
}

async function initQuran() {
  try {
    const surahs = await getQuran();
    surahs.forEach(s => addOption(surahSelect, s.number, s.number + ". " + s.name));
    showSurah(1);
  } catch (e) {
    ayahsEl.textContent = "المصحف بيتحمّل مرة واحدة بس. اتأكد إن النت شغال وحدّث الصفحة، وبعدها هيشتغل من غير نت.";
  }
}

surahSelect.onchange = () => showSurah(Number(surahSelect.value));
initQuran();

// القرّاء
let allReciters = [];
let surahNames = {};
const searchEl = document.getElementById("search");
const reciterSelect = document.getElementById("reciterSelect");
const moshafSelect = document.getElementById("moshafSelect");
const reciterSurah = document.getElementById("reciterSurah");
const player = document.getElementById("player");
const statusEl = document.getElementById("status");
const savedInfo = document.getElementById("savedInfo");
const saveAllBtn = document.getElementById("saveAllBtn");
const stopBtn = document.getElementById("stopBtn");

function currentReciter() {
  return allReciters.find(r => r.id == reciterSelect.value);
}

function audioUrlFor(m, n) {
  return m.server + String(n).padStart(3, "0") + ".mp3";
}

function currentAudioUrl() {
  const r = currentReciter();
  if (!r) return null;
  const m = r.moshaf[moshafSelect.value];
  return audioUrlFor(m, reciterSurah.value);
}

// بيحط علامة ✓ جنب السور المحفوظة للأوفلاين
async function markSaved() {
  try {
    const r = currentReciter();
    if (!r) return;
    const m = r.moshaf[moshafSelect.value];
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
    savedInfo.textContent = "المحفوظ للأوفلاين من هذا الشيخ: " + n + " من " + reciterSurah.options.length;
  } catch (e) {}
}

function fillSurahs() {
  reciterSurah.innerHTML = "";
  const r = currentReciter();
  if (!r) return;
  const m = r.moshaf[moshafSelect.value];
  m.surah_list.split(",").forEach(n => {
    addOption(reciterSurah, n, n + ". " + (surahNames[n] || ""));
  });
  markSaved();
}

function fillMoshaf() {
  moshafSelect.innerHTML = "";
  const r = currentReciter();
  if (!r) return;
  r.moshaf.forEach((m, i) => addOption(moshafSelect, i, m.name));
  fillSurahs();
}

function fillReciters(list) {
  reciterSelect.innerHTML = "";
  list.forEach(r => addOption(reciterSelect, r.id, r.name));
  statusEl.textContent = "عدد القرّاء: " + list.length;
  fillMoshaf();
}

async function loadReciters() {
  try {
    const [r, s] = await Promise.all([
      fetch("https://mp3quran.net/api/v3/reciters?language=ar").then(x => x.json()),
      fetch("https://mp3quran.net/api/v3/suwar?language=ar").then(x => x.json())
    ]);
    allReciters = r.reciters.sort((a, b) => a.name.localeCompare(b.name, "ar"));
    s.suwar.forEach(x => { surahNames[x.id] = x.name; });
    fillReciters(allReciters);
  } catch (e) {
    statusEl.textContent = "قايمة القرّاء محتاجة نت مرة واحدة على الأقل.";
  }
}

searchEl.oninput = () => {
  const q = searchEl.value.trim();
  fillReciters(allReciters.filter(r => r.name.includes(q)));
};

reciterSelect.onchange = fillMoshaf;
moshafSelect.onchange = fillSurahs;

document.getElementById("playBtn").onclick = async () => {
  const url = currentAudioUrl();
  if (!url) return;
  try {
    const cache = await caches.open("audio");
    const saved = await cache.match(url);
    if (saved) {
      player.src = URL.createObjectURL(await saved.blob());
      statusEl.textContent = "بيشتغل من النسخة المحفوظة.";
    } else {
      player.src = url;
    }
  } catch (e) {
    player.src = url;
  }
  player.play().catch(() => {
    statusEl.textContent = "الصوت ما اشتغلش. جرّب شيخ أو سورة تانية، أو اتأكد إن النت شغال.";
  });
};

// حفظ سورة واحدة
document.getElementById("saveBtn").onclick = async () => {
  const url = currentAudioUrl();
  if (!url) return;
  statusEl.textContent = "جاري حفظ السورة... ممكن ياخد وقت.";
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("bad");
    const cache = await caches.open("audio");
    await cache.put(url, res);
    statusEl.textContent = "اتحفظت. هتشتغل من غير نت.";
    markSaved();
  } catch (e) {
    statusEl.textContent = "ما قدرتش أحفظ السورة دي. جرّب سورة تانية أو اتأكد إن النت شغال.";
  }
};

// حفظ كل سور الشيخ (يفضل على واي فاي، وممكن توقفه وتكمل بعدين)
let stopFlag = false;

stopBtn.onclick = () => { stopFlag = true; };

saveAllBtn.onclick = async () => {
  const r = currentReciter();
  if (!r) return;
  const m = r.moshaf[moshafSelect.value];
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
      if (stopFlag) { message = "اتوقف. اللي اتحفظ فضل محفوظ، وتقدر تكمل بعدين."; break; }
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
          message = "مساحة التليفون خلصت. امسح حاجة وكمّل بعدين.";
          break;
        }
        if (done === 0 && failed >= 2) {
          message = "السيرفر ده ما سمحش بحفظ الصوت. ابعتلي الرسالة دي وأدوّر على حل.";
          break;
        }
      }
      statusEl.textContent = "جاري الحفظ: " + done + " من " + nums.length + (failed ? " (فشلت " + failed + ")" : "");
    }
    if (!message) {
      message = failed ? "خلص. اتحفظ " + done + " وفشلت " + failed + "، اضغط الزرار تاني يكمّل الناقص." : "خلص. كل سور الشيخ اتحفظت.";
    }
  } catch (e) {
    message = "حصلت مشكلة في التخزين على التليفون.";
  }
  statusEl.textContent = message;
  saveAllBtn.disabled = false;
  stopBtn.hidden = true;
  markSaved();
};

loadReciters();

// زرار التثبيت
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
