// Правила уроков и составление теста. Экранов здесь нет, они в app.js.
const QUESTIONS = 12;
const PASS = 10;
const OPTIONS = 4;
const EARLY_LESSONS = 2; // в этих уроках среди вариантов всегда есть неизученная буква

const LESSON_COUNT = LETTERS.length / LESSON_SIZE;
const lessonLetters = (n) => LETTERS.slice(n * LESSON_SIZE, (n + 1) * LESSON_SIZE);
const lessonOf = (item) => Math.floor(LETTERS.indexOf(item) / LESSON_SIZE);

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Перемешивает так, чтобы соседние элементы не совпадали
function shuffleApart(list, key) {
  let a;
  do a = shuffle(list);
  while (a.some((x, i) => i > 0 && key(x) === key(a[i - 1])));
  return a;
}

function wrongOptions(item, lesson) {
  const group = SIMILAR.find((g) => g.includes(item.letter)) || [];
  const similar = LETTERS.filter((l) => l !== item && group.includes(l.letter));
  const picked = shuffle(similar).slice(0, OPTIONS - 1);

  // Похожих не хватило: добираем из изученных букв и букв следующего урока
  const known = LETTERS.slice(0, (lesson + 1) * LESSON_SIZE);
  const upcoming = lessonLetters(lesson + 1);
  const rest = (list) => shuffle(list.filter((l) => l !== item && !picked.includes(l)));

  if (lesson < EARLY_LESSONS && picked.length < OPTIONS - 1 && picked.every((l) => known.includes(l))) {
    picked.push(rest(upcoming)[0]);
  }
  picked.push(...rest([...known, ...upcoming]).slice(0, OPTIONS - 1 - picked.length));
  return shuffle(picked);
}

// План урока: каждая буква трижды, вопросов каждого вида поровну.
// ask: что выбирают — название или букву
function lessonPlan(lesson) {
  const plan = shuffle(lessonLetters(lesson)).flatMap((item, i) =>
    (i % 2 ? ["name", "name", "letter"] : ["name", "letter", "letter"]).map((ask) => ({ item, ask })));
  return shuffleApart(plan, (q) => q.item);
}

/* ---------- Ход теста ---------- */

// lesson === null — повторение трудных букв
function startSession(lesson) {
  return {
    lesson,
    queue: lesson === null ? [] : lessonPlan(lesson),
    step: 0,
    last: null,          // буква предыдущего вопроса
    place: -1,           // место верного ответа в предыдущем вопросе
    waiting: new Map(),  // буква с ошибкой -> номер вопроса, где была ошибка
    askedAt: new Map(),
  };
}

const RETURN_FROM = 3; // между ошибкой и возвратом буквы два других вопроса...
const RETURN_TO = 4;   // ...или три

function returningLetter(s) {
  const [first] = s.waiting; // самая давняя ошибка
  if (!first) return null;
  const [item, failedAt] = first;
  const age = s.step - failedAt;
  const canWait = s.lesson === null || s.queue.length > 0;
  if (age >= RETURN_TO) return item;
  return age >= RETURN_FROM && !(canWait && Math.random() < 0.5) ? item : null;
}

function pickLetter(s) {
  const free = (l) => l !== s.last && !s.waiting.has(l);
  const any = (list) => shuffle(list.filter(free))[0];

  const back = returningLetter(s);
  if (back) return back;

  if (s.lesson !== null) {
    if (!s.queue.length && !s.waiting.size) return null;
    // Если свободных в плане нет, вопрос вне счёта разделяет ошибку и возврат
    return s.queue.find((q) => free(q.item))?.item ?? any(lessonLetters(s.lesson));
  }

  const hard = hardLetters();
  if (!hard.length) return null;
  const longestAgo = shuffle(hard.filter(free))
    .sort((a, b) => (s.askedAt.get(a) ?? -1) - (s.askedAt.get(b) ?? -1))[0];
  const studied = LETTERS.slice(0, (Math.max(...hard.map(lessonOf)) + 1) * LESSON_SIZE);
  return longestAgo ?? any(studied);
}

// Следующий вопрос или null, если тест окончен.
// counted: вопрос из двенадцати; остальные — повторение и на оценку не влияют
function nextQuestion(s) {
  const item = pickLetter(s);
  if (!item) return null;
  const planned = s.queue.findIndex((q) => q.item === item);
  const counted = planned >= 0;
  const ask = counted ? s.queue.splice(planned, 1)[0].ask : shuffle(["name", "letter"])[0];

  const options = wrongOptions(item, lessonOf(item));
  s.place = shuffle([0, 1, 2, 3].filter((p) => p !== s.place))[0];
  options.splice(s.place, 0, item);

  s.waiting.delete(item);
  s.askedAt.set(item, s.step);
  s.last = item;
  s.step++;
  return { item, ask, options, counted };
}

function noteMistake(s, question) {
  // Когда 12 вопросов урока заданы, ошибка в повторении тест уже не удлиняет:
  // буква остаётся в трудных
  const onlyRepeats = s.lesson !== null && !s.queue.length && !question.counted;
  if (!onlyRepeats) s.waiting.set(question.item, s.step - 1);
}
