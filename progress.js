// Прогресс ученика. Всё лежит в localStorage одной записью.
const STORE = "arabic-letters";
const OLD_STORE = "arabic-letters-best"; // так результаты уроков хранились раньше
const STREAK = 3; // столько верных подряд снимают с буквы отметку «трудная»

let progress = loadProgress();

function readStore(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}

// Каждое поле проверяется отдельно: испорченное заменяется нулём, остальные сохраняются
function loadProgress() {
  const saved = readStore(STORE) ?? { best: readStore(OLD_STORE) };
  const count = (value, max = 1e6) => (Number.isInteger(value) && value >= 0 && value <= max ? value : 0);
  const letters = {};
  for (const { letter } of LETTERS) {
    const s = saved.letters?.[letter];
    letters[letter] = { errors: count(s?.errors), streak: count(s?.streak) };
  }
  return {
    best: Array.from({ length: LESSON_COUNT }, (_, i) => count(saved.best?.[i], QUESTIONS)),
    letters,
    lastDay: count(saved.lastDay),
    days: count(saved.days),
  };
}

let stored = true; // удалась ли последняя запись

function saveProgress() {
  // Если хранилище недоступно, прогресс проживёт до закрытия страницы
  try {
    localStorage.setItem(STORE, JSON.stringify(progress));
    stored = true;
  } catch { stored = false; }
}

// Приложение может быть открыто в двух вкладках. Перед каждым изменением берём
// свежую запись, чтобы не затереть сделанное в другой вкладке.
function syncProgress() {
  if (stored && readStore(STORE)) progress = loadProgress();
}

// Другая вкладка сохранила прогресс или начала заново
addEventListener("storage", (e) => {
  if (e.key === STORE || e.key === null) progress = loadProgress();
});

function resetProgress() {
  try {
    localStorage.removeItem(STORE);
    localStorage.removeItem(OLD_STORE);
  } catch { /* ничего */ }
  progress = loadProgress();
}

/* ---------- Уроки ---------- */

const isPassed = (n) => progress.best[n] >= PASS;
const isOpen = (n) => n === 0 || isPassed(n - 1);
const wordsOpen = () => isPassed(LESSON_COUNT - 1);

function saveScore(lesson, score) {
  syncProgress();
  progress.best[lesson] = Math.max(progress.best[lesson], score);
  saveProgress();
}

/* ---------- Буквы ---------- */

const statOf = (item) => progress.letters[item.letter];
const isHard = (item) => statOf(item).errors > 0 && statOf(item).streak < STREAK;
const hardLetters = () => LETTERS.filter(isHard);
// Выучена: урок пройден и буква не трудная
const learnedLetters = () => LETTERS.filter((l) => isPassed(lessonOf(l)) && !isHard(l));

function recordAnswer(item, right) {
  syncProgress();
  const stat = statOf(item);
  if (right) stat.streak++;
  else { stat.errors++; stat.streak = 0; }
  saveProgress(); // markToday перечитывает запись, ответ уже должен быть в ней
  markToday();
}

/* ---------- Дни подряд ---------- */

// Номер дня по часам телефона. Date.UTC здесь только считает дни между
// местными датами, чтобы перевод часов ничего не сдвигал.
function today(now = new Date()) {
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
}

function markToday() {
  syncProgress();
  const gap = today() - progress.lastDay;
  // gap === -1 бывает при перелёте на запад: серию не трогаем
  if (gap === 1) progress.days++;
  else if (gap !== 0 && gap !== -1) progress.days = 1;
  else progress.days = Math.max(progress.days, 1);
  if (gap !== -1) progress.lastDay = today();
  saveProgress();
}

function daysInRow() {
  const gap = today() - progress.lastDay;
  return gap >= -1 && gap <= 1 ? progress.days : 0;
}
