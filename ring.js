// Объёмное кольцо прогресса: семь долей — семь уроков, доля растёт с каждой
// выученной буквой. Идея — блок Budget donut с bencho.dev, код свой.
const LESSON_TONES = ["#8f5330", "#8a6414", "#5f6b2c", "#3f6b57", "#2f6670", "#7a4560", "#a5492f"];

const RING = { x: 160, y: 104, rx: 128, ry: 70, hole: 0.6, gap: 0.05, base: 7, step: 5 };
let ringPicked = null; // нажатая доля
let ringFrame = 0;

const ringCount = (n) => learnedLetters().filter((l) => lessonOf(l) === n).length;

// Доля без выученных букв: тот же цвет, наполовину смешанный с бумагой
function paler(tone) {
  const parts = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const paper = parts("#fbf5e9");
  return `rgb(${parts(tone).map((c, i) => Math.round((c + paper[i]) / 2)).join(" ")})`;
}

function ringSlice(n, lift) {
  const size = (Math.PI * 2) / LESSON_COUNT;
  const from = -Math.PI / 2 + n * size + RING.gap;
  const to = from + size - RING.gap * 2;
  const at = (angle, k) =>
    `${(RING.x + Math.cos(angle) * RING.rx * k).toFixed(1)} ${(RING.y - lift + Math.sin(angle) * RING.ry * k).toFixed(1)}`;
  const arc = (k, sweep) => `A${RING.rx * k} ${RING.ry * k} 0 0 ${sweep}`;
  return `M${at(from, 1)}${arc(1, 1)} ${at(to, 1)}L${at(to, RING.hole)}${arc(RING.hole, 0)} ${at(from, RING.hole)}Z`;
}

// grow: 0…1 — насколько доли уже выросли; hop — подскок нажатой доли в пикселях
function drawRing(counts, grow, hop) {
  const middle = (n) => Math.sin(-Math.PI / 2 + ((n + 0.5) * Math.PI * 2) / LESSON_COUNT);
  const order = counts.map((_, n) => n).sort((a, b) => middle(a) - middle(b)); // дальние раньше
  $("ring").innerHTML = order.map((n) => {
    const height = Math.round(RING.base + counts[n] * RING.step * grow + (n === ringPicked ? hop : 0));
    const tone = isOpen(n) ? LESSON_TONES[n] : "#dcc9a8";
    let wall = "";
    for (let lift = 0; lift < height; lift += 1) wall += ringSlice(n, lift);
    const top = counts[n] ? tone : paler(tone);
    return `<g data-lesson="${n}" fill="${tone}" stroke="${tone}" stroke-width="5" stroke-linejoin="round">`
      + `<path d="${wall}"/><path d="${wall}" fill="#3d3024" stroke="#3d3024" opacity="0.28"/>`
      + `<path d="${ringSlice(n, height)}" fill="${top}" stroke="${top}"/></g>`;
  }).join("");
}

function ringText(value, label) {
  $("ring-value").textContent = value;
  $("ring-label").textContent = label;
}

function showRing(animate) {
  cancelAnimationFrame(ringFrame);
  ringPicked = null;
  const counts = Array.from({ length: LESSON_COUNT }, (_, n) => ringCount(n));
  const total = learnedLetters().length;
  const paint = (t) => {
    drawRing(counts, t, 0);
    ringText(Math.round(total * t), `из ${LETTERS.length} букв`);
  };
  if (!animate || calm.matches || !total) return paint(1);
  const began = performance.now();
  const frame = (now) => {
    const t = Math.min(1, Math.max(0, now - began) / 800);
    paint(1 - (1 - t) ** 3);
    if (t < 1) ringFrame = requestAnimationFrame(frame);
  };
  paint(0);
  ringFrame = requestAnimationFrame(frame);
}

$("ring").addEventListener("click", (e) => {
  const slice = e.target.closest("[data-lesson]");
  if (!slice) return;
  cancelAnimationFrame(ringFrame);
  const n = Number(slice.dataset.lesson);
  const counts = Array.from({ length: LESSON_COUNT }, (_, i) => ringCount(i));
  if (ringPicked === n) return showRing(false);
  ringPicked = n;
  ringText(`Урок ${n + 1}`, `${counts[n]} из ${LESSON_SIZE} букв`);
  if (calm.matches) return drawRing(counts, 1, 8);
  const began = performance.now();
  const frame = (now) => {
    const t = Math.max(0, now - began) / 420;
    drawRing(counts, 1, t < 1 ? 8 + Math.sin(t * Math.PI) * 9 : 8);
    if (t < 1) ringFrame = requestAnimationFrame(frame);
  };
  ringFrame = requestAnimationFrame(frame);
});
