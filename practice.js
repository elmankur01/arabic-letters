// Занятия руками: обвести букву и собрать слово. На оценки и трудные буквы не влияют.

$("extra").addEventListener("click", () => {
  if (deck[index].parts) openBuild(index);
  else openTrace(index);
});

const leaveTo = (i) => { openScreen("cards", deckTitle); showCard(i); };

/* ---------- Обвести букву ---------- */

const canvas = $("trace");
const pen = canvas.getContext("2d");
const CELL = 3;          // шаг сетки, по которой считаем закрашенное
const BRUSH = 26;        // толщина линии
const REACH = 17;        // на столько пикселей палец может промахнуться
const PART_DONE = 0.8;   // сколько закрасить в линии буквы
const DOT_DONE = 0.5;    // а точку достаточно коснуться
const ON_LETTER = 0.6;   // какая доля линий должна идти по букве

let trace = null;

function openTrace(i) {
  index = i;
  openScreen("trace", "Обвести букву");
  $("counter").textContent = `${i + 1} из ${deck.length}`;
  startTrace();
}

// Где на самом деле лежит краска. measureText не годится: Safari считает высоту иначе, чем Chrome
function inkBox(text, family) {
  const SIZE = 400;
  const probe = document.createElement("canvas");
  probe.width = probe.height = SIZE;
  const c = probe.getContext("2d", { willReadFrequently: true });
  c.direction = "rtl";
  c.textAlign = "center";
  c.font = `100px ${family}`;
  c.fillText(text, SIZE / 2, SIZE / 2);
  const pixels = c.getImageData(0, 0, SIZE, SIZE).data;
  let left = SIZE, right = 0, top = SIZE, bottom = 0;
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (pixels[(y * SIZE + x) * 4 + 3] < 128) continue;
      left = Math.min(left, x);
      right = Math.max(right, x + 1);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y + 1);
    }
  }
  // Размер и сдвиг середины от точки, где писали; для шрифта в 100 px
  return { w: right - left, h: bottom - top, dx: (left + right - SIZE) / 2, dy: (top + bottom - SIZE) / 2 };
}

function letterMask(text, w, h) {
  const layer = document.createElement("canvas");
  layer.width = w;
  layer.height = h;
  const c = layer.getContext("2d", { willReadFrequently: true });
  const family = getComputedStyle($("letter")).fontFamily;
  const ink = inkBox(text, family);
  const scale = Math.min(w * 0.72 / ink.w, h * 0.66 / ink.h, 3.4);
  c.direction = "rtl";
  c.textAlign = "center";
  c.font = `${100 * scale}px ${family}`;
  c.fillText(text, w / 2 - ink.dx * scale, h / 2 - ink.dy * scale);
  return layer;
}

// Клетки буквы, разбитые на связные части: линия отдельно, каждая точка отдельно
function letterParts(layer) {
  const { width: w, height: h } = layer;
  const pixels = layer.getContext("2d").getImageData(0, 0, w, h).data;
  const cols = Math.floor(w / CELL);
  const rows = Math.floor(h / CELL);
  const ink = new Set();
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (pixels[(y * CELL * w + x * CELL) * 4 + 3] > 128) ink.add(y * cols + x);
    }
  }
  const parts = [];
  while (ink.size) {
    const [first] = ink;
    ink.delete(first);
    const cells = [first];
    for (let i = 0; i < cells.length; i++) {
      for (const dy of [-1, 0, 1]) for (const dx of [-1, 0, 1]) {
        const next = cells[i] + dy * cols + dx;
        if (ink.delete(next)) cells.push(next);
      }
    }
    if (cells.length > 3) {
      parts.push({ hit: 0, cells: cells.map((c) => ({ x: (c % cols) * CELL, y: Math.floor(c / cols) * CELL, done: false })) });
    }
  }
  return parts;
}

function startTrace() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const ratio = devicePixelRatio || 1;
  canvas.width = w * ratio;
  canvas.height = h * ratio;
  pen.scale(ratio, ratio);
  pen.lineWidth = BRUSH;
  pen.lineCap = "round";
  pen.lineJoin = "round";
  const layer = letterMask(deck[index].text, w, h);
  trace = { w, h, layer, parts: letterParts(layer), on: 0, all: 0, last: null, done: false };
  paintLetter("--guide");
  canvas.setAttribute("aria-label", `Буква ${deck[index].answer}: обведите пальцем`);
  $("trace-message").textContent = "Ведите пальцем по букве";
  $("trace-clear").textContent = "Стереть";
  $("trace-next").textContent = "К карточке";
  $("trace-next").classList.remove("main");
}

function paintLetter(color) {
  const { layer, w, h } = trace;
  const c = layer.getContext("2d");
  c.globalCompositeOperation = "source-in";
  c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(color);
  c.fillRect(0, 0, w, h);
  pen.clearRect(0, 0, w, h);
  pen.drawImage(layer, 0, 0, w, h);
}

function touchLetter(x, y) {
  let near = false;
  for (const part of trace.parts) {
    for (const cell of part.cells) {
      if (Math.hypot(cell.x - x, cell.y - y) > REACH) continue;
      near = true;
      if (!cell.done) { cell.done = true; part.hit++; }
    }
  }
  trace.all++;
  if (near) trace.on++;
}

function drawTo(e) {
  const box = canvas.getBoundingClientRect();
  const to = { x: e.clientX - box.left, y: e.clientY - box.top };
  const from = trace.last || to;
  pen.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue("--clay");
  pen.beginPath();
  pen.moveTo(from.x, from.y);
  pen.lineTo(to.x, to.y);
  pen.stroke();
  // Быстрое движение приходит редкими точками: проходим отрезок мелкими шагами
  const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 6));
  for (let i = 1; i <= steps; i++) {
    touchLetter(from.x + (to.x - from.x) * i / steps, from.y + (to.y - from.y) * i / steps);
  }
  trace.last = to;
}

function checkTrace() {
  const line = Math.max(...trace.parts.map((p) => p.cells.length));
  const left = trace.parts.filter((p) => p.hit / p.cells.length < (p.cells.length === line ? PART_DONE : DOT_DONE));
  if (left.length) {
    const started = left.length < trace.parts.length;
    $("trace-message").textContent = started ? "Осталась ещё часть буквы" : "Ведите дальше";
    return;
  }
  if (trace.on / trace.all < ON_LETTER) {
    $("trace-message").textContent = "Много линий мимо. Сотрите и попробуйте ещё";
    return;
  }
  trace.done = true;
  $("trace-next").classList.add("main");
  paintLetter("--ink");
  $("trace-message").textContent = `Получилось: ${deck[index].answer}`;
  $("trace-clear").textContent = "Ещё раз";
  $("trace-next").textContent = canTurn(1) ? "Следующая буква" : "К карточке";
  burst(canvas, true);
  markToday();
}

canvas.addEventListener("pointerdown", (e) => {
  if (trace.done || trace.last) return;
  canvas.setPointerCapture(e.pointerId);
  trace.finger = e.pointerId;
  drawTo(e);
});
canvas.addEventListener("pointermove", (e) => {
  if (trace?.last && trace.finger === e.pointerId) drawTo(e);
});
for (const type of ["pointerup", "pointercancel"]) {
  canvas.addEventListener(type, (e) => {
    if (!trace.last || trace.finger !== e.pointerId) return;
    trace.last = null;
    checkTrace();
  });
}

$("trace-clear").addEventListener("click", startTrace);
$("trace-next").addEventListener("click", () => {
  if (trace.done && canTurn(1)) openTrace(index + 1);
  else leaveTo(index);
});
addEventListener("resize", () => {
  // Повернули телефон: размер поля другой, начинаем букву заново
  if ($("screen-trace").hidden) return;
  if (canvas.clientWidth !== trace.w || canvas.clientHeight !== trace.h) startTrace();
});

/* ---------- Собрать слово ---------- */

let built = 0; // сколько букв уже стоит

const buildLetters = () => deck[index].parts;

function openBuild(i) {
  index = i;
  built = 0;
  openScreen("build", "Собрать слово");
  $("counter").textContent = `${i + 1} из ${deck.length}`;
  $("build-translation").textContent = deck[i].answer;
  $("build-word").textContent = "";
  $("build-message").textContent = "Нажимайте буквы по порядку, слово растёт справа налево";
  $("build-help").textContent = "Подсказка";
  $("build-next").textContent = "К карточке";
  $("build-next").classList.remove("main");

  const letters = buildLetters();
  let mixed;
  do mixed = shuffle(letters); while (mixed.join() === letters.join());
  $("build-tiles").replaceChildren(...mixed.map((letter) => {
    const tile = el("button", "btn option");
    tile.type = "button";
    tile.append(arabic(letter));
    tile.addEventListener("click", () => placeLetter(tile, letter));
    return tile;
  }));
}

function placeLetter(tile, letter) {
  const letters = buildLetters();
  if (letter !== letters[built]) {
    $("build-message").textContent = "Здесь нужна другая буква";
    shake(tile);
    return;
  }
  built++;
  const focused = document.activeElement === tile;
  tile.disabled = true;
  const tiles = [...$("build-tiles").children];
  for (const t of tiles) t.classList.remove("right"); // подсказка больше не нужна
  if (focused) (tiles.find((t) => !t.disabled) || $("build-next")).focus({ preventScroll: true });
  tile.classList.add("placed");
  // Одной строкой, чтобы буквы соединялись
  $("build-word").textContent = letters.slice(0, built).join("");
  pop($("build-word"));
  if (built < letters.length) {
    $("build-message").textContent = `Верно, осталось ${letters.length - built}`;
    return;
  }
  $("build-message").textContent = "Слово собрано";
  $("build-next").classList.add("main");
  $("build-help").textContent = "Ещё раз";
  $("build-next").textContent = canTurn(1) ? "Следующее слово" : "К карточке";
  burst($("build-word"), true);
  markToday();
}

const isBuilt = () => built === buildLetters().length;

$("build-help").addEventListener("click", () => {
  if (isBuilt()) return openBuild(index);
  const tile = [...$("build-tiles").children]
    .find((t) => !t.disabled && t.textContent === buildLetters()[built]);
  for (const t of $("build-tiles").children) t.classList.toggle("right", t === tile);
  $("build-message").textContent = "Следующая буква выделена";
  pop(tile);
});
$("build-next").addEventListener("click", () => {
  if (isBuilt() && canTurn(1)) openBuild(index + 1);
  else leaveTo(index);
});
