// Зберігає файли додатка на телефоні, щоб він відкривався без інтернету.
// ВАЖЛИВО: після кожної зміни коду збільшити номер версії, інакше телефон не побачить оновлення.
const CACHE = "habit-tracker-v9";
const FILES = ["./", "./style.css", "./icons.js", "./data.js", "./sound.js", "./app.js", "./manifest.json",
  "./icon-180.png", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", (e) => {
  // cache: "reload" бере свіжі файли з сервера, а не старі з пам'яті браузера
  e.waitUntil(caches.open(CACHE).then((c) =>
    c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))));
});

self.addEventListener("activate", (e) => {
  // Прибираємо лише свої старі версії: Flashcards живе на тій самій адресі
  e.waitUntil(caches.keys()
    .then((names) => Promise.all(names
      .filter((n) => n.startsWith("habit-tracker-") && n !== CACHE)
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
    return hit || fetch(req);
  }));
});
