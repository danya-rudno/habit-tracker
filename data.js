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
function starter() {
  const t = today();
  const h = (id, name, icon, color, type, goal, days) =>
    ({ id, name, icon, color, type, hidden: false, plans: [{ from: t, goal, days }] });
  return {
    v: 1, startedAt: t, theme: "auto", days: {}, rescued: {}, timer: null,
    habits: [
      h("wake", "Встати до 8:00", "🌅", "#F5D469", "wake", "08:00", ALL),
      h("arm", "Вправи на руку", "💪", "#F4A58F", "check", 1, ALL),
      h("back", "Спина або прес", "🤸", "#F0A3C0", "check", 1, ALL),
      h("math", "Математика", "📐", "#8EC9F0", "time", 60, ALL),
      h("eng", "Англійська", "🎧", "#8FD6B8", "time", 60, ALL),
      h("pol", "Польська", "📝", "#B9A8EA", "time", 60, [1, 3, 5]),
      h("py", "Python / додатки", "💻", "#93A8EE", "time", 60, [1, 3, 5, 6]),
      h("phys", "Фізика", "🧲", "#7CCFD3", "time", 60, [2, 4]),
      h("video", "Монтаж", "🎬", "#D9BC8C", "time", 60, [2, 4, 6]),
      h("sleep", "Лягти до 0:00", "🌙", "#BFD877", "sleep", "00:00", ALL),
    ],
  };
}

/* ---------- збереження ---------- */
function load() {
  const raw = localStorage.getItem(KEY);
  return raw ? JSON.parse(raw) : starter();
}
let S = load();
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
function setPlan(h, goal, days) {
  const from = today();
  h.plans = h.plans.filter((p) => p.from < from);
  h.plans.push({ from, goal, days });
}
const isPlanned = (h, k) => !!planOn(h, k)?.days.includes(weekday(k));

/* Скільки зроблено: 0, 0.5 або 1 */
const clock = (t, night) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m + (night && h < 12 ? 1440 : 0);   // 00:30 пізніше за 23:00
};
function filled(h, k) {
  const goal = (planOn(h, k) || h.plans[0]).goal;
  if (h.type === "wake" || h.type === "sleep") {
    const t = dayOf(k)[h.type], night = h.type === "sleep";
    return t && clock(t, night) <= clock(goal, night) ? 1 : 0;
  }
  const v = minutes(h, k);
  if (h.type === "check") return v ? 1 : 0;
  return v >= goal ? 1 : v >= goal / 2 ? 0.5 : 0;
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
  const list = S.habits.filter((h) => isPlanned(h, k));
  return { total: list.length, lit: list.filter((h) => filled(h, k) > 0).length };
}
function dayStatus(k) {
  const { total, lit } = dayScore(k);
  return outcome(k, total > 0 && lit / total >= DAY_PART, total > 0);
}

/* Серія: пропуск обнуляє, вихідний і врятований день не рахуються */
function streak(statusOf, from, to = today()) {
  let now = 0, best = 0;
  for (let k = from; k <= to; k = addDays(k, 1)) {
    const s = statusOf(k);
    if (s === "done") best = Math.max(best, ++now);
    else if (s === "miss") now = 0;
  }
  return { now, best };
}
const habitStreak = (h, to) => streak((k) => habitStatus(h, k), h.plans[0].from, to);
const dayStreak = (to) => streak(dayStatus, S.startedAt, to);

/* Повторний запал: раз на тиждень рятує всі вогники за вчора */
function canRescue() {
  const t = today(), y = addDays(t, -1), before = addDays(t, -2);
  if (y < S.startedAt || S.rescued[y]) return false;
  if (Object.values(S.rescued).some((used) => monday(used) === monday(t))) return false;
  if (dayStatus(y) === "miss" && dayStreak(before).now > 0) return true;
  return S.habits.some((h) => !h.hidden && habitStatus(h, y) === "miss" && habitStreak(h, before).now > 0);
}
function rescue() {
  S.rescued[addDays(today(), -1)] = today();
  return save();
}

/* ---------- тема: вмикаємо одразу, щоб екран не блимав ---------- */
const systemDark = matchMedia("(prefers-color-scheme: dark)");
function applyTheme() {
  const dark = S.theme === "dark" || (S.theme === "auto" && systemDark.matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.querySelector("meta[name=theme-color]").content = dark ? "#0F1B2A" : "#F1F7FC";
}
systemDark.addEventListener("change", applyTheme);
applyTheme();
