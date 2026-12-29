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
const flame = (n, cls = "") => `<svg class="flame ${cls} ${n ? `lvl${Math.min(5, Math.floor(n / LEVEL))}` : "off"}" viewBox="50 50 412 412" aria-hidden="true">
  <path class="f1" d="M290 62C292 146 394 192 396 306C397 390 334 448 256 448C178 448 115 390 116 308C117 252 144 214 172 172C174 204 184 224 204 236C200 164 236 102 290 62Z"/>
  <path class="f3" d="M240 196C246 262 340 284 338 362C337 416 300 448 256 448C206 448 168 414 170 360C172 298 232 274 240 196Z"/>
  <path class="f2" d="M264 312C266 350 304 364 303 402C302 432 282 448 256 448C228 448 208 430 209 402C210 366 258 356 264 312Z"/></svg>`;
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
  renderTabs();
  ({ day: renderDay, month: renderMonth, progress: renderProgress, habits: renderHabits })[view]();
  renderTimer();
}
function go(v) { view = v; render(); scrollTo(0, 0); }
const header = (title, sub, right = "") => {
  $("#header").innerHTML = `<div class="wrap"><div><h1>${title}</h1><p>${sub}</p></div>${right}</div>`;
};

/* НИЖНЯ ПАНЕЛЬ. Бульбашка (.lens) стоїть під вибраною вкладкою, її можна тягнути пальцем.
   Щоб рух був плавним, міняємо лише transform і opacity: їх малює відеочип, без перемальовування сторінки.
   Кожна вкладка має дві копії: сіру і яскраву (.hi). Що ближче бульбашка, то видніша яскрава. */
const bar = $("#tabs");
const face = (d, name) => `${svg(d)}<span>${name}</span>`;
bar.innerHTML = `<i class="lens"><i></i></i>${TABS.map(([id, name, d]) => `<button data-act="tab" data-id="${id}"><span class="face">${face(d, name)}</span><span class="face hi" aria-hidden="true">${face(d, name)}</span></button>`).join("")}`;
const tabButtons = [...bar.querySelectorAll("button")], bright = [...bar.querySelectorAll(".hi")];
const lens = $(".lens", bar), glass = $(".lens i", bar);
const viewIndex = () => TABS.findIndex(([id]) => id === view);
let cell = 0, lensX = 0, grow = 0, stretch = 0;   // ширина вкладки, місце бульбашки, збільшення і розтяг від 0 до 1
function paintLens() {
  lens.style.transform = `translate3d(${lensX.toFixed(2)}px,0,0) scale(${(1 + grow * 0.1 + stretch * 0.2).toFixed(4)},${(1 + grow * 0.1 - stretch * 0.1).toFixed(4)})`;
  glass.style.opacity = grow.toFixed(3);
  bright.forEach((b, i) => { b.style.opacity = Math.max(0, 1 - Math.abs(lensX / cell - i)).toFixed(3); });
}
function restLens(i) { lensX = i * cell; grow = stretch = 0; paintLens(); }   // стати під вкладку: доїжджає анімація зі style.css
function renderTabs() {
  tabButtons.forEach((b, n) => n === viewIndex() ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
  if (bar.classList.contains("held")) return;
  cell = lens.offsetWidth;
  restLens(viewIndex());
}
bar.addEventListener("touchstart", (e) => e.preventDefault(), { passive: false });   // щоб iPhone не вмикав лупу й виділення
bar.addEventListener("pointerdown", (e) => {
  if (e.button || bar.classList.contains("held")) return;
  const left = bar.getBoundingClientRect().left + 5, x0 = e.clientX, max = cell * (TABS.length - 1);
  let index = 0, moved = false, target = 0, frame, prev = performance.now();
  lensX = new DOMMatrix(getComputedStyle(lens).transform).m41;   // підхоплюємо там, де вона зараз, навіть посеред руху
  const aim = (clientX) => {
    const raw = clientX - left - cell / 2, x = Math.max(0, Math.min(max, raw));
    target = x + Math.max(-6, Math.min(6, (raw - x) / 8));         // за краєм трохи пружинить
    const i = Math.round(x / cell);
    if (i !== index) { index = i; if (moved) navigator.vibrate?.(8); }
  };
  /* Один раз на кадр підтягуємо бульбашку до пальця. ease: яку частку шляху пройти за цей кадр */
  const tick = (now) => {
    const dt = Math.max(1, Math.min(34, now - prev)), ease = (ms) => 1 - Math.exp(-dt / ms), before = lensX;
    prev = now;
    lensX += (target - lensX) * ease(30);
    grow += (1 - grow) * ease(70);
    stretch += (Math.min(1, Math.abs(lensX - before) / dt / 1.4) - stretch) * ease(80);
    paintLens();
    frame = requestAnimationFrame(tick);
  };
  const move = (ev) => {
    if (ev.pointerId !== e.pointerId) return;
    if (Math.abs(ev.clientX - x0) > 6) moved = true;
    if (moved) aim(ev.clientX);
  };
  const end = (ev) => {
    if (ev.pointerId !== e.pointerId) return;
    cancelAnimationFrame(frame);
    for (const [name, f] of [["pointermove", move], ["pointerup", end], ["pointercancel", end], ["lostpointercapture", end]]) bar.removeEventListener(name, f);
    bar.classList.remove("held");
    if (ev.type !== "pointerup" || (moved && index === viewIndex())) return restLens(viewIndex());
    restLens(index);
    requestAnimationFrame(() => setTimeout(() => ACTIONS.tab(tabButtons[index])));   // спершу бульбашка рушає, потім малюється екран
  };
  aim(x0);
  bar.classList.add("held");
  frame = requestAnimationFrame(tick);
  for (const [name, f] of [["pointermove", move], ["pointerup", end], ["pointercancel", end], ["lostpointercapture", end]]) bar.addEventListener(name, f);
  bar.setPointerCapture(e.pointerId);
});
addEventListener("resize", renderTabs);

/* ---------- ДЕНЬ ---------- */
function dayHeader() {
  const t = today();
  const title = date === t ? "Сьогодні" : date === addDays(t, -1) ? "Вчора" : date === addDays(t, 1) ? "Завтра" : WD_FULL[weekday(date) - 1];
  const { total, lit } = dayScore(date), s = dayStreak().now;
  const count = date < S.startedAt ? "до початку" : total ? `${lit} з ${total} ${plural(total, "справи", "справ", "справ")}` : "вільний день";
  const when = `${title === WD_FULL[weekday(date) - 1] ? "" : `${WD[weekday(date) - 1]}, `}${dayMonth(date)}`;
  header(`<button class="pickday" data-act="cal" aria-label="${title}, ${when}. Відкрити календар">${title}${svg('<path d="M7 10l5 5 5-5"/>')}</button>`, `${when} · ${count}`, `<button class="day-flame" data-act="tab" data-id="progress" aria-label="Серія днів: ${s}">${flame(s, dayStatus(t) === "done" ? "" : "wait")}<b>${s}</b></button>`);
}
/* Три тижні поруч: минулий, поточний, наступний. Видно середній, решта чекають на свайп */
function weekStrip() {
  const one = (shift) => {
    const start = addDays(monday(date), shift * 7);
    return `<div class="wk" ${shift ? "inert" : ""}>${ALL.map((n) => {
      const k = addDays(start, n - 1), { total, lit } = dayScore(k), part = total ? lit / total : 0;
      return `<button data-act="day" data-id="${k}" class="${dayStatus(k) === "done" ? "lit" : ""} ${k === today() ? "today" : ""}" ${k === date ? 'aria-current="date"' : ""} aria-label="${WD_FULL[n - 1]}, ${dayMonth(k)}">
        <small>${WD[n - 1]}</small><span style="--p:${part * 100}%"><i>${toDate(k).getDate()}</i></span></button>`;
    }).join("")}</div>`;
  };
  return `<div class="track3">${[-1, 0, 1].map(one).join("")}</div>`;
}
/* Свайп: три панелі поруч їдуть за пальцем. Далі чверті ширини або швидким рухом перегортається.
   Так гортаються і тижні, і місяці в календарі. step: -1 назад, 1 вперед */
let swiped = false;
function swipe(e, box, onStep) {
  if (!box || e.button) return;
  const track = $(".track3", box), width = box.offsetWidth, x0 = e.clientX, t0 = e.timeStamp;
  let dx = 0;
  swiped = false;
  const move = (ev) => {
    if (ev.pointerId !== e.pointerId) return;
    dx = ev.clientX - x0;
    if (Math.abs(dx) > 8) swiped = true;      // це вже свайп, а не дотик до дня
    if (swiped) track.style.transform = `translateX(${dx - width}px)`;
  };
  const end = (ev) => {
    if (ev.pointerId !== e.pointerId) return;
    removeEventListener("pointermove", move); removeEventListener("pointerup", end); removeEventListener("pointercancel", end);
    if (!swiped) return;
    const fast = Math.abs(dx) / Math.max(1, ev.timeStamp - t0) > 0.4;
    const step = ev.type === "pointerup" && (Math.abs(dx) > width / 4 || (fast && Math.abs(dx) > 24)) ? -Math.sign(dx) : 0;
    track.style.transition = "transform .22s ease-out";
    track.style.transform = `translateX(${-width * (1 + step)}px)`;
    setTimeout(() => {
      swiped = false;
      if (!track.isConnected) return;
      if (step) onStep(step); else track.removeAttribute("style");
    }, 230);
  };
  addEventListener("pointermove", move); addEventListener("pointerup", end); addEventListener("pointercancel", end);
}
$("#main").addEventListener("pointerdown", (e) => swipe(e, e.target.closest("#week"), (step) => { date = addDays(date, step * 7); render(); }));

/* КАЛЕНДАР: відкривається дотиком до назви дня в шапці */
const addMonths = (ym, n) => { const [y, m] = ym.split("-").map(Number); return toKey(new Date(y, m - 1 + n, 1, 12)).slice(0, 7); };
const monthName = (ym) => { const [y, m] = ym.split("-").map(Number); return `${MONTHS[m - 1]} ${y}`; };
let calMonth = month;
function calendarSheet() {
  const page = (shift) => {
    const ym = addMonths(calMonth, shift), first = monday(`${ym}-01`);
    return `<div class="wk" ${shift ? "inert" : ""}>${Array.from({ length: 42 }, (_, i) => {
      const k = addDays(first, i);
      return k.slice(0, 7) !== ym ? "<span></span>" : `<button type="button" data-act="calday" data-id="${k}" class="${k === today() ? "today" : ""}" ${k === date ? 'aria-current="date"' : ""} aria-label="${WD_FULL[weekday(k) - 1]}, ${dayMonth(k)}">${toDate(k).getDate()}</button>`;
    }).join("")}</div>`;
  };
  openSheet(`<div class="chdr"><h2>${monthName(calMonth)}</h2><button type="button" data-act="calmove" data-n="-1" aria-label="Попередній місяць">${ARROW_L}</button><button type="button" data-act="calmove" data-n="1" aria-label="Наступний місяць">${ARROW_R}</button></div>
    <div class="wdays">${WD.map((n) => `<small>${n}</small>`).join("")}</div>
    <div id="cal"><div class="track3">${[-1, 0, 1].map(page).join("")}</div></div>
    ${btn("calnow", "До сьогодні", "btn soft")}`);
}
$("#sheet").addEventListener("pointerdown", (e) => swipe(e, e.target.closest("#cal"), (step) => { calMonth = addMonths(calMonth, step); calendarSheet(); }));

const SHEET_ICON = svg('<path d="M7 3.500h7l4 4V20.500H7zM10 12h5M10 16h5"/>');
const TICK = svg('<path d="M5 12.500l4.500 4.500L19 7.500"/>');
const SLOTS = { 2: [[1, "ранок", "sunrise"], [2, "вечір", "moon"]], 3: [[1, "ранок", "sunrise"], [2, "день", "star"], [4, "вечір", "moon"]] };
/* Прозорий системний перемикач поверх квадратика: саме він дає вібрацію на iPhone, звичайна кнопка так не вміє */
const tap = (act, h, label, on, off, extra = "") => `<input type="checkbox" switch data-act="${act}" data-id="${h.id}" ${extra} ${on ? "checked" : ""} ${off ? "disabled" : ""} aria-label="${esc(label)}">`;
const pagesOn = (h) => { const p = guideDay(h, date); return p?.pages.length ? p : null; };   // вправи є не на кожен день
/* Вогники в папці стоять в одну лінію: місце праворуч однакове для всіх, скільки б кнопок не було в рядку */
const controls = (h) => (pagesOn(h) ? 1 : 0) + (h.type === "check" ? Math.max(1, (planOn(h, date) || lastPlan(h)).goal) : 1);
const rows = (hs) => `<ul class="list" style="--side:${Math.max(1, ...hs.filter((h) => !h.solo).map(controls)) * 44}px">${hs.map((h) => h.solo ? `<li class="wide">${soloCard(h)}</li>` : habitRow(h)).join("")}</ul>`;
function habitRow(h) {
  const part = filled(h, date), n = habitStreak(h).now, goal = (planOn(h, date) || lastPlan(h)).goal;
  const auto = h.type === "wake" || h.type === "sleep", future = date > today();
  let note;
  if (h.type === "time") { const m = minutes(h, date); note = m ? `${fmt(m)} з ${fmt(goal)}` : fmt(goal); }
  else if (h.type === "check") note = `${slotsDone(minutes(h, date))} з ${goal}`;
  else { const t = dayOf(date)[h.type]; note = t ? `${h.type === "wake" ? "прокинувся" : "заснув"} о ${t}` : "вкажи час угорі"; }
  const plan = pagesOn(h), name = nameOn(h, date);
  if (plan) note += `, ${GUIDES[h.guide].rename ? plan.sub : plan.name}`;
  const slots = h.type === "check" && goal > 1 ? SLOTS[goal] : null, v = minutes(h, date);
  const body = `<span class="ico">${icon(h.icon)}</span><span class="txt"><b>${esc(name)}</b><small>${note}</small></span>
    <span class="fl" aria-label="Серія: ${n}">${flame(n, part ? "" : "wait")}${n || ""}</span>`;
  return `<li style="--c:${h.color}">
    ${h.type === "time" && !future ? `<button class="open" data-act="habit" data-id="${h.id}">${body}</button>` : plan && h.type !== "time" ? `<button class="open" data-act="guide" data-id="${h.id}">${body}</button>` : `<div class="open">${body}</div>`}
    <span class="side">${plan ? `<button class="pencil" data-act="guide" data-id="${h.id}" aria-label="Вправи: ${esc(name)}">${SHEET_ICON}</button>` : ""}
    ${slots ? slots.map(([bit, part, pic]) => `<span class="box slot" data-fill="${v & bit ? 1 : 0}">${v & bit ? TICK : icon(pic)}${tap("slot", h, `${name}, ${part}`, v & bit, future, `data-bit="${bit}"`)}</span>`).join("") : `<span class="box" data-fill="${part}">${part === 1 ? TICK : ""}${tap("mark", h, `${name}: ${part === 1 ? "зроблено" : part ? "половина" : "не зроблено"}`, part === 1, future || auto)}</span>`}</span></li>`;
}
/* Папки йдуть у порядку, який ти виставив у «Справах» */
function dayList() {
  const all = ordered(), list = all.filter((h) => isPlanned(h, date) || filled(h, date) > 0 || minutes(h, date));
  const extra = all.filter((h) => !h.hidden && !list.includes(h) && planOn(h, date));
  if (!list.length && !extra.length) return `<p class="empty">${date < S.startedAt ? "Тоді ти ще не користувався додатком." : "Справ немає. Додай їх у розділі «Справи»."}</p>`;
  const groups = S.groups.map((g) => [g.name, list.filter((h) => h.group === g.id)]).filter((g) => g[1].length);
  return `${groups.map(([name, hs]) => `<h2 class="sec">${esc(name)}</h2>${rows(hs)}`).join("")}
    ${extra.length && date <= today() ? `<details class="extra"><summary>Не за планом на цей день (${extra.length})</summary>${rows(extra)}</details>` : ""}`;
}
/* Оновлює числа й список, але не чіпає поля вводу, щоб не закрити клавіатуру */
function refreshDay() {
  const open = $("#list .extra")?.open;
  dayHeader();
  $("#week").innerHTML = weekStrip();
  $("#list").innerHTML = dayList();
  if (open && $("#list .extra")) $("#list .extra").open = true;
}
/* Окрема справа (монтаж): не входить у 70% дня, має свою ціль і свій вогник. Дотик відкриває те саме вікно, що й у предметів */
function soloCard(h) {
  const m = minutes(h, date), goal = (planOn(h, date) || lastPlan(h)).goal, n = habitStreak(h).now, off = date > today();
  return `<button class="card solo" style="--c:${h.color}" data-act="habit" data-id="${h.id}" ${off ? "disabled" : ""}><span class="top"><span class="ico">${icon(h.icon)}</span>
      <span class="txt"><b>${esc(h.name)}</b><small>${m ? `${fmt(m)} з ${fmt(goal)}` : `ціль ${fmt(goal)}`}</small></span><span class="fl">${flame(n, filled(h, date) ? "" : "wait")}${n || ""}</span></span>
    <span class="bar"><i style="width:${Math.min(100, (m / goal) * 100)}%"></i></span></button>`;
}
const choice = (field, value, options) => `<div class="seg" role="group">${options.map(([v, name]) =>
  `<button data-act="choose" data-field="${field}" data-v="${v}" aria-pressed="${value === v}">${name}</button>`).join("")}</div>`;
const timeField = (field, label, value) => `<label class="time"><span>${label}</span>
  <span class="tbox ${value ? "" : "none"}"><input type="time" data-field="${field}" value="${value || ""}"></span></label>`;

/* Повідомлення наступного дня: що згасло і чи можна це повернути */
function rescueCard() {
  const lost = lostYesterday(), wait = rescueWait();
  if (!lost.length) return "";
  const names = `<p><b>${lost.map(esc).join(", ")}</b></p>`;
  if (wait) return `<section class="card rescue">${flame(0)}<div><b>Вчора згасло</b>${names}<p>Повторний запал буде доступний через ${wait} ${plural(wait, "день", "дні", "днів")}.</p></div></section>`;
  return `<section class="card rescue">${flame(1)}<div><b>Вчора ти пропустив</b>${names}<p>Можеш запалити все це знову, і серія піде далі. Доступно раз на 7 днів.</p>
    <button class="btn" data-act="rescue">Запалити знову</button></div></section>`;
}
function renderDay() {
  const d = dayOf(date), t = today(), past = date <= t && date >= S.startedAt, future = date > t;
  const lesson = date === t ? dayOf(addDays(t, -1)).fix : "";
  const insta = Array.from({ length: 41 }, (_, i) => i * 15);
  $("#main").innerHTML = `
    <div id="week" class="week"></div>
    ${date === t ? rescueCard() : ""}
    ${lesson ? `<section class="card lesson"><small>Вчора ти вирішив</small><p>${esc(lesson)}</p></section>` : ""}
    ${past || future ? `<section class="card"><h2>Ранок</h2><fieldset ${future ? "disabled" : ""}>
      <div class="times">${timeField("sleep", "Заснув", d.sleep)}${timeField("wake", "Прокинувся", d.wake)}</div>
      <p class="q">Деградував зранку?</p>${choice("first", d.first, [["phone", "Так, взяв телефон"], ["study", "Ні, не брав"]])}<p class="hint">Телефон зранку забирає 1 вогник із загальної серії.</p></fieldset>${future ? `<p class="hint">Заповниш, коли настане цей день.</p>` : ""}</section>` : ""}
    ${date === t ? `<button class="btn start" data-act="stuck">Не можу почати</button>` : ""}
    <div id="list"></div>
    ${past ? `<section class="card"><h2>Вечірній звіт</h2>
      <p class="q">Наскільки продуктивний був день?</p>${choice("mood", d.mood, SCORES.map((n) => [n, n]))}<p class="hint ends"><span>1 зовсім ні</span><span>5 дуже</span></p>
      <label class="field row"><span>Instagram</span><select data-field="insta"><option value="">не вказано</option>
        ${insta.map((m) => `<option value="${m}" ${d.insta === m ? "selected" : ""}>${m ? fmt(m) : "0 хв"}</option>`).join("")}</select></label>
      <label class="field"><span>Фраза дня</span><input data-field="phrase" maxlength="80" value="${esc(d.phrase)}" placeholder="Одним реченням"></label>
      <label class="field"><span>Що пішло не так?</span><textarea data-field="wrong" rows="3" placeholder="Де я помилився і чому">${esc(d.wrong)}</textarea></label>
      <label class="field"><span>Що зміню завтра?</span><textarea data-field="fix" rows="3" placeholder="Одна конкретна дія. Завтра побачиш її вгорі">${esc(d.fix)}</textarea></label></section>` : ""}`;
  refreshDay();
}

/* ---------- МІСЯЦЬ ---------- */
const SCORES = ["1", "2", "3", "4", "5"];
let monthTab = "habits";   // що показує «Місяць»: habits = справи, notes = звіти
const average = (list) => list.reduce((x, y) => x + y, 0) / list.length;
/* Таблиця вечірніх звітів: оцінка, Instagram, що пішло не так і що зміню */
function notesTable(days, t) {
  const line = (name, text) => text?.trim() ? `<span class="nt"><b>${name}</b> ${esc(text.trim())}</span>` : "";
  return `<div class="book notes"><div class="line head"><span class="num">День</span><span class="sc">Оцінка</span><span class="ins">Insta</span><span class="note">Висновки</span></div>
    ${days.map((k) => {
      const d = dayOf(k), text = line("Не так:", d.wrong) + line("Зміню:", d.fix);
      return `<button class="line ${k === t ? "today" : ""} ${weekday(k) === 7 ? "sun" : ""}" data-act="day" data-id="${k}">
        <span class="num"><b>${toDate(k).getDate()}</b><small>${WD[weekday(k) - 1]}</small></span>
        <span class="sc">${d.mood ? `<i class="s${d.mood}">${d.mood}</i>` : "–"}</span>
        <span class="ins">${d.insta === undefined ? "–" : `${Math.floor(d.insta / 60)}:${pad(d.insta % 60)}`}</span>
        <span class="note">${text || "–"}</span></button>`;
    }).join("") || `<p class="empty">Тут з'являться твої вечірні звіти.</p>`}</div>`;
}
function renderMonth() {
  const [y, m] = month.split("-").map(Number), count = new Date(y, m, 0).getDate(), t = today();
  const days = Array.from({ length: count }, (_, i) => `${month}-${pad(i + 1)}`);
  const cols = ordered().filter((h) => days.some((k) => filled(h, k) > 0 || isPlanned(h, k)));
  const used = days.filter((k) => k <= t && k >= S.startedAt);
  const lit = used.filter((k) => dayStatus(k) === "done").length;
  const total = used.reduce((a, k) => a + studied(k), 0);
  header(monthName(month), `${lit} ${plural(lit, "день", "дні", "днів")} з вогником, ${fmt(total)} навчання`,
    `<div class="arrows"><button data-act="move" data-n="-1" aria-label="Попередній місяць">${ARROW_L}</button><button data-act="move" data-n="1" aria-label="Наступний місяць">${ARROW_R}</button></div>`);
  const switcher = `<div class="seg mtabs">${[["habits", "Справи"], ["notes", "Звіти"]].map(([v, n]) => `<button data-act="mtab" data-v="${v}" aria-pressed="${monthTab === v}">${n}</button>`).join("")}</div>`;
  if (monthTab === "notes") {
    const scores = used.map((k) => +dayOf(k).mood).filter(Boolean), insta = used.map((k) => dayOf(k).insta).filter((x) => x !== undefined);
    $("#header p").textContent = scores.length || insta.length ? `у середньому: ${[scores.length ? `оцінка ${average(scores).toFixed(1).replace(".", ",")}` : "", insta.length ? `Instagram ${fmt(Math.round(average(insta)))}` : ""].filter(Boolean).join(", ")}` : "ще немає звітів";
    $("#main").innerHTML = switcher + notesTable(used, t);
    return $(".line.today")?.scrollIntoView({ block: "center" });
  }
  const cell = (h, k) => {
    const s = habitStatus(h, k), part = filled(h, k);
    return `<i class="c ${s === "open" ? "todo" : s} ${part === 0.5 || (!part && minutes(h, k)) ? "half" : ""}" style="--c:${h.color}"></i>`;
  };
  $("#main").innerHTML = `${switcher}<div class="book" style="--n:${cols.length || 1}">
    <div class="line head"><span class="num">День</span><span class="phrase">Фраза дня</span><span class="cells">${cols.map((h) => `<i title="${esc(h.name)}">${icon(h.icon)}</i>`).join("")}</span><span class="end"></span></div>
    ${days.map((k) => `<button class="line ${k === t ? "today" : ""} ${weekday(k) === 7 ? "sun" : ""} ${k < S.startedAt ? "before" : ""}" data-act="day" data-id="${k}" aria-label="${dayMonth(k)}">
      <span class="num"><b>${toDate(k).getDate()}</b><small>${WD[weekday(k) - 1]}</small></span><span class="phrase">${esc(dayOf(k).phrase)}</span>
      <span class="cells">${cols.map((h) => cell(h, k)).join("")}</span><span class="end">${dayStatus(k) === "done" ? flame(1) : ""}</span></button>`).join("")}
    <p class="legend"><span><i class="c done"></i>зроблено</span><span><i class="c done half"></i>половина</span><span><i class="c miss"></i>пропуск</span><span><i class="c saved"></i>врятовано</span><span><i class="c rest"></i>не за планом</span></p></div>`;
  $(".line.today")?.scrollIntoView({ block: "center" });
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
    ${ordered().filter((h) => !h.hidden).map((h) => {
      const s = habitStreak(h), sum = h.type === "time" ? Object.keys(S.days).reduce((a, k) => a + minutes(h, k), 0) : 0;
      return `<section class="card prog"><div class="top"><span class="ico" style="--c:${h.color}">${icon(h.icon)}</span><span class="txt"><b>${esc(h.name)}</b><small>Рекорд ${s.best}${sum ? `, разом ${fmt(sum)}` : ""}</small></span><span class="fl">${flame(s.now)}${s.now}</span></div>
        ${track(s.now, h.color)}<small>${levelText(s.now)}</small></section>`;
    }).join("")}`;
}

/* ---------- СПРАВИ Й НАЛАШТУВАННЯ ---------- */
const daysText = (days) => days.length === 7 ? "щодня" : days.length ? days.map((n) => WD[n - 1]).join(", ") : "без днів";
const grip = (name, cls = "") => `<button class="grip ${cls}" aria-label="Перетягнути: ${esc(name)}. Або стрілки вгору і вниз">${svg('<path d="M5 9h14M5 15h14"/>')}</button>`;
const pencil = (act, id, name) => `<button class="pencil" data-act="${act}" data-id="${id}" aria-label="Змінити: ${esc(name)}">${svg('<path d="M5 19l1-4L16 5l3 3L9 18z"/>')}</button>`;
function renderHabits() {
  header("Справи", "Олівець змінює, ≡ перетягує");
  const hidden = S.habits.filter((h) => h.hidden);
  const row = (h) => `<li style="--c:${h.color}" data-id="${h.id}"><div class="open"><span class="ico">${icon(h.icon)}</span>
      <span class="txt"><b>${esc(h.name)}</b><small>${h.hidden ? "схована" : daysText(lastPlan(h).days)}${h.type === "time" ? `, ${fmt(lastPlan(h).goal)}` : ""}</small></span></div>${pencil("edit", h.id, h.name)}
      ${h.hidden ? `<button class="link" data-act="unhide" data-id="${h.id}">Повернути</button>`
        : grip(h.name)}</li>`;
  $("#main").innerHTML = `<div class="two">${btn("add", "Додати справу", "btn")}${btn("gadd", "Нова папка")}</div>
    <div id="groups">${S.groups.map((g) => `<section data-id="${g.id}"><div class="ghead"><h2>${esc(g.name)}</h2>${pencil("gedit", g.id, g.name)}${grip(`папку ${g.name}`, "ggrip")}</div>
      <ul class="list sortable">${S.habits.filter((h) => h.group === g.id && !h.hidden).map(row).join("")}</ul></section>`).join("")}</div>
    ${hidden.length ? `<h2 class="sec">Сховані</h2><ul class="list">${hidden.map(row).join("")}</ul>` : ""}
    <section class="card"><h2>Тема</h2><div class="seg">${[["auto", "Як на телефоні"], ["light", "Світла"], ["dark", "Темна"]].map(([v, n]) =>
      `<button data-act="theme" data-v="${v}" aria-pressed="${S.theme === v}">${n}</button>`).join("")}</div></section>
    <p class="empty">Записи зберігаються лише на цьому пристрої. Якщо видалити додаток, вони зникнуть.</p>`;
}

/* ---------- вікно знизу ---------- */
const sheet = $("#sheet");
function openSheet(html) { sheet.innerHTML = `<div class="in" tabindex="-1" autofocus>${html}</div>`; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; }
sheet.addEventListener("click", (e) => { if (e.target === sheet) sheet.close(); });
const btn = (act, text, cls = "btn soft", extra = "") => `<button type="button" class="${cls}" data-act="${act}" ${extra}>${text}</button>`;
const find = (id) => S.habits.find((h) => h.id === id);

const STEPS = Array.from({ length: 24 }, (_, i) => (i + 1) * 5), CELL = 64;   // 5, 10 … 120 хв; ширина одного числа
let amount = 30;
function minutesSheet(h) {
  const m = minutes(h, date), id = `data-id="${h.id}"`;
  openSheet(`<h2>${esc(h.name)}</h2><p class="mins">${fmt(m)}</p>
    <p class="q">Гортай і вибери, скільки хвилин</p>
    <div class="wheel" aria-label="Хвилини">${STEPS.map((n) => `<button type="button" data-act="amount" data-n="${n}">${n}</button>`).join("")}</div>
    <div class="two">${btn("plus", "", "btn soft", `${id} data-n="-1" ${m ? "" : "disabled"}`)}${btn("plus", "", "btn", `${id} data-n="1"`)}</div>
    ${date === today() && !S.timer ? btn("timer", "Увімкнути таймер", "btn soft", id) : ""}${btn("close", "Готово", "link")}`);
  const wheel = $(".wheel", sheet);
  wheel.scrollLeft = STEPS.indexOf(amount) * CELL;
  wheel.onscroll = () => { amount = STEPS[Math.min(STEPS.length - 1, Math.max(0, Math.round(wheel.scrollLeft / CELL)))]; showAmount(); };
  showAmount();
}
/* Підсвічує вибране число й пише його на кнопках */
function showAmount() {
  for (const b of sheet.querySelectorAll(".wheel button")) b.setAttribute("aria-pressed", String(+b.dataset.n === amount));
  for (const b of sheet.querySelectorAll("[data-act=plus]")) b.textContent = `${b.dataset.n > 0 ? "Додати" : "Відняти"} ${fmt(amount)}`;
}

/* Вправи з PDF на вибраний день. key: інший день (A, B, C), якщо хочеш поміняти */
function guideSheet(h, key) {
  const g = GUIDES[h.guide], planned = g.week[weekday(date) - 1], now = key || planned, day = g.days[now];
  const keys = Object.keys(g.days).filter((k) => g.days[k].pages.length), can = date <= today() && h.type === "check" && !filled(h, date) && (planOn(h, date) || lastPlan(h)).goal === 1;
  openSheet(`<div class="ghd"><div><h2>${esc(day.name)}</h2><small>${WD_FULL[weekday(date) - 1]}${day.sub ? `, ${day.sub}` : ""}</small></div>${btn("close", "Закрити", "link")}</div>
    <div class="seg">${keys.map((k) => `<button type="button" data-act="gday" data-id="${h.id}" data-v="${k}" aria-pressed="${k === now}">${esc(g.rename ? g.days[k].name : "День")} ${k}</button>`).join("")}</div>
    ${now === planned ? "" : `<p class="hint">За планом сьогодні інше: ${esc(g.days[planned].name)}.</p>`}
    ${day.pages.map((src, i) => `<img class="page" src="${src}" alt="Вправи, сторінка ${i + 1}">`).join("")}
    ${can ? btn("gdone", "Зробив", "btn", `data-id="${h.id}"`) : ""}${h.type === "time" && date === today() && !S.timer ? btn("timer", "Увімкнути таймер", "btn", `data-id="${h.id}"`) : ""}`);
}

/* Форма справи. draft: чернетка, поки не натиснуто «Зберегти» */
let draft = null;
function habitForm() {
  const f = draft;
  openSheet(`<h2>${f.id ? "Змінити справу" : "Нова справа"}</h2>
    <label class="field"><span>Назва</span><input id="f-name" maxlength="40" value="${esc(f.name)}" placeholder="Наприклад, Читання"></label>
    ${f.id ? "" : `<p class="q">Як відмічати</p><div class="seg">${Object.entries(TYPES).map(([v, n]) => `<button type="button" data-act="f" data-k="type" data-v="${v}" aria-pressed="${f.type === v}">${n}</button>`).join("")}</div>`}
    ${f.type === "time" ? `<p class="q">Ціль на день</p><div class="seg">${[30, 45, 60, 90, 120].map((n) => `<button type="button" data-act="f" data-k="goal" data-v="${n}" aria-pressed="${f.goal === n}">${n}</button>`).join("")}</div><p class="hint">У хвилинах.</p>
      <p class="q">Коли горить вогник</p><div class="seg">${[["", `Від ${f.goal / 2} хв`], ["1", `Лише за ${f.goal} хв`]].map(([v, n]) => `<button type="button" data-act="f" data-k="full" data-v="${v}" aria-pressed="${!!f.full === !!v}">${n}</button>`).join("")}</div>` : ""}
    ${f.type === "check" ? `<p class="q">Скільки разів на день</p><div class="seg">${[[1, "Один"], [2, "Рано й увечері"], [3, "Тричі"]].map(([v, n]) => `<button type="button" data-act="f" data-k="goal" data-v="${v}" aria-pressed="${f.goal === v}">${n}</button>`).join("")}</div>${f.goal > 1 ? `<p class="hint">Вогник загориться, лише коли відмітиш усе.</p>` : ""}` : ""}
    ${f.type === "wake" || f.type === "sleep" ? `<label class="time"><span>${f.type === "wake" ? "Встати до" : "Заснути до"}</span><span class="tbox"><input type="time" id="f-time" value="${f.goal}"></span></label><p class="hint">Відмічається само, коли вкажеш час у блоці «Ранок».</p>` : ""}
    <label class="field row"><span>Папка</span><select id="f-group">${S.groups.map((g) => `<option value="${g.id}" ${g.id === f.group ? "selected" : ""}>${esc(g.name)}</option>`).join("")}</select></label>
    ${f.type === "time" || f.type === "check" ? `<label class="field row"><span>Вправи з PDF</span><select id="f-guide"><option value="">немає</option>${Object.entries(GUIDES).map(([v, g]) => `<option value="${v}" ${v === f.guide ? "selected" : ""}>${esc(g.title)}</option>`).join("")}</select></label>` : ""}
    <p class="q">Дні</p><div class="seg days">${WD.map((n, i) => `<button type="button" data-act="fday" data-v="${i + 1}" aria-pressed="${f.days.includes(i + 1)}">${n}</button>`).join("")}</div>
    <p class="q">Іконка</p><div class="icons">${ICONS.map((x) => `<button type="button" data-act="f" data-k="icon" data-v="${x}" aria-pressed="${f.icon === x}" aria-label="Іконка ${x}">${icon(x)}</button>`).join("")}<input id="f-icon" aria-label="Своя іконка" placeholder="або свій смайлик" value="${ICONS.includes(f.icon) ? "" : esc(f.icon)}"></div>
    <p class="q">Колір</p><div class="colors">${COLORS.map((x, i) => `<button type="button" style="--c:${x}" data-act="f" data-k="color" data-v="${x}" aria-pressed="${f.color === x}" aria-label="Колір ${i + 1}"></button>`).join("")}</div>
    ${btn("fsave", "Зберегти", "btn")}${btn("close", "Скасувати", "link")}
    ${f.id ? `<div class="danger">${find(f.id).hidden ? "" : btn("hide", "Сховати", "link")}${btn("askdel", "Видалити з історією", "link red")}</div>` : ""}`);
}
function readForm() {
  draft.name = $("#f-name").value.trim();
  draft.group = $("#f-group").value;
  draft.guide = $("#f-guide")?.value || "";
  const t = $("#f-time"), own = $("#f-icon").value.trim();
  if (t && t.value) draft.goal = t.value;
  if (own && !ICON[own]) draft.icon = [...new Intl.Segmenter().segment(own)][0].segment;   // лише один символ
}

/* ---------- ТАЙМЕР: зберігає час старту, тому працює і з закритим додатком ---------- */
const passed = () => Math.max(0, (Date.now() - S.timer.start) / 60000);
function startTimer(id, n) {
  S.timer = { id, start: Date.now(), target: n, date: today(), asked: false };
  check(save()); ring(); sheet.close(); render();
}
/* Готує дзвіночок на кінець таймера */
function ring() {
  if (S.sound === false) return Sound.stop();
  const left = (S.timer.target - passed()) * 60;
  Sound.play(left, `${nameOn(find(S.timer.id), S.timer.date)}, ${fmt(S.timer.target)}`).then((ok) => ok || toast("Телефон не дозволив звук, але таймер іде"));
}
const elapsed = () => {
  const s = Math.floor(passed() * 60), h = Math.floor(s / 3600);
  return `${h ? `${h}:` : ""}${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
};
function renderTimer() {
  const box = $("#timer"), h = S.timer && find(S.timer.id);
  box.hidden = !h;
  if (!h) return;
  const left = S.timer.target * 60 - Math.floor(passed() * 60);
  box.classList.toggle("over", left <= 0);
  box.innerHTML = `<span class="ico" style="--c:${h.color}">${icon(h.icon)}</span><span class="txt"><b>${elapsed()}</b><small>${esc(nameOn(h, S.timer.date))}, ціль ${fmt(S.timer.target)}</small></span><button class="btn" data-act="finish">Зупинити</button>`;
  if (left <= 0 && !S.timer.asked && !sheet.open) { S.timer.asked = true; save(); finishSheet(); }
}
setInterval(() => {
  if (!S.timer) return;
  if (passed() >= S.timer.target && !S.timer.asked) return renderTimer();
  $("#timer b").textContent = elapsed();   // щосекунди міняємо лише цифри
}, 1000);
function finishSheet() {
  const h = find(S.timer.id), { target } = S.timer, e = Math.min(600, Math.floor(passed())), done = passed() >= target;
  const off = btn("drop", "Вимкнути без збереження", "link red");
  if (h.type !== "time") {
    return openSheet(`<h2>${esc(nameOn(h, S.timer.date))}</h2><p>Уже зробив?</p>${btn("log", "Так, відмітити", "btn", 'data-n="1"')}${btn("close", "Ще роблю")}${off}`);
  }
  const next = [30, 60, 90, 120].find((n) => n > Math.max(target, e)) || Math.max(target, e) + 30;
  const keep = (n, cls, text = "Зберегти") => btn("log", `${text} ${fmt(n)}`, cls, `data-n="${n}"`);
  if (done) return openSheet(`<h2>${fmt(target)} є!</h2><p>${esc(h.name)}. Можеш зупинитися або посидіти ще, наступна ціль ${fmt(next)}.</p>
    ${btn("more", "Займатися далі", "btn", `data-n="${next}"`)}${keep(e, "btn soft")}${e > target + 1 ? keep(target, "btn soft", "Зберегти лише") : ""}${off}`);
  openSheet(`<h2>Зупинити таймер?</h2><p>${esc(h.name)}. ${e ? `Ти займався ${fmt(e)}.` : "Минуло менше хвилини, зберігати ще нічого."}</p>
    ${e ? keep(e, "btn") : ""}${btn("close", "Займатися далі", e ? "btn soft" : "btn")}${off}`);
}
/* «Не можу почати»: один екран. Угорі незроблені справи, нижче час, потім старт */
const notDone = () => ordered().filter((h) => isPlanned(h, today()) && filled(h, today()) < 1 && (h.type === "time" || h.type === "check"));
let start = { id: "", n: 10, only: false };   // що вибрано. only: справа вже відома, лишилося вибрати час
function stuckSheet() {
  if (S.timer) return finishSheet();
  const list = notDone();
  if (!list.length && !start.only) return openSheet(`<h2>Усе зроблено</h2><p>На сьогодні справ не лишилося. Можеш відпочити.</p>${btn("close", "Добре", "btn")}`);
  const h = start.only ? find(start.id) : list.find((x) => x.id === start.id);
  const times = start.only ? [15, 30, 60, 90, 120] : [10, 20, 30, 60];
  openSheet(`<h2>${start.only ? esc(h.name) : "З чого почнеш?"}</h2>
    ${start.only ? "" : `<div class="pick">${list.map((x) => `<button type="button" data-act="pick" data-id="${x.id}" style="--c:${x.color}" aria-pressed="${x === h}"><span class="ico">${icon(x.icon)}</span><span>${esc(nameOn(x, today()))}</span></button>`).join("")}</div>`}
    <p class="q">На скільки хвилин</p>
    <div class="seg">${times.map((n) => `<button type="button" data-act="len" data-v="${n}" aria-pressed="${start.n === n}">${n}</button>`).join("")}</div>
    <p class="q">Звук у кінці</p>
    <div class="seg">${[["1", "Так"], ["", "Ні"]].map(([v, n]) => `<button type="button" data-act="sound" data-v="${v}" aria-pressed="${(S.sound !== false) === !!v}">${n}</button>`).join("")}</div>
    ${S.sound !== false ? `<p class="hint">Музика чи подкаст на телефоні зупиняться. Якщо слухаєш щось, вибери «Ні».</p>` : ""}
    ${btn("run", h ? "Почати" : "Вибери справу", "btn", h ? `data-id="${h.id}" data-n="${start.n}"` : "disabled")}${btn("close", "Не зараз", "link")}`);
}

/* ---------- що робить кожна кнопка ---------- */
function mark(h, value) {
  const before = minutes(h, date), wasLit = dayStatus(date) === "done", lvl = Math.floor(habitStreak(h).now / LEVEL);
  check(setDone(h, date, value));
  refreshDay();
  const now = habitStreak(h).now;
  if (Math.floor(now / LEVEL) > lvl) toast(`${nameOn(h, date)}: новий рівень вогника!`);
  else if (!wasLit && dayStatus(date) === "done") {
    toast("Вогник дня горить!");
    $(".day-flame").classList.add("pop");
  } else if (!value && before) toast("Відмітку знято", "Повернути", () => { setDone(h, date, before); render(); });
}
/* Вікно папки */
function groupSheet(g) {
  const n = S.habits.filter((h) => h.group === g.id).length;
  openSheet(`<h2>${g.id ? "Змінити папку" : "Нова папка"}</h2>
    <label class="field"><span>Назва</span><input id="g-name" maxlength="40" value="${esc(g.name)}" placeholder="Наприклад, Здоров'я"></label>
    ${g.id ? "" : `<p class="hint">Потім перетягни в неї справи за ≡.</p>`}
    ${btn("gsave", "Зберегти", "btn", `data-id="${g.id}"`)}${btn("close", "Скасувати", "link")}
    ${g.id && S.groups.length > 1 ? `<div class="danger">${btn("gdel", n ? "Видалити папку, справи перейдуть у сусідню" : "Видалити папку", "link red", `data-id="${g.id}"`)}</div>` : ""}`);
}
/* Перетягування. Справу можна перенести і в іншу папку, а папка їде разом з усіма справами */
function saveLayout() {
  const sections = [...$("#groups").children];
  S.groups = sections.map((s) => S.groups.find((g) => g.id === s.dataset.id));
  const shown = sections.flatMap((s) => [...s.querySelectorAll("li")].map((li) => Object.assign(find(li.dataset.id), { group: s.dataset.id })));
  S.habits = [...shown, ...S.habits.filter((h) => !shown.includes(h))];
  check(save());
}
const middle = (el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; };
$("#main").addEventListener("pointerdown", (e) => {
  const handle = e.target.closest(".grip");
  if (!handle || e.button) return;
  e.preventDefault();
  const folder = handle.classList.contains("ggrip"), el = handle.closest(folder ? "section" : "li"), box = $("#groups");
  let y = e.clientY, frame;
  if (folder) box.classList.add("fold");   // поки тягнеш папку, списки згорнуті
  const offset = folder ? el.offsetHeight / 2 : y - el.getBoundingClientRect().top;
  el.classList.add("drag");
  const place = () => {
    el.style.transform = "";
    const top = y - offset, mid = top + el.offsetHeight / 2;
    let parent = box;
    if (!folder) {   // над якою папкою палець
      const all = [...box.children];
      parent = $("ul", all.findLast((s) => s.getBoundingClientRect().top <= mid) || all[0]);
    }
    const before = [...parent.children].find((x) => x !== el && middle(x) > mid) || null;
    if (el.parentElement !== parent || el.nextElementSibling !== before) parent.insertBefore(el, before);
    el.style.transform = `translateY(${top - el.getBoundingClientRect().top}px)`;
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
    saveLayout(); render();
    if (folder) $(`#groups [data-id="${el.dataset.id}"]`).scrollIntoView({ block: "center" });
  };
  addEventListener("pointermove", move); addEventListener("pointerup", end); addEventListener("pointercancel", end);
  place(); tick();
});
$("#main").addEventListener("keydown", (e) => {
  const handle = e.target.closest(".grip"), up = e.key === "ArrowUp";
  if (!handle || (!up && e.key !== "ArrowDown")) return;
  e.preventDefault();
  const section = handle.closest("section"), near = (x) => up ? x.previousElementSibling : x.nextElementSibling;
  const el = handle.classList.contains("ggrip") ? section : handle.closest("li"), other = near(el);
  if (other) up ? other.before(el) : other.after(el);
  else if (el !== section && near(section)) $("ul", near(section))[up ? "append" : "prepend"](el);
  saveLayout(); handle.focus();
});
const ACTIONS = {
  tab: (b) => { if (b.dataset.id === "day") date = today(); if (b.dataset.id === "month") month = today().slice(0, 7); go(b.dataset.id); },
  day: (b) => { date = b.dataset.id; go("day"); },
  move: (b) => { month = addMonths(month, +b.dataset.n); go(view); },   // стрілки в «Місяці»
  mtab: (b) => { monthTab = b.dataset.v; render(); },
  cal: () => { calMonth = date.slice(0, 7); calendarSheet(); },
  calmove: (b) => { calMonth = addMonths(calMonth, +b.dataset.n); calendarSheet(); },
  calday: (b) => { date = b.dataset.id; sheet.close(); go("day"); },
  calnow: () => { date = today(); sheet.close(); go("day"); },
  slot: (b) => { const h = find(b.dataset.id); mark(h, minutes(h, date) ^ +b.dataset.bit); },
  gadd: () => groupSheet({ id: "", name: "" }),
  gedit: (b) => groupSheet(S.groups.find((g) => g.id === b.dataset.id)),
  gsave: (b) => {
    const name = $("#g-name").value.trim();
    if (!name) return $("#g-name").focus();
    const g = S.groups.find((x) => x.id === b.dataset.id);
    if (g) g.name = name; else S.groups.push({ id: `g${Date.now()}`, name });
    check(save()); sheet.close(); render();
    if (!g) $("#groups").lastElementChild.scrollIntoView({ block: "center" });
  },
  gdel: (b) => {
    const i = S.groups.findIndex((g) => g.id === b.dataset.id), to = S.groups[i ? i - 1 : 1];
    for (const h of S.habits) if (h.group === b.dataset.id) h.group = to.id;
    S.groups.splice(i, 1);
    check(save()); sheet.close(); render();
  },
  mark: (b) => {
    const h = find(b.dataset.id), v = minutes(h, date), goal = (planOn(h, date) || lastPlan(h)).goal;
    mark(h, h.type === "check" ? (v ? 0 : 1) : v < goal / 2 ? goal / 2 : v < goal ? goal : 0);
  },
  habit: (b) => minutesSheet(find(b.dataset.id)),
  plus: (b) => { const h = find(b.dataset.id); mark(h, Math.min(960, Math.max(0, minutes(h, date) + b.dataset.n * amount))); minutesSheet(h); },
  amount: (b) => { amount = +b.dataset.n; b.parentElement.scrollLeft = STEPS.indexOf(amount) * CELL; showAmount(); },
  guide: (b) => guideSheet(find(b.dataset.id)),
  gday: (b) => guideSheet(find(b.dataset.id), b.dataset.v),
  gdone: (b) => { sheet.close(); mark(find(b.dataset.id), 1); },
  choose: (b) => {
    const { field, v } = b.dataset, on = b.getAttribute("aria-pressed") === "true";
    check(setDay(date, field, on ? null : v));
    for (const x of b.parentElement.children) x.setAttribute("aria-pressed", String(!on && x === b));
    if (field === "first") { refreshDay(); if (v === "phone" && !on) toast("Мінус 1 вогник. Завтра телефон лишай подалі"); }
  },
  rescue: () => { check(rescue()); render(); toast("Вогники знову горять"); },
  theme: (b) => { S.theme = b.dataset.v; check(save()); applyTheme(); render(); },
  close: () => sheet.close(),
  stuck: () => { start = { id: "", n: 10, only: false }; stuckSheet(); },
  timer: (b) => { start = { id: b.dataset.id, n: 30, only: true }; stuckSheet(); },
  sound: (b) => { S.sound = !!b.dataset.v; check(save()); stuckSheet(); },
  pick: (b) => { start.id = b.dataset.id; stuckSheet(); },
  len: (b) => { start.n = +b.dataset.v; stuckSheet(); },
  run: (b) => startTimer(b.dataset.id, +b.dataset.n),
  finish: () => finishSheet(),
  more: (b) => { S.timer.target = +b.dataset.n; S.timer.asked = false; save(); ring(); sheet.close(); renderTimer(); },
  drop: () => { Sound.stop(); S.timer = null; save(); sheet.close(); render(); },
  log: (b) => {
    const h = find(S.timer.id), n = +b.dataset.n;
    date = S.timer.date; view = "day"; S.timer = null; Sound.stop();
    sheet.close(); render();
    const v = minutes(h, date), goal = (planOn(h, date) || lastPlan(h)).goal;
    mark(h, h.type === "time" ? v + n : v | ((SLOTS[goal] || [[1]]).find(([bit]) => !(v & bit)) || [0])[0]);
  },
  add: () => { draft = { name: "", icon: "star", color: COLORS[S.habits.length % COLORS.length], type: "time", goal: 60, full: false, group: S.groups[0].id, days: [...ALL] }; habitForm(); },
  edit: (b) => { const h = find(b.dataset.id), p = lastPlan(h); draft = { id: h.id, name: h.name, icon: h.icon, color: h.color, type: h.type, group: h.group, guide: h.guide, full: !!p.full, goal: p.goal, days: [...(h.hidden ? h.oldDays : p.days)] }; habitForm(); },
  f: (b) => {
    readForm();
    const { k, v } = b.dataset;
    draft[k] = k === "goal" ? +v : k === "full" ? !!v : v;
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
    const { id, name, icon, color, type, goal, full, group, guide, days } = draft;
    if (id) {
      const h = find(id), p = lastPlan(h);
      Object.assign(h, { name, icon, color, group, guide });
      if (h.hidden) { h.oldDays = days; setPlan(h, { goal, full }); }
      else if (p.goal !== goal || !!p.full !== full || p.days.join() !== days.join()) setPlan(h, { goal, full, days });
    } else S.habits.push({ id: `h${Date.now()}`, name, icon, color, type, group, guide, hidden: false, plans: [{ from: today(), goal, full, days }] });
    check(save()); sheet.close(); render();
  },
  hide: () => { const h = find(draft.id), p = lastPlan(h); h.oldDays = p.days; h.hidden = true; setPlan(h, { days: [] }); if (S.timer?.id === h.id) { S.timer = null; Sound.stop(); } check(save()); sheet.close(); render(); },
  unhide: (b) => { const h = find(b.dataset.id); h.hidden = false; setPlan(h, { days: h.oldDays }); check(save()); render(); },
  askdel: () => openSheet(`<h2>Видалити «${esc(find(draft.id).name)}»?</h2><p>Зникнуть і всі відмітки цієї справи. Повернути їх не вийде. Якщо просто не хочеш її бачити, краще сховай.</p>${btn("close", "Залишити", "btn")}${btn("del", "Видалити назавжди", "link red")}`),
  del: () => {
    S.habits = S.habits.filter((h) => h.id !== draft.id);
    for (const d of Object.values(S.days)) if (d.done) delete d.done[draft.id];
    if (S.timer?.id === draft.id) { S.timer = null; Sound.stop(); }
    check(save()); sheet.close(); render();
  },
};
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]");
  if (!b || b.matches(":disabled") || (swiped && b.closest("#week, #cal"))) return;
  if (e.detail && b.closest("#tabs")) return;     // дотик до нижньої панелі вже обробила лінза, сюди доходить лише клавіатура
  if (b.type !== "checkbox") return ACTIONS[b.dataset.act](b);
  navigator.vibrate?.(12);                        // Android
  setTimeout(() => ACTIONS[b.dataset.act](b));    // спершу iPhone завершує дотик і вібрує, потім оновлюємо список
});
/* Поля вводу зберігаються одразу, поки пишеш */
$("#main").addEventListener("input", (e) => {
  const el = e.target, f = el.dataset.field;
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

/* Висота нижньої панелі: з таймером вона більша, і екран під неї підлаштовується */
new ResizeObserver(() => document.documentElement.style.setProperty("--bot", `${$("#bottom").offsetHeight}px`)).observe($("#bottom"));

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
