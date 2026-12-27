// Зберігає файли додатка на телефоні, щоб він відкривався без інтернету.
// ВАЖЛИВО: після кожної зміни коду збільшити номер версії, інакше телефон не побачить оновлення.
const CACHE = "habit-tracker-v10";
const FILES = ["./", "./style.css", "./icons.js", "./data.js", "./guides.js", "./sound.js", "./app.js", "./manifest.json",
  "./icon-180.png", "./icon-192.png", "./icon-512.png"];

// Сторінки з вправами важкі (близько 2 МБ), тому лежать окремо й не качаються заново з кожним оновленням.
// Якщо зміняться самі картинки, збільшити номер тут.
const PAGES = "habit-tracker-pages-1";
const range = (name, from, to) => Array.from({ length: to - from + 1 }, (_, i) => `./pages/${name}-${String(from + i).padStart(2, "0")}.png`);
const PICTURES = [...range("back", 3, 10), ...range("stretch", 6, 21)];

self.addEventListener("install", (e) => {
  // cache: "reload" бере свіжі файли з сервера, а не старі з пам'яті браузера
  e.waitUntil(Promise.all([
    caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))),
    caches.open(PAGES).then(async (c) => {
      const have = await Promise.all(PICTURES.map((f) => c.match(f)));
      return c.addAll(PICTURES.filter((f, i) => !have[i]));
    }),
  ]));
});

self.addEventListener("activate", (e) => {
  // Прибираємо лише свої старі версії: Flashcards живе на тій самій адресі
  e.waitUntil(caches.keys()
    .then((names) => Promise.all(names
      .filter((n) => n.startsWith("habit-tracker-") && n !== CACHE && n !== PAGES)
      .map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

// Додаток просить увімкнути нову версію (кнопка «Оновити»)
self.addEventListener("message", (e) => {
  if (e.data === "update") self.skipWaiting();
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = await c.match(req.mode === "navigate" ? "./" : req, { ignoreSearch: true });
    return hit || (await (await caches.open(PAGES)).match(req)) || fetch(req);
  }));
});
