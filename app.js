"use strict";
/* ЕКРАНИ Й КНОПКИ. Кожна кнопка має data-act="назва", а що вона робить, описано в ACTIONS. */

const $ = (s, root = document) => root.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const WD = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];
const WD_FULL = ["Понеділок", "Вівторок", "Середа", "Четвер", "П'ятниця", "Субота", "Неділя"];
const MONTHS = ["Січень", "Лютий", "Березень", "Квітень", "Травень", "Червень", "Липень", "Серпень", "Вересень", "Жовтень", "Листопад", "Грудень"];
const MONTHS_OF = ["січня", "лютого", "березня", "квітня", "травня", "червня", "липня", "серпня", "вересня", "жовтня", "листопада", "грудня"];
const COLORS = ["#8EC9F0", "#93A8EE", "#B9A8EA", "#F0A3C0", "#F4A58F", "#F5D469", "#BFD877", "#8FD6B8", "#7CCFD3", "#D9BC8C"];
const ICONS = Object.keys(ICON);
const TYPES = { time: "Час", check: "Галочка", wake: "Підйом", sleep: "Сон" };

let view = "day";
let date = today();
let month = date.slice(0, 7);
let lastToday = date;

/* ---------- дрібні помічники ---------- */
const dayMonth = (k) => { const d = toDate(k); return `${d.getDate()} ${MONTHS_OF[d.getMonth()]}`; };
const fmt = (m) => {
  const h = Math.floor(m / 60), r = m % 60;
  return h ? `${h} год${r ? ` ${r} хв` : ""}` : `${r} хв`;
};
const plural = (n, one, few, many) => {
  const a = n % 10, b = n % 100;
  return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many;
};
const flame = (n, cls = "") => `<svg class="flame ${cls} ${n ? `lvl${Math.min(5, Math.floor(n / LEVEL))}` : "off"}" viewBox="0 0 24 24" aria-hidden="true">
  <path class="f1" d="M12 2C13 6 18 8.5 18.5 14C18.9 18.5 15.8 22 12 22C8.2 22 5.1 18.7 5.5 14.3C5.7 11.8 7 10 8.2 8.6C8.6 10 9.3 10.8 10.2 11.2C9.8 7.8 10.3 4.5 12 2Z"/>
  <path class="f2" d="M12 21C9.9 21 8.6 19.4 8.8 17.4C9 15.6 10.8 14.6 11.7 12.6C13.6 14 15.3 15.6 15.2 17.7C15.1 19.6 13.8 21 12 21Z"/></svg>`;
const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const icon = (name) => ICON[name]
  ? `<svg class="pic" viewBox="0 0 24 24" aria-hidden="true"><path class="a" d="${ICON[name][0]}"/><path d="${ICON[name][1]}"/></svg>` : esc(name);
const ARROW_L = svg('<path d="M15 5l-7 7 7 7"/>'), ARROW_R = svg('<path d="M9 5l7 7-7 7"/>');

const toastBox = $("#toast");
let toastTimer;
function toast(text, label, action) {
  const t = toastBox;
  (sheet.open ? sheet : document.body).append(t);   // інакше відкрите вікно закриє повідомлення
  t.innerHTML = `<span>${esc(text)}</span>${label ? `<button>${esc(label)}</button>` : ""}`;
  if (label) $("button", t).onclick = () => { t.hidden = true; action(); };
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, label ? 7000 : 3000);
}
const check = (ok) => ok || toast("Не вдалося зберегти: у пам'яті браузера немає місця");

/* ---------- загальний малюнок ---------- */
const TABS = [
  ["day", "День", '<path d="M5 12.5l4.5 4.5L19 7.5"/>'],
  ["month", "Місяць", '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8.500 3v4M15.500 3v4"/>'],
  ["progress", "Прогрес", '<path d="M5 20v-6M12 20V9M19 20V4"/>'],
  ["habits", "Справи", '<path d="M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01"/>'],
];
function render() {
  document.body.dataset.view = view;
  $("#tabs").innerHTML = TABS.map(([id, name, d]) =>
    `<button data-act="tab" data-id="${id}" ${id === view ? 'aria-current="page"' : ""}>${svg(d)}<span>${name}</span></button>`).join("");
  renderMover();
  ({ day: renderDay, month: renderMonth, progress: renderProgress, habits: renderHabits })[view]();
  renderTimer();
}
function go(v) { view = v; render(); scrollTo(0, 0); }
const header = (title, sub, right = "") => {
  $("#header").innerHTML = `<div class="wrap"><div><h1>${title}</h1><p>${sub}</p></div>${right}</div>`;
};

/* Стрілки над вкладками: гортають дні або місяці */
function renderMover() {
  const m = $("#mover");
  m.hidden = view !== "day" && view !== "month";
  if (m.hidden) return;
  const isDay = view === "day";
  const [y, mm] = month.split("-").map(Number);
  const now = isDay ? date === today() : month === today().slice(0, 7);
  const label = isDay ? `${WD[weekday(date) - 1]}, ${dayMonth(date)}` : `${MONTHS[mm - 1]} ${y}`;
  m.innerHTML = `<button data-act="move" data-n="-1" aria-label="Назад">${ARROW_L}</button>
    <button class="now" data-act="now">${label}${now ? "" : `<small>${isDay ? "до сьогодні" : "до цього місяця"}</small>`}</button>
    <button data-act="move" data-n="1" aria-label="Вперед">${ARROW_R}</button>`;
}

/* ---------- ДЕНЬ ---------- */
function dayHeader() {
  const t = today();
  const title = date === t ? "Сьогодні" : date === addDays(t, -1) ? "Вчора" : date === addDays(t, 1) ? "Завтра" : WD_FULL[weekday(date) - 1];
  const { total, lit } = dayScore(date), s = dayStreak().now;
  const sub = date < S.startedAt ? "до початку" : total ? `${lit} з ${total} ${plural(total, "справи", "справ", "справ")}` : "вільний день";
  header(title, sub, `<button class="day-flame" data-act="tab" data-id="progress" aria-label="Серія днів: ${s}">${flame(s, dayStatus(t) === "done" ? "" : "wait")}<b>${s}</b></button>`);
}
function weekStrip() {
  const start = monday(date);
  return ALL.map((n) => {
    const k = addDays(start, n - 1), { total, lit } = dayScore(k), part = total ? lit / total : 0;
    return `<button data-act="day" data-id="${k}" class="${dayStatus(k) === "done" ? "lit" : ""} ${k === today() ? "today" : ""}" ${k === date ? 'aria-current="date"' : ""} aria-label="${WD_FULL[n - 1]}, ${dayMonth(k)}">
      <small>${WD[n - 1]}</small><span style="--p:${part * 100}%"><i>${toDate(k).getDate()}</i></span></button>`;
  }).join("");
}
function habitRow(h) {
  const part = filled(h, date), n = habitStreak(h).now, goal = (planOn(h, date) || lastPlan(h)).goal;
  const auto = h.type === "wake" || h.type === "sleep", future = date > today();
  let note;
  if (h.type === "time") { const m = minutes(h, date); note = m ? `${fmt(m)} з ${fmt(goal)}` : fmt(goal); }
  else if (h.type === "check") note = part ? "зроблено" : "галочка";
  else { const t = dayOf(date)[h.type]; note = t ? `${h.type === "wake" ? "прокинувся" : "заснув"} о ${t}` : "вкажи час у блоці «Ранок»"; }
  const body = `<span class="ico">${icon(h.icon)}</span><span class="txt"><b>${esc(h.name)}</b><small>${note}</small></span>
    <span class="fl" aria-label="Серія: ${n}">${flame(n, part ? "" : "wait")}${n || ""}</span>`;
  return `<li style="--c:${h.color}">
    ${h.type === "time" && !future ? `<button class="open" data-act="habit" data-id="${h.id}">${body}</button>` : `<div class="open">${body}</div>`}
    <button class="box" data-act="mark" data-id="${h.id}" data-fill="${part}" ${future || auto ? "disabled" : ""}
      aria-label="${esc(h.name)}: ${part === 1 ? "зроблено" : part ? "половина" : "не зроблено"}">${part === 1 ? svg('<path d="M5 12.500l4.500 4.500L19 7.500"/>') : ""}</button></li>`;
}
/* Групи складаються самі: навчання щодня, навчання не щодня, решта */
const GROUPS = ["Головні предмети", "Сьогодні на черзі", "Режим і вправи"];
const groupOf = (h, k) => h.type !== "time" ? 2 : (planOn(h, k) || lastPlan(h)).days.length === 7 ? 0 : 1;
function dayList() {
  const list = S.habits.filter((h) => !h.solo).filter((h) => isPlanned(h, date) || filled(h, date) > 0 || minutes(h, date));
  const extra = S.habits.filter((h) => !h.solo && !h.hidden && !list.includes(h) && planOn(h, date));
  if (!list.length && !extra.length) return `<p class="empty">${date < S.startedAt ? "Тоді ти ще не користувався додатком." : "Справ немає. Додай їх у розділі «Справи»."}</p>`;
  const groups = GROUPS.map((name, i) => [i === 1 && date !== today() ? "На черзі" : name, list.filter((h) => groupOf(h, date) === i)]).filter((g) => g[1].length);
  return `${groups.map(([name, hs]) => `<h2 class="sec">${name}</h2><ul class="list">${hs.map(habitRow).join("")}</ul>`).join("")}
    ${extra.length && date <= today() ? `<details class="extra"><summary>Не за планом на цей день (${extra.length})</summary><ul class="list">${extra.map(habitRow).join("")}</ul></details>` : ""}`;
}
/* Оновлює числа й список, але не чіпає поля вводу, щоб не закрити клавіатуру */
function refreshDay() {
  const open = $("#list .extra")?.open;
  dayHeader();
  $("#week").innerHTML = weekStrip();
  $("#list").innerHTML = dayList();
  if (open && $("#list .extra")) $("#list .extra").open = true;
}
/* Окрема справа (монтаж): не входить у 70% дня, має свою ціль і свій вогник */
function soloCard(h) {
  const m = minutes(h, date), goal = (planOn(h, date) || lastPlan(h)).goal, n = habitStreak(h).now;
  const steps = [...new Set([...Array.from({ length: 49 }, (_, i) => i * 15), m])].sort((a, b) => a - b);
  return `<section class="card solo" style="--c:${h.color}"><div class="top"><span class="ico">${icon(h.icon)}</span>
      <span class="txt"><b>${esc(h.name)}</b><small>Окремо від решти, мінімум ${fmt(goal)}</small></span><span class="fl">${flame(n, filled(h, date) ? "" : "wait")}${n || ""}</span></div>
    <div class="bar"><i style="width:${Math.min(100, (m / goal) * 100)}%"></i></div>
    <div class="ctrl"><select data-solo="${h.id}" aria-label="Скільки часу">${steps.map((x) => `<option value="${x}" ${x === m ? "selected" : ""}>${fmt(x)}</option>`).join("")}</select>
      ${date === today() && !S.timer ? btn("run", "Таймер", "btn soft", `data-id="${h.id}" data-n="30"`) : ""}</div></section>`;
}
const choice = (field, value, options) => `<div class="seg" role="group">${options.map(([v, name]) =>
  `<button data-act="choose" data-field="${field}" data-v="${v}" aria-pressed="${value === v}">${name}</button>`).join("")}</div>`;
const timeField = (field, label, value) => `<label class="time"><span>${label}</span>
  <span class="tbox ${value ? "" : "none"}"><input type="time" data-field="${field}" value="${value || ""}"></span></label>`;

function renderDay() {
  const d = dayOf(date), t = today(), past = date <= t && date >= S.startedAt;
  const lesson = date === t ? dayOf(addDays(t, -1)).fix : "";
  const insta = Array.from({ length: 41 }, (_, i) => i * 15);
  $("#main").innerHTML = `
    <div id="week" class="week"></div>
    ${date === t && canRescue() ? `<section class="card rescue">${flame(1)}<div><b>Вчора вогник згас</b><p>Раз на тиждень його можна запалити знову. Вчорашній день у серію не зарахується.</p>
      <button class="btn" data-act="rescue">Запалити знову</button></div></section>` : ""}
    ${lesson ? `<section class="card lesson"><small>Вчора ти вирішив</small><p>${esc(lesson)}</p></section>` : ""}
    ${past ? `<section class="card"><h2>Ранок</h2>
      <div class="times">${timeField("sleep", "Заснув", d.sleep)}${timeField("wake", "Прокинувся", d.wake)}</div>
      <p class="q">Деградував зранку?</p>${choice("first", d.first, [["phone", "Так, взяв телефон"], ["study", "Ні, не брав"]])}<p class="hint">Телефон зранку забирає 1 вогник із загальної серії.</p></section>` : ""}
    ${date === t ? `<button class="btn start" data-act="stuck">Не можу почати</button>` : ""}
    <div id="list"></div>
    ${past ? S.habits.filter((h) => h.solo && !h.hidden).map(soloCard).join("") : ""}
    ${past ? `<section class="card"><h2>Вечірній звіт</h2>
      <p class="q">День був продуктивний?</p>${choice("mood", d.mood, [["yes", "Так"], ["half", "Частково"], ["no", "Ні"]])}
      <label class="field row"><span>Instagram</span><select data-field="insta"><option value="">не вказано</option>
        ${insta.map((m) => `<option value="${m}" ${d.insta === m ? "selected" : ""}>${m ? fmt(m) : "0 хв"}</option>`).join("")}</select></label>
      <label class="field"><span>Фраза дня</span><input data-field="phrase" maxlength="80" value="${esc(d.phrase)}" placeholder="Одним реченням"></label>
      <label class="field"><span>Що пішло не так?</span><textarea data-field="wrong" rows="3" placeholder="Де я помилився і чому">${esc(d.wrong)}</textarea></label>
      <label class="field"><span>Що зміню завтра?</span><textarea data-field="fix" rows="3" placeholder="Одна конкретна дія. Завтра побачиш її вгорі">${esc(d.fix)}</textarea></label></section>` : ""}`;
  refreshDay();
}

/* ---------- МІСЯЦЬ ---------- */
function renderMonth() {
  const [y, m] = month.split("-").map(Number), count = new Date(y, m, 0).getDate(), t = today();
  const days = Array.from({ length: count }, (_, i) => `${month}-${pad(i + 1)}`);
  const cols = S.habits.filter((h) => days.some((k) => filled(h, k) > 0 || isPlanned(h, k)));
  const used = days.filter((k) => k <= t && k >= S.startedAt);
  const lit = used.filter((k) => dayStatus(k) === "done").length;
  const total = used.reduce((a, k) => a + studied(k), 0);
  header(MONTHS[m - 1], `${lit} ${plural(lit, "день", "дні", "днів")} з вогником, ${fmt(total)} навчання`);
  const cell = (h, k) => {
    const s = habitStatus(h, k), part = filled(h, k);
    return `<i class="c ${s} ${part === 0.5 || (h.solo && !part && minutes(h, k)) ? "half" : ""}" style="--c:${h.color}"></i>`;
  };
  $("#main").innerHTML = `<div class="book" style="--n:${cols.length || 1}">
    <div class="line head"><span class="num"></span><span class="phrase">Фраза дня</span><span class="cells">${cols.map((h) => `<i title="${esc(h.name)}">${icon(h.icon)}</i>`).join("")}</span><span class="end"></span></div>
    ${days.map((k) => `<button class="line ${k === t ? "today" : ""} ${weekday(k) === 7 ? "sun" : ""}" data-act="day" data-id="${k}" aria-label="${dayMonth(k)}">
      <span class="num">${toDate(k).getDate()}</span><span class="phrase">${esc(dayOf(k).phrase)}</span>
      <span class="cells">${cols.map((h) => cell(h, k)).join("")}</span><span class="end">${dayStatus(k) === "done" ? flame(1) : ""}</span></button>`).join("")}</div>
    <p class="legend"><span><i class="c done"></i>зроблено</span><span><i class="c done half"></i>половина</span><span><i class="c miss"></i>пропуск</span><span><i class="c saved"></i>врятовано</span><span><i class="c rest"></i>не за планом</span></p>`;
}

/* ---------- ПРОГРЕС ---------- */
const studied = (k) => S.habits.reduce((a, h) => a + (h.type === "time" ? minutes(h, k) : 0), 0);
function track(n, color) {
  const inLevel = n % LEVEL;
  return `<div class="track" style="--c:${color}">${Array.from({ length: LEVEL }, (_, i) => `<i class="${i < inLevel ? "on" : ""}"></i>`).join("")}</div>`;
}
const levelText = (n) => {
  const left = LEVEL - (n % LEVEL);
  return `Рівень ${Math.floor(n / LEVEL) + 1}. До наступного ${left} ${plural(left, "раз", "рази", "разів")}`;
};
/* Стовпчики за 7 днів. Рядок зверху каже головне, над кожним стовпчиком його значення */
function weekChart(name, valueOf, color) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(today(), i - 6)), vals = days.map(valueOf);
  const known = vals.filter((v) => v !== undefined), max = Math.max(60, ...known), sum = known.reduce((a, b) => a + b, 0);
  const short = (m) => m === undefined ? "–" : m ? `${Math.floor(m / 60)}:${pad(m % 60)}` : "0";
  return `<section class="card"><div class="chead"><b>${name}</b><small>${known.length ? `разом ${fmt(sum)}` : "ще немає записів"}</small></div>
    <div class="chart" style="--c:${color}">${days.map((k, i) => `<div title="${dayMonth(k)}: ${vals[i] === undefined ? "немає запису" : fmt(vals[i])}">
      <small>${short(vals[i])}</small><span><i style="height:${((vals[i] || 0) / max) * 100}%"></i></span><small class="${k === today() ? "now" : ""}">${WD[weekday(k) - 1]}</small></div>`).join("")}</div></section>`;
}
function renderProgress() {
  header("Прогрес", "Кожні 14 виконань поспіль вогник міняє колір");
  const t = today(), week = Array.from({ length: 7 }, (_, i) => addDays(t, -i));
  const insta = week.map((k) => dayOf(k).insta).filter((x) => x !== undefined);
  const first = week.map((k) => dayOf(k).first).filter(Boolean);
  const tile = (value, name) => `<div class="tile"><b>${value}</b><small>${name}</small></div>`;
  const d = dayStreak();
  $("#main").innerHTML = `
    <section class="card hero">${flame(d.now)}<div><b class="big">${d.now} ${plural(d.now, "день", "дні", "днів")}</b><p>Вогник дня горить від 70% справ. Рекорд: ${d.best}</p></div>${track(d.now, "#F5D469")}<small>${levelText(d.now)}</small></section>
    <h2 class="sec">Останні 7 днів</h2>
    ${weekChart("Навчання", studied, "#8EC9F0")}${weekChart("Instagram", (k) => dayOf(k).insta, "#F0A3C0")}
    <div class="tiles">${tile(fmt(week.reduce((a, k) => a + studied(k), 0)), "навчання")}
      ${tile(insta.length ? fmt(Math.round(insta.reduce((a, b) => a + b, 0) / insta.length)) : "немає", "Instagram за день")}
      ${tile(first.length ? `${first.filter((x) => x === "study").length} з ${first.length}` : "немає", "ранків без телефона")}</div>
    <h2 class="sec">Справи</h2>
    ${S.habits.filter((h) => !h.hidden).map((h) => {
      const s = habitStreak(h), sum = h.type === "time" ? Object.keys(S.days).reduce((a, k) => a + minutes(h, k), 0) : 0;
      return `<section class="card prog"><div class="top"><span class="ico" style="--c:${h.color}">${icon(h.icon)}</span><span class="txt"><b>${esc(h.name)}</b><small>Рекорд ${s.best}${sum ? `, разом ${fmt(sum)}` : ""}</small></span><span class="fl">${flame(s.now)}${s.now}</span></div>
        ${track(s.now, h.color)}<small>${levelText(s.now)}</small></section>`;
    }).join("")}`;
}

/* ---------- СПРАВИ Й НАЛАШТУВАННЯ ---------- */
const daysText = (days) => days.length === 7 ? "щодня" : days.length ? days.map((n) => WD[n - 1]).join(", ") : "без днів";
function renderHabits() {
  header("Справи", "Натисни, щоб змінити. Тягни за ≡, щоб переставити");
  const shown = S.habits.filter((h) => !h.hidden), hidden = S.habits.filter((h) => h.hidden);
  const row = (h) => `<li style="--c:${h.color}" data-id="${h.id}"><button class="open" data-act="edit" data-id="${h.id}"><span class="ico">${icon(h.icon)}</span>
      <span class="txt"><b>${esc(h.name)}</b><small>${h.hidden ? "схована" : daysText(lastPlan(h).days)}${h.type === "time" ? `, ${fmt(lastPlan(h).goal)}` : ""}</small></span></button>
      ${h.hidden ? `<button class="link" data-act="unhide" data-id="${h.id}">Повернути</button>`
        : `<button class="grip" aria-label="Перетягнути: ${esc(h.name)}. Або стрілки вгору і вниз">${svg('<path d="M5 9h14M5 15h14"/>')}</button>`}</li>`;
  $("#main").innerHTML = `<button class="btn start" data-act="add">Додати справу</button>
    ${["Головні предмети", "Чергуються", "Режим і вправи", "Окремо"].map((name, i) => {
      const hs = shown.filter((h) => (h.solo ? 3 : groupOf(h, today())) === i);
      return hs.length ? `<h2 class="sec">${name}</h2><ul class="list sortable">${hs.map(row).join("")}</ul>` : "";
    }).join("")}
    ${hidden.length ? `<h2 class="sec">Сховані</h2><ul class="list">${hidden.map(row).join("")}</ul>` : ""}
    <section class="card"><h2>Тема</h2><div class="seg">${[["auto", "Як на телефоні"], ["light", "Світла"], ["dark", "Темна"]].map(([v, n]) =>
      `<button data-act="theme" data-v="${v}" aria-pressed="${S.theme === v}">${n}</button>`).join("")}</div></section>
    <p class="empty">Записи зберігаються лише на цьому пристрої. Якщо видалити додаток, вони зникнуть.</p>`;
}

/* ---------- вікно знизу ---------- */
const sheet = $("#sheet");
function openSheet(html) { sheet.innerHTML = `<div class="in">${html}</div>`; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; }
sheet.addEventListener("click", (e) => { if (e.target === sheet) sheet.close(); });
const btn = (act, text, cls = "btn soft", extra = "") => `<button type="button" class="${cls}" data-act="${act}" ${extra}>${text}</button>`;
const find = (id) => S.habits.find((h) => h.id === id);

function minutesSheet(h) {
  const m = minutes(h, date), id = `data-id="${h.id}"`;
  openSheet(`<h2>${esc(h.name)}</h2><p class="mins">${fmt(m)}</p>
    <div class="grid4">${[-10, 10, 30, 60].map((n) => btn("plus", `${n > 0 ? "+" : "−"}${Math.abs(n)}`, "btn soft", `${id} data-n="${n}" ${n < 0 && !m ? "disabled" : ""}`)).join("")}</div>
    ${date === today() && !S.timer ? btn("run", "Таймер на 30 хв", "btn", `${id} data-n="30"`) : ""}${btn("close", "Готово", "link")}`);
}

/* Форма справи. draft: чернетка, поки не натиснуто «Зберегти» */
let draft = null;
function habitForm() {
  const f = draft;
  openSheet(`<h2>${f.id ? "Змінити справу" : "Нова справа"}</h2>
    <label class="field"><span>Назва</span><input id="f-name" maxlength="40" value="${esc(f.name)}" placeholder="Наприклад, Читання"></label>
    ${f.id ? "" : `<p class="q">Як відмічати</p><div class="seg">${Object.entries(TYPES).map(([v, n]) => `<button type="button" data-act="f" data-k="type" data-v="${v}" aria-pressed="${f.type === v}">${n}</button>`).join("")}</div>`}
    ${f.type === "time" ? `<p class="q">Ціль на день</p><div class="seg">${[30, 45, 60, 90, 120].map((n) => `<button type="button" data-act="f" data-k="goal" data-v="${n}" aria-pressed="${f.goal === n}">${n}</button>`).join("")}</div><p class="hint">Хвилини. ${f.solo ? "Вогник горить лише за повну ціль." : "Половина цілі вже запалює вогник."}</p>` : ""}
    ${f.type === "wake" || f.type === "sleep" ? `<label class="time"><span>${f.type === "wake" ? "Встати до" : "Заснути до"}</span><span class="tbox"><input type="time" id="f-time" value="${f.goal}"></span></label><p class="hint">Відмічається само, коли вкажеш час у блоці «Ранок».</p>` : ""}
    <p class="q">Дні</p><div class="seg days">${WD.map((n, i) => `<button type="button" data-act="fday" data-v="${i + 1}" aria-pressed="${f.days.includes(i + 1)}">${n}</button>`).join("")}</div>
    <p class="q">Іконка</p><div class="icons">${ICONS.map((x) => `<button type="button" data-act="f" data-k="icon" data-v="${x}" aria-pressed="${f.icon === x}" aria-label="Іконка ${x}">${icon(x)}</button>`).join("")}<input id="f-icon" aria-label="Своя іконка" placeholder="або свій смайлик" value="${ICONS.includes(f.icon) ? "" : esc(f.icon)}"></div>
    <p class="q">Колір</p><div class="colors">${COLORS.map((x, i) => `<button type="button" style="--c:${x}" data-act="f" data-k="color" data-v="${x}" aria-pressed="${f.color === x}" aria-label="Колір ${i + 1}"></button>`).join("")}</div>
    ${btn("fsave", "Зберегти", "btn")}${btn("close", "Скасувати", "link")}
    ${f.id ? `<div class="danger">${find(f.id).hidden ? "" : btn("hide", "Сховати", "link")}${btn("askdel", "Видалити з історією", "link red")}</div>` : ""}`);
}
function readForm() {
  draft.name = $("#f-name").value.trim();
  const t = $("#f-time"), own = $("#f-icon").value.trim();
  if (t && t.value) draft.goal = t.value;
  if (own && !ICON[own]) draft.icon = [...new Intl.Segmenter().segment(own)][0].segment;   // лише один символ
}

/* ---------- ТАЙМЕР: зберігає час старту, тому працює і з закритим додатком ---------- */
const passed = () => Math.max(0, (Date.now() - S.timer.start) / 60000);
function startTimer(id, n) {
  S.timer = { id, start: Date.now(), target: n, date: today(), asked: false };
  check(save()); sheet.close(); render();
}
function renderTimer() {
  const box = $("#timer"), h = S.timer && find(S.timer.id);
  box.hidden = !h;
  if (!h) return;
  const left = S.timer.target * 60 - Math.floor(passed() * 60), a = Math.abs(left);
  box.classList.toggle("over", left <= 0);
  box.innerHTML = `<span class="ico" style="--c:${h.color}">${icon(h.icon)}</span><span class="txt"><b>${left > 0 ? "" : "+"}${pad(Math.floor(a / 60))}:${pad(a % 60)}</b><small>${esc(h.name)}, ціль ${S.timer.target} хв</small></span><button class="btn" data-act="finish">Завершити</button>`;
  if (left <= 0 && !S.timer.asked && !sheet.open) { S.timer.asked = true; save(); finishSheet(); }
}
setInterval(() => {
  if (S.timer) {
    // Під час відліку міняємо лише цифри
    const b = $("#timer b"), left = S.timer.target * 60 - Math.floor(passed() * 60);
    if (b && left > 0) b.textContent = `${pad(Math.floor(left / 60))}:${pad(left % 60)}`;
    else if (b && S.timer.asked) b.textContent = `+${pad(Math.floor(-left / 60))}:${pad(-left % 60)}`;
    else renderTimer();
  }
}, 1000);
function finishSheet() {
  const h = find(S.timer.id), { target } = S.timer, e = Math.min(240, Math.floor(passed())), done = passed() >= target;
  if (h.type !== "time") {
    return openSheet(`<h2>${esc(h.name)}</h2><p>Зробив?</p>${btn("log", "Так, відмітити", "btn", 'data-n="1"')}${btn("close", "Ще роблю")}${btn("drop", "Не записувати", "link red")}`);
  }
  const next = [30, 60, 90, 120].find((n) => n > Math.max(target, e)) || Math.max(target, e) + 30;
  openSheet(`<h2>${done ? `${target} хвилин є!` : "Завершити раніше?"}</h2>
    <p>${done ? `Найважче, почати, вже позаду. Дотягнеш до ${next}?` : `Минуло ${e} з ${target} хв.`}</p>
    ${done ? btn("more", `Далі до ${next} хв`, "btn", `data-n="${next}"`) : btn("close", "Продовжити", "btn")}
    ${e ? btn("log", `Записати ${fmt(e)}`, "btn soft", `data-n="${e}"`) : ""}
    ${e > target + 1 ? btn("log", `Записати лише ${fmt(target)}`, "btn soft", `data-n="${target}"`) : ""}
    ${btn("drop", "Не записувати", "link red")}`);
}
/* «Не можу почати»: пропонує першу незроблену справу за порядком у списку */
let skip = 0;
function stuckSheet() {
  if (S.timer) return finishSheet();
  const t = today(), left = S.habits.filter((h) => !h.solo && isPlanned(h, t) && !filled(h, t) && (h.type === "time" || h.type === "check"));
  left.sort((a, b) => (b.type === "time") - (a.type === "time"));   // спершу навчання
  if (!left.length) return openSheet(`<h2>Усе розпочато</h2><p>На сьогодні не лишилося справ, які чекають старту. Можеш відпочити.</p>${btn("close", "Добре", "btn")}`);
  const h = left[skip % left.length];
  openSheet(`<span class="ico bigico" style="--c:${h.color}">${icon(h.icon)}</span><h2>${esc(h.name)}, лише 10 хвилин</h2>
    <p>Встань, поклади телефон екраном униз і відкрий потрібне. Після 10 хвилин можеш зупинитися.</p>
    ${btn("run", "Почати 10 хвилин", "btn", `data-id="${h.id}" data-n="10"`)}
    ${left.length > 1 ? btn("other", "Інша справа") : ""}${btn("close", "Не зараз", "link")}`);
}

/* ---------- що робить кожна кнопка ---------- */
function mark(h, value) {
  const before = minutes(h, date), wasLit = dayStatus(date) === "done", lvl = Math.floor(habitStreak(h).now / LEVEL);
  check(setDone(h, date, value));
  refreshDay();
  if (h.solo) $(`[data-solo="${h.id}"]`).closest(".solo").outerHTML = soloCard(h);
  const now = habitStreak(h).now;
  if (Math.floor(now / LEVEL) > lvl) toast(`${h.name}: новий рівень вогника!`);
  else if (!wasLit && dayStatus(date) === "done") {
    toast("Вогник дня горить!");
    $(".day-flame").classList.add("pop");
  } else if (!value && before) toast("Відмітку знято", "Повернути", () => { setDone(h, date, before); render(); });
}
/* Перетягування: рядок їде за пальцем і міняється місцем із сусідом, коли пройде його середину */
function saveOrder(ul) {
  const ids = [...ul.children].map((li) => li.dataset.id), slots = S.habits.map((h, i) => ids.includes(h.id) ? i : -1).filter((i) => i >= 0);
  const sorted = ids.map(find);
  slots.forEach((slot, i) => { S.habits[slot] = sorted[i]; });
  check(save());
}
$("#main").addEventListener("pointerdown", (e) => {
  const grip = e.target.closest(".grip");
  if (!grip || e.button) return;
  e.preventDefault();
  const li = grip.closest("li"), ul = li.parentElement;
  let y = e.clientY, frame;
  const offset = y - li.getBoundingClientRect().top;
  li.classList.add("drag");
  const place = () => {
    li.style.transform = "";
    const top = y - offset, mid = top + li.offsetHeight / 2, box = (x) => { const r = x.getBoundingClientRect(); return r.top + r.height / 2; };
    while (li.previousElementSibling && mid < box(li.previousElementSibling)) ul.insertBefore(li, li.previousElementSibling);
    while (li.nextElementSibling && mid > box(li.nextElementSibling)) ul.insertBefore(li.nextElementSibling, li);
    li.style.transform = `translateY(${top - li.getBoundingClientRect().top}px)`;
  };
  const tick = () => {   // біля краю екрана список прокручується сам
    const low = $("#bottom").getBoundingClientRect().top - 40, step = y < 110 ? -7 : y > low ? 7 : 0;
    if (step) { scrollBy(0, step); place(); }
    frame = requestAnimationFrame(tick);
  };
  const move = (ev) => { if (ev.pointerId === e.pointerId) { y = ev.clientY; place(); } };
  const end = (ev) => {
    if (ev.pointerId !== e.pointerId) return;
    cancelAnimationFrame(frame);
    removeEventListener("pointermove", move); removeEventListener("pointerup", end); removeEventListener("pointercancel", end);
    li.classList.remove("drag"); li.style.transform = "";
    saveOrder(ul);
  };
  addEventListener("pointermove", move); addEventListener("pointerup", end); addEventListener("pointercancel", end);
  tick();
});
$("#main").addEventListener("keydown", (e) => {
  const grip = e.target.closest(".grip"), step = { ArrowUp: "previousElementSibling", ArrowDown: "nextElementSibling" }[e.key];
  if (!grip || !step) return;
  e.preventDefault();
  const li = grip.closest("li"), other = li[step];
  if (!other) return;
  if (e.key === "ArrowUp") other.before(li); else other.after(li);
  saveOrder(li.parentElement); grip.focus();
});
const ACTIONS = {
  tab: (b) => { if (b.dataset.id === "day") date = today(); if (b.dataset.id === "month") month = today().slice(0, 7); go(b.dataset.id); },
  day: (b) => { date = b.dataset.id; go("day"); },
  now: () => { date = today(); month = date.slice(0, 7); go(view); },
  move: (b) => {
    const n = +b.dataset.n;
    if (view === "day") date = addDays(date, n);
    else { const [y, m] = month.split("-").map(Number); month = toKey(new Date(y, m - 1 + n, 1, 12)).slice(0, 7); }
    go(view);
  },
  mark: (b) => {
    const h = find(b.dataset.id), v = minutes(h, date), goal = (planOn(h, date) || lastPlan(h)).goal;
    mark(h, h.type === "check" ? (v ? 0 : 1) : v < goal / 2 ? goal / 2 : v < goal ? goal : 0);
  },
  habit: (b) => minutesSheet(find(b.dataset.id)),
  plus: (b) => { const h = find(b.dataset.id); mark(h, Math.min(960, Math.max(0, minutes(h, date) + +b.dataset.n))); minutesSheet(h); },
  choose: (b) => {
    const { field, v } = b.dataset, on = b.getAttribute("aria-pressed") === "true";
    check(setDay(date, field, on ? null : v));
    for (const x of b.parentElement.children) x.setAttribute("aria-pressed", String(!on && x === b));
    if (field === "first") { refreshDay(); if (v === "phone" && !on) toast("Мінус 1 вогник. Завтра телефон лишай подалі"); }
  },
  rescue: () => { check(rescue()); render(); toast("Вогники знову горять"); },
  theme: (b) => { S.theme = b.dataset.v; check(save()); applyTheme(); render(); },
  close: () => sheet.close(),
  stuck: () => { skip = 0; stuckSheet(); },
  other: () => { skip++; stuckSheet(); },
  run: (b) => startTimer(b.dataset.id, +b.dataset.n),
  finish: () => finishSheet(),
  more: (b) => { S.timer.target = +b.dataset.n; S.timer.asked = false; save(); sheet.close(); renderTimer(); },
  drop: () => { S.timer = null; save(); sheet.close(); render(); },
  log: (b) => {
    const h = find(S.timer.id), n = +b.dataset.n;
    date = S.timer.date; view = "day"; S.timer = null;
    sheet.close(); render();
    mark(h, h.type === "time" ? minutes(h, date) + n : 1);
  },
  add: () => { draft = { name: "", icon: "star", color: COLORS[S.habits.length % COLORS.length], type: "time", goal: 60, days: [...ALL] }; habitForm(); },
  edit: (b) => { const h = find(b.dataset.id), p = lastPlan(h); draft = { id: h.id, name: h.name, icon: h.icon, color: h.color, type: h.type, solo: h.solo, goal: p.goal, days: [...(h.hidden ? h.oldDays : p.days)] }; habitForm(); },
  f: (b) => {
    readForm();
    const { k, v } = b.dataset;
    draft[k] = k === "goal" ? +v : v;
    if (k === "type") draft.goal = { time: 60, check: 1, wake: "08:00", sleep: "00:00" }[v];
    const y = sheet.scrollTop; habitForm(); sheet.scrollTop = y;
  },
  fday: (b) => {
    const n = +b.dataset.v, on = draft.days.includes(n);
    draft.days = on ? draft.days.filter((x) => x !== n) : [...draft.days, n].sort();
    b.setAttribute("aria-pressed", String(!on));
  },
  fsave: () => {
    readForm();
    if (!draft.name) return $("#f-name").focus();
    if (!draft.days.length) return toast("Вибери хоча б один день");
    const { id, name, icon, color, type, goal, days } = draft;
    if (id) {
      const h = find(id), p = lastPlan(h);
      Object.assign(h, { name, icon, color });
      if (h.hidden) { h.oldDays = days; p.goal = goal; }
      else if (p.goal !== goal || p.days.join() !== days.join()) setPlan(h, goal, days);
    } else S.habits.push({ id: `h${Date.now()}`, name, icon, color, type, hidden: false, plans: [{ from: today(), goal, days }] });
    check(save()); sheet.close(); render();
  },
  hide: () => { const h = find(draft.id), p = lastPlan(h); h.oldDays = p.days; h.hidden = true; setPlan(h, p.goal, []); if (S.timer?.id === h.id) S.timer = null; check(save()); sheet.close(); render(); },
  unhide: (b) => { const h = find(b.dataset.id); h.hidden = false; setPlan(h, lastPlan(h).goal, h.oldDays); check(save()); render(); },
  askdel: () => openSheet(`<h2>Видалити «${esc(find(draft.id).name)}»?</h2><p>Зникнуть і всі відмітки цієї справи. Повернути їх не вийде. Якщо просто не хочеш її бачити, краще сховай.</p>${btn("close", "Залишити", "btn")}${btn("del", "Видалити назавжди", "link red")}`),
  del: () => {
    S.habits = S.habits.filter((h) => h.id !== draft.id);
    for (const d of Object.values(S.days)) if (d.done) delete d.done[draft.id];
    if (S.timer?.id === draft.id) S.timer = null;
    check(save()); sheet.close(); render();
  },
};
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]");
  if (b && !b.disabled) ACTIONS[b.dataset.act](b);
});
/* Поля вводу зберігаються одразу, поки пишеш */
$("#main").addEventListener("input", (e) => {
  const el = e.target, f = el.dataset.field;
  if (el.dataset.solo) {
    const h = find(el.dataset.solo), card = el.closest(".solo");
    check(setDone(h, date, +el.value));
    const fresh = document.createElement("div");
    fresh.innerHTML = soloCard(h);   // оновлюємо шкалу й вогник, а список часу не чіпаємо
    for (const s of [".bar", ".fl"]) $(s, card).replaceWith($(s, fresh));
    return;
  }
  if (!f) return;
  check(setDay(date, f, f === "insta" ? (el.value === "" ? null : +el.value) : el.value));
  if (el.type === "time") { el.parentElement.classList.toggle("none", !el.value); refreshDay(); }
});

/* Новий день настав, поки додаток був згорнутий */
function wakeUp() {
  if (document.hidden) return;
  const t = today();
  if (t !== lastToday) { if (date === lastToday) date = t; if (month === lastToday.slice(0, 7)) month = t.slice(0, 7); lastToday = t; render(); }
  else renderTimer();
}
document.addEventListener("visibilitychange", wakeUp);
setInterval(wakeUp, 60000);
/* Та сама сторінка відкрита у двох вкладках */
addEventListener("storage", (e) => { if (e.key === KEY) { S = load(); applyTheme(); render(); } });

save();   // одразу фіксуємо стартовий набір або перехід на нову версію
render();
navigator.storage?.persist?.();   // просимо браузер не чистити наші дані

/* Робота без інтернету й оновлення. На localhost вимкнено, щоб бачити свіжий код (для перевірки: ?sw) */
if ("serviceWorker" in navigator && (location.hostname !== "localhost" || location.search === "?sw")) {
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (had) location.reload(); });
  navigator.serviceWorker.register("./service-worker.js").then((reg) => {
    const offer = (w) => toast("Є нова версія додатка", "Оновити", () => w.postMessage("update"));
    if (reg.waiting && had) offer(reg.waiting);
    reg.addEventListener("updatefound", () => {
      const w = reg.installing;
      w.addEventListener("statechange", () => { if (w.state === "installed" && had) offer(w); });
    });
    document.addEventListener("visibilitychange", () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});   // без нього додаток працює, але потребує інтернету
}
