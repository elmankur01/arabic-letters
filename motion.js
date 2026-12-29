const $ = (id) => document.getElementById(id);

// Движение. Идеи с bencho.dev/finds, код свой:
//   карточка кренится за броском — «The cards lean into the throw», Sandeep
//   залп, который не повторяется — «A like that never repeats», Charles Patterson
//   упругая отдача — «Stepper that gives», Vishal Paliwal
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const SPRING = "cubic-bezier(0.2, 1.5, 0.4, 1)";

const lean = (dx) => `translateX(${dx}px) rotate(${dx * 0.03}deg)`;

function springBack(node) {
  const from = node.style.transform;
  node.style.transform = "";
  if (from && !calm.matches) {
    node.animate([{ transform: from }, { transform: "none" }], { duration: 380, easing: SPRING });
  }
}

// По таймеру, а не по концу анимации: Safari может её приостановить, и копия повисла бы на экране
const removeSoon = (node, time) => setTimeout(() => node.remove(), time + 40);

// Старая карточка улетает копией, а настоящая сразу показывает новое содержимое.
// change() меняет содержимое; dir: 1 — вперёд (улетает влево), -1 — назад.
function throwCard(node, dir, change) {
  const from = node.style.transform || "none";
  node.style.transform = "";
  if (calm.matches) return change();

  // При быстром листании карточка ещё растёт: меряем её полный размер
  for (const a of node.getAnimations()) a.cancel();
  const box = node.getBoundingClientRect();
  const ghost = node.cloneNode(true);
  ghost.inert = true;
  ghost.setAttribute("aria-hidden", "true");
  Object.assign(ghost.style, {
    position: "fixed", zIndex: 1, margin: 0, pointerEvents: "none",
    left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px`,
  });
  // В конце body: getElementById по-прежнему находит настоящую карточку
  document.body.append(ghost);
  ghost.animate([{ transform: from }, { transform: lean(-dir * (innerWidth + 60)) }],
    { duration: 260, easing: "ease-in", fill: "forwards" });
  removeSoon(ghost, 260);

  change();
  node.animate([{ transform: "scale(0.94)", opacity: 0.4 }, { transform: "none", opacity: 1 }],
    { duration: 320, easing: "ease-out" });
}

// Ромбики — как точки над арабскими буквами. Число, размах и темп каждый раз другие.
function burst(node, big = false) {
  if (calm.matches) return;
  const box = node.getBoundingClientRect();
  const random = (min, max) => min + Math.random() * (max - min);
  const count = Math.round(random(8, 14)) * (big ? 2 : 1);
  const reach = random(50, 90) * (big ? 1.8 : 1);
  const turn = random(0, 360);

  for (let i = 0; i < count; i++) {
    const dot = document.createElement("i");
    dot.className = `dot dot-${i % 3}`;
    dot.style.left = `${box.left + box.width / 2}px`;
    dot.style.top = `${box.top + box.height / 2}px`;
    document.body.append(dot);
    const angle = (turn + (360 / count) * i + random(-14, 14)) * Math.PI / 180;
    const far = reach * random(0.6, 1.2);
    const x = Math.cos(angle) * far;
    const y = Math.sin(angle) * far;
    const time = random(650, 950);
    dot.animate([
      { transform: "rotate(45deg) scale(0.3)", opacity: 1, easing: "ease-out" },
      { transform: `translate(${x}px, ${y}px) rotate(45deg) scale(${random(0.7, 1.3)})`, opacity: 1, offset: 0.5, easing: "ease-in" },
      { transform: `translate(${x * 1.1}px, ${y * 1.1 + 18}px) rotate(45deg) scale(0)`, opacity: 0 },
    ], { duration: time, fill: "forwards" });
    removeSoon(dot, time);
  }
}

function shake(node) {
  if (calm.matches) return;
  node.animate([0, -7, 6, -4, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 320 });
}

function pop(node) {
  if (calm.matches) return;
  node.animate([{ transform: "scale(0.94)" }, { transform: "none" }], { duration: 420, easing: SPRING });
}
