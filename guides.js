"use strict";
/* ВПРАВИ З PDF. week: що робити з понеділка по неділю. pages: картинки з папки pages\ у потрібному порядку.
   Щоб додати новий файл (наприклад, прес), треба покласти його сторінки в pages\ і вписати сюди. */
const shots = (name, ...nums) => nums.map((n) => `./pages/${name}-${pad(n)}.png`);
const GUIDES = {
  back: {
    title: "Спина, прес, коліна", rename: true,     // rename: назва справи міняється щодня
    week: ["A", "abs", "B", "knee", "A", "abs", "B"],
    days: {
      A: { name: "Спина", sub: "день A, 17 хв", pages: shots("back", 3, 4, 5, 6, 7) },
      B: { name: "Спина", sub: "день B, 17 хв", pages: shots("back", 3, 4, 8, 9, 10) },
      abs: { name: "Прес", sub: "", pages: [] },
      knee: { name: "Коліна", sub: "", pages: [] },
    },
  },
  stretch: {
    title: "Розтяжка",
    week: ["A", "B", "C", "A", "B", "C", "C"],
    days: {
      A: { name: "Поздовжній шпагат", sub: "день A, 30 хв", pages: shots("stretch", 9, 6, 7, 8, 10, 11, 12) },
      B: { name: "Поперечний шпагат, хайкік", sub: "день B, 30 хв", pages: shots("stretch", 13, 6, 7, 8, 14, 15, 16) },
      C: { name: "Поперек, кор, складка", sub: "день C, 30 хв, легко", pages: shots("stretch", 17, 6, 7, 8, 18, 19, 20, 21) },
    },
  },
};
const guideDay = (h, k) => { const g = GUIDES[h.guide]; return g && g.days[g.week[weekday(k) - 1]]; };
/* Назва справи на конкретний день: у середу «Спина», у вівторок «Прес» */
const nameOn = (h, k) => GUIDES[h.guide]?.rename ? guideDay(h, k).name : h.name;
