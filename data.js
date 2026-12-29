"use strict";
/* ДАНІ Й ПРАВИЛА. Тут немає нічого про вигляд.
   Коли з'явиться сервер, зміняться лише load() і save(). */

const KEY = "habit-tracker:data";
const LEVEL = 14;        // стільки виконань поспіль = новий рівень вогника
const DAY_PART = 0.7;    // частка справ, від якої горить вогник дня
const NIGHT_HOUR = 3;    // до 3:00 ночі ще триває «вчорашній» день

/* ---------- дати: зберігаємо як текст "2026-12-22" ---------- */
const pad = (n) => String(n).padStart(2, "0");
const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toDate = (k) => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d, 12); };
const addDays = (k, n) => { const d = toDate(k); d.setDate(d.getDate() + n); return toKey(d); };
const weekday = (k) => toDate(k).getDay() || 7;              // 1 = понеділок, 7 = неділя
const monday = (k) => addDays(k, 1 - weekday(k));
const today = () => toKey(new Date(Date.now() - NIGHT_HOUR * 3600e3));

/* ---------- стартовий набір: усе можна змінити в додатку ---------- */
const ALL = [1, 2, 3, 4, 5, 6, 7];
const ROTATION = { pol: [1, 2, 4, 5, 7], phys: [1, 3, 4, 6], py: [2, 3, 5, 6, 7] };   // щодня рівно 2 з 3
function starter() {
  const t = today();
  const h = (id, name, icon, color, type, goal, days) =>
    ({ id, name, icon, color, type, hidden: false, plans: [{ from: t, goal, days }] });
  return migrate({
    v: 2, startedAt: t, theme: "auto", days: {}, rescued: {}, timer: null,
    habits: [
      h("math", "Математика", "math", "#8EC9F0", "time", 60, ALL),
      h("eng", "Англійська", "headphones", "#8FD6B8", "time", 60, ALL),
      h("pol", "Польська", "pen", "#B9A8EA", "time", 60, ROTATION.pol),
      h("phys", "Фізика", "atom", "#7CCFD3", "time", 60, ROTATION.phys),
      h("py", "Python", "code", "#93A8EE", "time", 60, ROTATION.py),
      h("wake", "Встати до 8:00", "sunrise", "#F5D469", "wake", "08:00", ALL),
      h("arm", "Вправи на руку", "hand", "#F4A58F", "check", 1, ALL),
      h("back", "Спина або прес", "core", "#F0A3C0", "check", 1, ALL),
      h("sleep", "Заснути до 0:00", "moon", "#BFD877", "sleep", "00:00", ALL),
      { ...h("video", "Монтаж", "film", "#D9BC8C", "time", 120, ALL), solo: true },
    ],
  });
}

/* ---------- перехід зі старої версії: записи лишаються, міняються лише налаштування ---------- */
const OLD_ICONS = { "🌅": "sunrise", "🌙": "moon", "💪": "hand", "🤸": "core", "📐": "math", "🎧": "headphones", "📝": "pen", "💻": "code", "🧲": "atom", "🎬": "film", "📚": "book", "🏃": "watch", "🎹": "music", "💧": "drop", "💰": "coin", "🧹": "home", "⭐": "star" };
function migrate(s) {
  if (s.v < 2) toV2(s);
  if (s.v < 3) toV3(s);
  if (s.v < 4) toV4(s);
  if (s.v < 5) toV5(s);
  return s;
}
/* v5: оцінка дня від 1 до 5 замість «так, частково, ні» */
function toV5(s) {
  const score = { yes: "5", half: "3", no: "1" };
  for (const d of Object.values(s.days)) if (score[d.mood]) d.mood = score[d.mood];
  s.v = 5;
}
/* v4: до справ «Спина або прес» і «Розтяжка» прив'язуємо вправи з PDF */
function toV4(s) {
  for (const h of s.habits) {
    if (h.guide || h.solo) continue;
    if (h.id === "back" || /спина або прес/i.test(h.name)) h.guide = "back";
    else if (/розт[яе]ж/i.test(h.name)) h.guide = "stretch";
  }
  s.v = 4;
}
/* v3: папки, вправи на руку рано й увечері, вибір «половина чи повна ціль» */
function toV3(s) {
  s.groups = [{ id: "mode", name: "Режим і вправи" }, { id: "main", name: "Головні предмети" }, { id: "turn", name: "Сьогодні на черзі" }, { id: "solo", name: "Окремо" }];
  for (const h of s.habits) {
    h.group = h.solo ? "solo" : h.type !== "time" ? "mode" : (h.hidden ? h.oldDays : lastPlan(h).days).length === 7 ? "main" : "turn";
    if (h.solo) h.plans.forEach((p) => { p.full = true; });
    if (h.id === "arm" && h.type === "check") setPlan(h, { goal: 2 });
  }
  s.v = 3;
}
function toV2(s) {
  for (const h of s.habits) {
    h.icon = OLD_ICONS[h.icon] || h.icon;
    if (h.name === "Лягти до 0:00") h.name = "Заснути до 0:00";
    if (h.name === "Python / додатки") h.name = "Python";
    if (ROTATION[h.id] && !h.hidden) setPlan(h, { days: ROTATION[h.id] });
  }
  let video = s.habits.find((h) => h.id === "video");
  if (!video) s.habits.push(video = starter().habits.find((h) => h.id === "video"));
  Object.assign(video, { solo: true, hidden: false });
  setPlan(video, { goal: 120, days: ALL });
  s.v = 2;
}

/* ---------- збереження ---------- */
function load() {
  const raw = localStorage.getItem(KEY);
  return raw ? migrate(JSON.parse(raw)) : starter();
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); return true; }
  catch { return false; }
}

/* ---------- записи дня ---------- */
const dayOf = (k) => S.days[k] || {};
function setDay(k, field, value) {
  const d = S.days[k] || (S.days[k] = {});
  if (value === "" || value === null) delete d[field]; else d[field] = value;
  return save();
}
function setDone(h, k, value) {
  const d = S.days[k] || (S.days[k] = {});
  d.done = d.done || {};
  if (value) d.done[h.id] = value; else delete d.done[h.id];
  return save();
}
const minutes = (h, k) => (dayOf(k).done || {})[h.id] || 0;

/* ---------- план: зміна розкладу не псує минулі дні ---------- */
function planOn(h, k) {
  let p = null;
  for (const x of h.plans) if (x.from <= k) p = x;
  return p;
}
const lastPlan = (h) => h.plans[h.plans.length - 1];
function setPlan(h, change) {   // change: лише те, що міняється (goal, days, full)
  const from = today(), next = { ...lastPlan(h), ...change, from };
  h.plans = h.plans.filter((p) => p.from < from);
  h.plans.push(next);
}
const isPlanned = (h, k) => !!planOn(h, k)?.days.includes(weekday(k));

/* Справи по порядку папок */
const ordered = () => S.groups.flatMap((g) => S.habits.filter((h) => h.group === g.id));

/* Галочка може мати 1-3 відмітки на день. Зберігаємо суму: 1 = перша, 2 = друга, 4 = третя */
const slotsDone = (v) => [1, 2, 4].filter((bit) => v & bit).length;

/* Скільки зроблено: 0, 0.5 або 1. Повертає 0.5, лише якщо половина цілі вже запалює вогник */
const clock = (t, night) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m + (night && h < 12 ? 1440 : 0);   // 00:30 пізніше за 23:00
};
function filled(h, k) {
  const { goal, full } = planOn(h, k) || h.plans[0];
  if (h.type === "wake" || h.type === "sleep") {
    const t = dayOf(k)[h.type], night = h.type === "sleep";
    return t && clock(t, night) <= clock(goal, night) ? 1 : 0;
  }
  const v = minutes(h, k);
  if (h.type === "check") return slotsDone(v) >= goal ? 1 : 0;
  return v >= goal ? 1 : v >= goal / 2 && !full ? 0.5 : 0;
}

/* ---------- стан: done, miss, rest (не за планом), saved (врятовано), open (ще є час) ---------- */
function outcome(k, ok, planned) {
  if (ok) return "done";
  if (!planned) return "rest";
  if (k >= today()) return "open";
  return S.rescued[k] ? "saved" : "miss";
}
const habitStatus = (h, k) => outcome(k, filled(h, k) > 0, isPlanned(h, k));
function dayScore(k) {
  const list = S.habits.filter((h) => !h.solo && isPlanned(h, k));
  return { total: list.length, lit: list.filter((h) => filled(h, k) > 0).length };
}
function dayStatus(k) {
  const { total, lit } = dayScore(k);
  return outcome(k, total > 0 && lit / total >= DAY_PART, total > 0);
}

/* Серія: пропуск обнуляє, вихідний і врятований день не рахуються */
function streak(statusOf, from, to = today(), minusOn = () => false) {
  let now = 0, best = 0;
  for (let k = from; k <= to; k = addDays(k, 1)) {
    const s = statusOf(k);
    if (s === "done") now++;
    else if (s === "miss") now = 0;
    if (minusOn(k)) now = Math.max(0, now - 1);
    best = Math.max(best, now);
  }
  return { now, best };
}
const habitStreak = (h, to) => streak((k) => habitStatus(h, k), h.plans[0].from, to);
const dayStreak = (to) => streak(dayStatus, S.startedAt, to, (k) => dayOf(k).first === "phone");   // телефон зранку = -1

/* Повторний запал: раз на 7 днів рятує всі вогники, які згасли вчора */
function lostYesterday() {   // назви того, що згасло
  const y = addDays(today(), -1), before = addDays(y, -1);
  if (y < S.startedAt || S.rescued[y]) return [];
  const names = ordered().filter((h) => !h.hidden && habitStatus(h, y) === "miss" && habitStreak(h, before).now > 0).map((h) => h.name);
  if (dayStatus(y) === "miss" && dayStreak(before).now > 0) names.push("Вогник дня");
  return names;
}
function rescueWait() {      // скільки днів чекати: 0 = можна вже
  const last = Object.values(S.rescued).sort().pop();
  if (!last) return 0;
  let n = 0;
  while (addDays(last, 7) > addDays(today(), n)) n++;
  return n;
}
function rescue() {
  S.rescued[addDays(today(), -1)] = today();
  return save();
}

/* S: усі дані додатка. Читаємо їх тут, коли всі правила вище вже готові */
let S = load();

/* ---------- тема: вмикаємо одразу, щоб екран не блимав ---------- */
const systemDark = matchMedia("(prefers-color-scheme: dark)");
function applyTheme() {
  const dark = S.theme === "dark" || (S.theme === "auto" && systemDark.matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.querySelector("meta[name=theme-color]").content = dark ? "#0F1B2A" : "#DCE8F2";
}
systemDark.addEventListener("change", applyTheme);
applyTheme();
