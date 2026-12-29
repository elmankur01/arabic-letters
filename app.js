function el(tag, className, text = "") {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function arabic(text, className = "") {
  const node = el("span", `ar ${className}`, text);
  node.lang = "ar";
  node.dir = "rtl";
  return node;
}

function formBox(form) {
  const box = el("span", "form");
  box.append(arabic(form.text), el("span", "label", form.label));
  return box;
}

// Когда под пальцем появляется другая кнопка, второе касание из двойного
// не должно её нажать. Клавиатуру (detail === 0) не задерживаем.
let changedAt = -Infinity;
const buttonsChanged = () => { changedAt = performance.now(); };

document.addEventListener("click", (e) => {
  if (e.isTrusted && e.detail !== 0 && performance.now() - changedAt < 350) {
    e.preventDefault();
    e.stopPropagation();
  }
}, true);

function openScreen(name, title) {
  buttonsChanged();
  // Один шаг истории на всё, что глубже главного экрана: «Назад» вернёт к урокам
  if (name !== "home" && !history.state?.inner) history.pushState({ inner: true }, "");
  for (const s of document.querySelectorAll(".screen")) s.hidden = s.id !== `screen-${name}`;
  $("home").hidden = name === "home";
  $("title").textContent = title;
  $("counter").textContent = "";
  scrollTo(0, 0);
  $("title").focus({ preventScroll: true });
}

/* ---------- Главный экран ---------- */

let lesson = null; // номер урока; null — вне урока

function lessonStatus(n) {
  const best = progress.best[n];
  if (isPassed(n)) return `Верно ${best} из ${QUESTIONS}`;
  if (!isOpen(n)) return `После урока ${n}`;
  return best ? `Лучшее: ${best} из ${QUESTIONS}` : "Начните";
}

function homeRow({ mark, tone, title, status, sample, open, passed = false, onOpen }) {
  const row = el("button", `lesson paper${passed ? " passed" : ""}`);
  row.type = "button";
  row.disabled = !open;
  const text = el("span", "lesson-text");
  text.append(el("span", "lesson-title", title), el("span", "label", status));
  row.style.setProperty("--tone", tone);
  const star = el("span", "star");
  star.append(el("span", "", mark));
  star.setAttribute("aria-hidden", "true");
  row.append(star, text, arabic(sample, "lesson-letters"));
  row.addEventListener("click", onOpen);
  return row;
}

// 1 буква, 2 буквы, 5 букв
const RULES = new Intl.PluralRules("ru");
const plural = (n, one, few, many) => ({ one, few }[RULES.select(n)] ?? many);

// Главная кнопка ведёт к первому непройденному уроку
function nextStep() {
  const n = progress.best.findIndex((_, i) => !isPassed(i));
  if (n < 0) return { label: "Читать слова", letters: [WORDS[0].text], go: startWords };
  const fresh = n === 0 && !progress.best[0];
  return { label: `${fresh ? "Начать" : "Продолжить"}: урок ${n + 1}`, letters: lessonLetters(n).map((l) => l.letter), go: () => startCards(n) };
}

function statBox(value, label) {
  const box = el("div", "stat");
  box.append(el("span", "stat-value", value), el("span", "label", label));
  return box;
}

function showHome() {
  openScreen("home", "Арабский с букв");
  drawHome();
  showRing(true);
}

function drawHome() {
  syncProgress();
  const hard = hardLetters().length;
  const days = daysInRow();
  $("stats").replaceChildren(
    statBox(hard, plural(hard, "трудная буква", "трудные буквы", "трудных букв")),
    statBox(days, plural(days, "день подряд", "дня подряд", "дней подряд")));
  const step = nextStep();
  $("start-label").textContent = step.label;
  $("start-letters").replaceChildren(...step.letters.map((text) => {
    const letter = document.createElement("span");
    letter.textContent = text;
    return letter;
  }));
  $("hard").textContent = hard ? `Повторить трудные: ${hard}` : "Трудные буквы";

  const rows = Array.from({ length: LESSON_COUNT }, (_, n) => homeRow({
    mark: n + 1,
    tone: LESSON_TONES[n],
    title: `Урок ${n + 1}`,
    status: lessonStatus(n),
    sample: lessonLetters(n).map((l) => l.letter).join(" "),
    open: isOpen(n),
    passed: isPassed(n),
    onOpen: () => startCards(n),
  }));
  rows.push(homeRow({
    mark: "◆",
    tone: "#3d3024",
    title: "Слова",
    status: wordsOpen() ? `${WORDS.length} слов` : `После урока ${LESSON_COUNT}`,
    sample: WORDS[0].text,
    open: wordsOpen(),
    onOpen: startWords,
  }));
  $("lessons").replaceChildren(...rows);
}

$("home").addEventListener("click", () => {
  if (history.state?.inner) history.back();
  else showHome();
});
addEventListener("popstate", showHome);
$("all").addEventListener("click", () => startCards(null));
$("hard").addEventListener("click", showHard);
$("start").addEventListener("click", () => nextStep().go());

// Приложение могли оставить открытым до следующего дня
document.addEventListener("visibilitychange", () => {
  if (document.hidden || $("screen-home").hidden) return;
  drawHome();
  showRing(false);
});

function startOver() {
  resetProgress();
  showHome();
}

$("reset").addEventListener("click", () => {
  const dialog = $("reset-dialog");
  if (dialog.showModal) dialog.showModal();
  // iPhone до iOS 15.4 не умеет <dialog>: спрашиваем обычным окном
  else if (confirm("Начать заново? Результаты уроков, трудные буквы и дни подряд сотрутся.")) startOver();
});
$("reset-dialog").addEventListener("close", () => {
  if ($("reset-dialog").returnValue !== "yes") return;
  $("reset-dialog").returnValue = "";
  startOver();
});

/* ---------- Карточки букв и слов ---------- */

const card = $("card");
let deck = [];
let index = 0;
let deckTitle = "";

function openDeck(items, title) {
  deck = items;
  deckTitle = title;
  openScreen("cards", title);
  showCard(0);
}

function startCards(n) {
  lesson = n;
  const items = n === null ? LETTERS : lessonLetters(n);
  openDeck(items.map((l) => ({ text: l.letter, answer: l.name, forms: l.forms })),
    n === null ? "Все буквы" : `Урок ${n + 1}`);
}

function startWords() {
  lesson = null;
  openDeck(WORDS.map((w) => ({ text: w.text, answer: w.translation, parts: [...w.text], sign: w.sign, note: w.note })), "Слова");
}

function showCard(i) {
  if (i < 0 || i >= deck.length) return;
  index = i;
  const item = deck[i];
  const last = i === deck.length - 1;
  const focused = document.activeElement;
  $("letter").textContent = item.text;
  $("letter").classList.toggle("word", Boolean(item.parts));
  $("parts").replaceChildren(...(item.parts || []).map((p) => arabic(p, "part")));
  $("parts").hidden = !item.parts;
  $("hint").textContent = `Нажмите, чтобы увидеть ${item.parts ? "перевод" : "название"}`;
  $("name").textContent = item.answer;
  $("forms").replaceChildren(...(item.forms || []).map(formBox));
  $("forms-hint").hidden = !item.forms;
  // Знак, которого нет среди 28 букв, поясняем прямо на карточке слова
  $("note").hidden = !item.note;
  $("note").replaceChildren(...(item.note ? [arabic(item.sign), ` ${item.note}`] : []));
  $("extra").textContent = item.parts ? "Собрать слово" : "Обвести букву";
  $("counter").textContent = `${i + 1} из ${deck.length}`;
  $("deck").dataset.left = Math.min(2, deck.length - 1 - i); // сколько карточек видно под верхней
  $("prev").disabled = i === 0;
  $("next").disabled = last && lesson === null;
  $("next").textContent = last && lesson !== null ? "К тесту" : "Вперёд";
  if (last) buttonsChanged();
  card.setAttribute("aria-expanded", "false");
  // Нажатая кнопка погасла: иначе клавиатура потеряла бы место на странице
  if (focused.disabled) card.focus({ preventScroll: true });
}

// Перелистнуть: 1 — вперёд, -1 — назад
const canTurn = (dir) => index + dir >= 0 && index + dir < deck.length;

function turnCard(dir) {
  if (canTurn(dir)) throwCard(card, dir, () => showCard(index + dir));
}

$("prev").addEventListener("click", () => turnCard(-1));
$("next").addEventListener("click", () => {
  if (canTurn(1)) turnCard(1);
  else startQuiz();
});

document.addEventListener("keydown", (e) => {
  if ($("screen-cards").hidden) return;
  if (e.key === "ArrowLeft") turnCard(-1);
  if (e.key === "ArrowRight") turnCard(1);
  const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
  const forms = [...$("forms").children];
  if (!step || !forms.length || card.getAttribute("aria-expanded") !== "true") return;
  e.preventDefault();
  // По кругу: сама буква, затем каждый вид
  const now = forms.findIndex((f) => f.classList.contains("chosen")) + 1;
  const next = (now + step + forms.length + 1) % (forms.length + 1);
  enlargeForm(next ? forms[next - 1] : null);
});

// Карточка идёт за пальцем: влево — вперёд, вправо — назад
let start = null;
let swiped = false;

card.addEventListener("pointerdown", (e) => {
  start = { x: e.clientX, y: e.clientY };
  swiped = false;
});
card.addEventListener("pointermove", (e) => {
  if (!start) return;
  // Кнопку мыши отпустили за пределами карточки
  if (e.pointerType === "mouse" && !e.buttons) {
    start = null;
    return springBack(card);
  }
  const dx = e.clientX - start.x;
  if (!swiped && Math.abs(dx) < 10) return;
  if (!swiped) card.setPointerCapture(e.pointerId);
  swiped = true;
  // Листать некуда — карточка поддаётся туго
  card.style.transform = lean(canTurn(dx < 0 ? 1 : -1) ? dx : dx * 0.2);
});
card.addEventListener("pointercancel", () => {
  start = null;
  springBack(card);
});
card.addEventListener("pointerup", (e) => {
  if (!start) return;
  const dx = e.clientX - start.x;
  const dy = e.clientY - start.y;
  start = null;
  const dir = dx < 0 ? 1 : -1;
  if (swiped && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) && canTurn(dir)) turnCard(dir);
  else springBack(card);
});

card.addEventListener("click", (e) => {
  // После свайпа браузер присылает ещё и click — он не должен открыть ответ.
  // У нажатия с клавиатуры detail равен 0, его не пропускаем.
  if (swiped && e.detail !== 0) { swiped = false; return; }
  const open = card.getAttribute("aria-expanded") === "true";
  const form = open && e.target.closest(".form");
  if (form) return enlargeForm(form);
  enlargeForm(null);
  card.setAttribute("aria-expanded", String(!open));
  if (!open) markToday();
});

// Нажатый вид показывается крупно; второе нажатие возвращает саму букву
function enlargeForm(form) {
  const off = !form || form.classList.contains("chosen");
  for (const f of $("forms").children) f.classList.toggle("chosen", f === form && !off);
  const text = off ? deck[index].text : form.querySelector(".ar").textContent;
  if ($("letter").textContent === text) return;
  $("letter").textContent = text;
  pop($("letter"));
}

/* ---------- Трудные буквы ---------- */

function showHard() {
  openScreen("hard", "Трудные буквы");
  const hard = hardLetters();
  $("hard-message").textContent = hard.length
    ? `Буква перестаёт быть трудной после ${STREAK} верных ответов подряд.`
    : "Трудных букв сейчас нет. Сюда попадают буквы, в которых была ошибка.";
  $("hard-list").replaceChildren(...hard.map((l) => {
    const box = el("div", "form");
    box.append(arabic(l.letter), el("strong", "", l.name),
      el("span", "label", `ошибок: ${statOf(l).errors}`),
      el("span", "label", `подряд: ${statOf(l).streak} из ${STREAK}`));
    return box;
  }));
  $("hard-start").hidden = !hard.length;
}

$("hard-start").addEventListener("click", () => {
  // В другой вкладке прогресс могли сбросить
  syncProgress();
  if (!hardLetters().length) return showHard();
  lesson = null;
  startQuiz();
});

/* ---------- Тест ---------- */

let session = null;
let question = null;
let upcoming = null; // следующий вопрос, выбирается сразу после ответа
let asked = 0;
let score = 0;
let missed = new Set();

function startQuiz() {
  session = startSession(lesson);
  asked = 0;
  score = 0;
  missed = new Set();
  openScreen("quiz", lesson === null ? "Трудные" : `Урок ${lesson + 1}: тест`);
  upcoming = nextQuestion(session);
  showQuestion();
}

function showQuestion() {
  question = upcoming;
  const { item, ask, options, counted } = question;
  const byName = ask === "name";
  if (counted) asked++;
  if (lesson === null) $("counter").textContent = `Осталось ${hardLetters().length}`;
  else $("counter").textContent = counted ? `${asked} из ${QUESTIONS}` : "Повторение";
  $("quiz-bar").hidden = lesson === null;
  $("quiz-bar").firstElementChild.style.transform = `scaleX(${asked / QUESTIONS})`;
  $("question").classList.remove("open");
  $("task").textContent = byName ? "Как называется буква?" : "Найдите букву";
  $("prompt").replaceChildren(byName ? arabic(item.letter, "big") : el("span", "name ask-name", item.name));
  $("verdict").textContent = "";
  $("continue").classList.add("waiting");
  $("options").replaceChildren(...options.map((option) => {
    const b = el("button", "btn option");
    b.type = "button";
    b.append(byName ? el("span", "", option.name) : arabic(option.letter));
    b.addEventListener("click", () => answer(option));
    return b;
  }));
  $("task").focus({ preventScroll: true });
}

function answer(chosen) {
  const { item, options, counted } = question;
  const right = chosen === item;
  const wasHard = isHard(item);
  recordAnswer(item, right);
  [...$("options").children].forEach((b, i) => {
    b.disabled = true;
    if (options[i] === item) b.classList.add("right");
    else if (options[i] === chosen) b.classList.add("wrong");
  });
  if (right) {
    if (counted) score++;
    const button = $("options").children[options.indexOf(item)];
    pop(button);
    burst(button);
    if (!wasHard) $("verdict").textContent = "Верно";
    else if (isHard(item)) $("verdict").textContent = `Верно: ${statOf(item).streak} из ${STREAK} подряд`;
    else $("verdict").textContent = "Верно. Буква больше не трудная";
  } else {
    missed.add(item);
    noteMistake(session, question);
    // Показываем верную букву целиком; дальше — только по кнопке, без таймера
    const forms = el("div", "forms");
    forms.dir = "rtl";
    forms.append(...item.forms.map(formBox));
    $("question").classList.add("open");
    $("task").textContent = "Верный ответ";
    $("prompt").replaceChildren(arabic(item.letter, "big"), el("span", "name", item.name), forms);
    $("verdict").replaceChildren(
      "Вы выбрали: ", arabic(chosen.letter), ` ${chosen.name}`);
  }
  // Все 12 оценок уже есть: сохраняем сразу, даже если уйдут, не открыв результат
  if (lesson !== null && asked === QUESTIONS) saveScore(lesson, score);
  upcoming = nextQuestion(session);
  $("continue").textContent = upcoming ? "Дальше" : "Результат";
  $("continue").classList.remove("waiting");
  $("continue").focus({ preventScroll: true });
}

$("continue").addEventListener("click", () => {
  if (upcoming) showQuestion();
  else if (lesson === null) showHard();
  else showResult();
});

/* ---------- Результат ---------- */

function showResult() {
  saveScore(lesson, score);
  const passed = score >= PASS;
  const hasNext = lesson < LESSON_COUNT - 1;
  openScreen("result", `Урок ${lesson + 1}: результат`);
  $("result-star").style.setProperty("--tone", passed ? LESSON_TONES[lesson] : "#cdb58d");
  $("result-star").firstElementChild.textContent = passed ? "✓" : lesson + 1;
  $("score").textContent = `Верно ${score} из ${QUESTIONS}`;
  if (!passed) {
    $("message").textContent = isPassed(lesson)
      ? "Урок уже пройден раньше, прогресс сохранён."
      : `Чтобы пройти урок, нужно ${PASS} верных. Посмотрите карточки и попробуйте ещё раз.`;
  } else {
    $("message").textContent = hasNext ? `Урок пройден. Урок ${lesson + 2} открыт.` : "Все семь уроков пройдены. Слова открыты.";
  }
  $("review").replaceChildren();
  if (missed.size) {
    const list = el("div", "forms");
    list.dir = "rtl";
    list.append(...LETTERS.filter((l) => missed.has(l)).map((l) => {
      const box = el("span", "form");
      box.append(arabic(l.letter), el("span", "label", l.name));
      return box;
    }));
    $("review").append(el("p", "label", "Стоит повторить"), list);
  }
  $("go-next").textContent = hasNext ? "Следующий урок" : "К словам";
  $("go-next").hidden = !isPassed(lesson);
  if (passed) burst($("score"), true);
}

$("go-next").addEventListener("click", () => {
  if (lesson < LESSON_COUNT - 1) startCards(lesson + 1);
  else startWords();
});
$("again-cards").addEventListener("click", () => startCards(lesson));
$("again-quiz").addEventListener("click", startQuiz);

if (matchMedia("(hover: hover)").matches) $("forms-hint").textContent = "Нажмите на вид или клавиши ↑ ↓, чтобы увеличить";
// После перезагрузки мы снова на главном экране: лишний шаг «Назад» не нужен
if (history.state?.inner) history.replaceState(null, "");
showHome();
