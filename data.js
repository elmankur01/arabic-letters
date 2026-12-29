// Все буквы приложения. Знак ـ (татвиль) показывает, с какой стороны буква соединяется.
const LETTERS = [
  {
    name: "Алиф",
    letter: "ا",
    forms: [
      { label: "отдельный", text: "ا" },
      { label: "конечный", text: "ـا" },
    ],
  },
  {
    name: "Ба",
    letter: "ب",
    forms: [
      { label: "начальный", text: "بـ" },
      { label: "срединный", text: "ـبـ" },
      { label: "конечный", text: "ـب" },
    ],
  },
  {
    name: "Та",
    letter: "ت",
    forms: [
      { label: "начальный", text: "تـ" },
      { label: "срединный", text: "ـتـ" },
      { label: "конечный", text: "ـت" },
    ],
  },
  {
    name: "Са",
    letter: "ث",
    forms: [
      { label: "начальный", text: "ثـ" },
      { label: "срединный", text: "ـثـ" },
      { label: "конечный", text: "ـث" },
    ],
  },
  {
    name: "Джим",
    letter: "ج",
    forms: [
      { label: "начальный", text: "جـ" },
      { label: "срединный", text: "ـجـ" },
      { label: "конечный", text: "ـج" },
    ],
  },
  {
    name: "Ха",
    letter: "ح",
    forms: [
      { label: "начальный", text: "حـ" },
      { label: "срединный", text: "ـحـ" },
      { label: "конечный", text: "ـح" },
    ],
  },
  {
    name: "Хо",
    letter: "خ",
    forms: [
      { label: "начальный", text: "خـ" },
      { label: "срединный", text: "ـخـ" },
      { label: "конечный", text: "ـخ" },
    ],
  },
  {
    name: "Даль",
    letter: "د",
    forms: [
      { label: "отдельный", text: "د" },
      { label: "конечный", text: "ـد" },
    ],
  },
  {
    name: "Заль",
    letter: "ذ",
    forms: [
      { label: "отдельный", text: "ذ" },
      { label: "конечный", text: "ـذ" },
    ],
  },
  {
    name: "Ра",
    letter: "ر",
    forms: [
      { label: "отдельный", text: "ر" },
      { label: "конечный", text: "ـر" },
    ],
  },
  {
    name: "Зайн",
    letter: "ز",
    forms: [
      { label: "отдельный", text: "ز" },
      { label: "конечный", text: "ـز" },
    ],
  },
  {
    name: "Син",
    letter: "س",
    forms: [
      { label: "начальный", text: "سـ" },
      { label: "срединный", text: "ـسـ" },
      { label: "конечный", text: "ـس" },
    ],
  },
  {
    name: "Шин",
    letter: "ش",
    forms: [
      { label: "начальный", text: "شـ" },
      { label: "срединный", text: "ـشـ" },
      { label: "конечный", text: "ـش" },
    ],
  },
  {
    name: "Сод",
    letter: "ص",
    forms: [
      { label: "начальный", text: "صـ" },
      { label: "срединный", text: "ـصـ" },
      { label: "конечный", text: "ـص" },
    ],
  },
  {
    name: "Дод",
    letter: "ض",
    forms: [
      { label: "начальный", text: "ضـ" },
      { label: "срединный", text: "ـضـ" },
      { label: "конечный", text: "ـض" },
    ],
  },
  {
    name: "То",
    letter: "ط",
    forms: [
      { label: "начальный", text: "طـ" },
      { label: "срединный", text: "ـطـ" },
      { label: "конечный", text: "ـط" },
    ],
  },
  {
    name: "Зо",
    letter: "ظ",
    forms: [
      { label: "начальный", text: "ظـ" },
      { label: "срединный", text: "ـظـ" },
      { label: "конечный", text: "ـظ" },
    ],
  },
  {
    name: "Айн",
    letter: "ع",
    forms: [
      { label: "начальный", text: "عـ" },
      { label: "срединный", text: "ـعـ" },
      { label: "конечный", text: "ـع" },
    ],
  },
  {
    name: "Гайн",
    letter: "غ",
    forms: [
      { label: "начальный", text: "غـ" },
      { label: "срединный", text: "ـغـ" },
      { label: "конечный", text: "ـغ" },
    ],
  },
  {
    name: "Фа",
    letter: "ف",
    forms: [
      { label: "начальный", text: "فـ" },
      { label: "срединный", text: "ـفـ" },
      { label: "конечный", text: "ـف" },
    ],
  },
  {
    name: "Каф",
    letter: "ق",
    forms: [
      { label: "начальный", text: "قـ" },
      { label: "срединный", text: "ـقـ" },
      { label: "конечный", text: "ـق" },
    ],
  },
  {
    name: "Кяф",
    letter: "ك",
    forms: [
      { label: "начальный", text: "كـ" },
      { label: "срединный", text: "ـكـ" },
      { label: "конечный", text: "ـك" },
    ],
  },
  {
    name: "Лям",
    letter: "ل",
    forms: [
      { label: "начальный", text: "لـ" },
      { label: "срединный", text: "ـلـ" },
      { label: "конечный", text: "ـل" },
    ],
  },
  {
    name: "Мим",
    letter: "م",
    forms: [
      { label: "начальный", text: "مـ" },
      { label: "срединный", text: "ـمـ" },
      { label: "конечный", text: "ـم" },
    ],
  },
  {
    name: "Нун",
    letter: "ن",
    forms: [
      { label: "начальный", text: "نـ" },
      { label: "срединный", text: "ـنـ" },
      { label: "конечный", text: "ـن" },
    ],
  },
  {
    name: "Ха лёгкая",
    letter: "ه",
    forms: [
      { label: "начальный", text: "هـ" },
      { label: "срединный", text: "ـهـ" },
      { label: "конечный", text: "ـه" },
    ],
  },
  {
    name: "Вав",
    letter: "و",
    forms: [
      { label: "отдельный", text: "و" },
      { label: "конечный", text: "ـو" },
    ],
  },
  {
    name: "Йа",
    letter: "ي",
    forms: [
      { label: "начальный", text: "يـ" },
      { label: "срединный", text: "ـيـ" },
      { label: "конечный", text: "ـي" },
    ],
  },
];

// В уроке четыре буквы по порядку алфавита
const LESSON_SIZE = 4;

// Похожие буквы: из них в первую очередь берутся неверные варианты в тесте
const SIMILAR = [
  ["ب", "ت", "ث", "ن", "ي"],
  ["ج", "ح", "خ"],
  ["د", "ذ"],
  ["ر", "ز"],
  ["س", "ش"],
  ["ص", "ض"],
  ["ط", "ظ"],
  ["ع", "غ"],
  ["ف", "ق"],
];

// Слова открываются после последнего урока
const WORDS = [
  { translation: "дверь", text: "باب" },
  { translation: "дом", text: "بيت" },
  { translation: "книга", text: "كتاب" },
  { translation: "ручка", text: "قلم" },
  { translation: "солнце", text: "شمس" },
  { translation: "луна", text: "قمر" },
  { translation: "вода", text: "ماء",
    sign: "ء", note: "хамза, короткая остановка голоса. В 28 букв не входит." },
  { translation: "хлеб", text: "خبز" },
  { translation: "мечеть", text: "مسجد" },
  { translation: "школа", text: "مدرسة",
    sign: "ة", note: "та марбута. Стоит только в конце слова, обычно слышится «а»." },
];
