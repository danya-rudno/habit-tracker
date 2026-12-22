"use strict";
/* ЗВУК ТАЙМЕРА.
   Коли екран вимкнено, iPhone зупиняє код сайту, але музика грає далі. Тому робимо «пісню»:
   тиша потрібної довжини + дзвіночок у кінці. Файл створюється в телефоні, нічого не завантажується. */
const Sound = (() => {
  const RATE = 8000;                       // якість як у телефонній розмові: дзвіночку вистачає, файл малий
  const player = new Audio();
  let url = "";

  /* Стискає один відлік звуку (-1..1) в 1 байт, формат µ-law */
  function pack(x) {
    let v = Math.round(Math.max(-1, Math.min(1, x)) * 32635);
    const sign = v < 0 ? 0x80 : 0;
    v = Math.abs(v) + 132;
    let e = 7;
    for (let mask = 0x4000; e > 0 && !(v & mask); mask >>= 1) e--;
    return ~(sign | (e << 4) | ((v >> (e + 3)) & 15)) & 255;
  }
  /* Дзвіночок: три м'які ноти, двічі */
  function bell() {
    const out = new Uint8Array(RATE * 6), notes = [[523, 0], [659, 0.3], [784, 0.6], [523, 2.4], [659, 2.7], [1047, 3]];
    for (let i = 0; i < out.length; i++) {
      let x = 0;
      for (const [f, at] of notes) {
        const t = i / RATE - at;
        if (t > 0) x += Math.min(1, t * 80) * Math.exp(-t * 2.2) * (Math.sin(6.2832 * f * t) + 0.25 * Math.sin(12.5664 * f * t)) * 0.2;
      }
      out[i] = pack(x);
    }
    return out;
  }
  function header(size) {
    const b = new DataView(new ArrayBuffer(46)), text = (at, s) => [...s].forEach((c, i) => b.setUint8(at + i, c.charCodeAt(0)));
    text(0, "RIFF"); b.setUint32(4, 38 + size, true); text(8, "WAVEfmt "); b.setUint32(16, 18, true);
    b.setUint16(20, 7, true); b.setUint16(22, 1, true); b.setUint32(24, RATE, true); b.setUint32(28, RATE, true);
    b.setUint16(32, 1, true); b.setUint16(34, 8, true); text(38, "data"); b.setUint32(42, size, true);
    return b;
  }
  function build(seconds) {
    const quiet = Math.max(0, Math.round(seconds * RATE)), end = bell(), size = quiet + end.length;
    const block = new Blob([new Uint8Array(RATE * 10).fill(255)]);    // 10 секунд тиші, повторюємо скільки треба
    const parts = Array(Math.floor(quiet / block.size)).fill(block);
    return new Blob([header(size), ...parts, new Uint8Array(quiet % block.size).fill(255), end, new Uint8Array(size % 2)], { type: "audio/wav" });
  }
  function stop() {
    player.pause();
    if (url) { player.removeAttribute("src"); player.load(); URL.revokeObjectURL(url); url = ""; }
    if ("mediaSession" in navigator) navigator.mediaSession.metadata = null;
  }
  /* Дзвіночок пролунає через seconds. Викликати після дотику, інакше браузер не дозволить звук */
  function play(seconds, title) {
    stop();
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch { /* старий iOS */ }
    url = URL.createObjectURL(build(seconds));
    player.src = url;
    // Назва на заблокованому екрані
    if ("mediaSession" in navigator && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title, artist: "Habit Tracker", artwork: [{ src: "./icon-512.png", sizes: "512x512", type: "image/png" }] });
    return player.play().then(() => true, () => false);
  }
  player.addEventListener("ended", stop);
  return { play, stop, build, get on() { return !!url && !player.paused; } };
})();
