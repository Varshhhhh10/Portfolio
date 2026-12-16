// Runs the hand-drawn agent loop: a dot visits each step, the step lights up,
// and a failed check sends it round again. Coordinates are loop.jpeg pixels.
(() => {
  const box = document.querySelector(".loop");
  const art = box.querySelector(".real > span");
  const ink = art && art.querySelector(".photo");
  if (!ink || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const X = 48, Y = 168, W = 1471, H = 1091;
  const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const steps = [
    { word: rect(540, 168, 820, 300), note: "Break the task into steps",
      arrow: [[836, 270], [1235, 270], [1235, 605], [1145, 605], [1110, 520], [1040, 420], [960, 360], [836, 315]],
      path: "M845 290C990 300 1090 420 1205 580" },
    { word: rect(1160, 620, 1519, 760), note: "Find the right context",
      arrow: [[1230, 860], [1295, 860], [1295, 1225], [828, 1225], [828, 1165], [1000, 1120], [1130, 1040], [1215, 940]],
      path: "M1270 875C1240 1090 1090 1150 845 1197" },
    { word: rect(525, 1120, 725, 1259), note: "Use tools, do the work",
      arrow: rect(205, 750, 462, 1205),
      path: "M445 1193C300 1110 190 960 243 765" },
    { word: rect(48, 590, 425, 715), note: "Check it against the goal",
      arrow: rect(180, 300, 470, 566),
      path: "M195 555C200 440 310 340 455 318" },
  ];

  const part = (points) => {
    const el = ink.cloneNode();
    el.classList.add("part");
    const pct = points.map(([x, y]) => [(x - X) / W * 100, (y - Y) / H * 100]);
    el.style.clipPath = `polygon(${pct.map(([x, y]) => `${x}% ${y}%`).join()})`;
    const mid = (i) => (Math.min(...pct.map((p) => p[i])) + Math.max(...pct.map((p) => p[i]))) / 2;
    el.style.transformOrigin = `${mid(0)}% ${mid(1)}%`;
    return el;
  };
  const verdict = part(rect(595, 510, 980, 910));
  const svgPath = (d) => {
    const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
    p.setAttribute("d", d);
    return p;
  };
  steps.forEach((s, i) => {
    s.wordEl = part(s.word);
    s.arrowEl = part(s.arrow);
    s.track = svgPath(s.path);
    s.hit = document.createElement("span");
    s.hit.className = "step";
    s.hit.dataset.note = s.note;
    const [[x0, y0], , [x1, y1]] = s.word;
    s.hit.style.cssText = `left:${(x0 - X) / W * 100}%;top:${(y0 - Y) / H * 100}%;width:${(x1 - x0) / W * 100}%;height:${(y1 - y0) / H * 100}%`;
    s.hit.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { held = true; enter(i, "word"); } });
    s.hit.addEventListener("pointerleave", () => { held = false; });
    box.append(s.hit);
  });
  art.replaceChildren(...steps.flatMap((s) => [s.wordEl, s.arrowEl]), verdict);
  const all = [...art.children];
  const dot = box.querySelector(".token");

  const TIME = { word: 520, verdict: 1100, arrow: 1050 };
  let now = { i: 0, phase: "word", spent: 0 };
  let held = false, last = 0, frame = 0;

  function enter(i, phase) {
    now = { i, phase, spent: 0 };
    const s = steps[i];
    const lit = { word: s.wordEl, arrow: s.arrowEl, verdict }[phase];
    all.forEach((el) => el.classList.toggle("lit", el === lit || (phase === "verdict" && el === s.wordEl)));
    verdict.classList.toggle("shake", phase === "verdict");
    dot.style.opacity = phase === "arrow" ? 1 : 0;
  }

  function tick(t) {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(50, t - (last || t));
    last = t;
    if (held) return;
    now.spent += dt;
    const p = Math.min(1, now.spent / TIME[now.phase]);
    if (now.phase === "arrow") {
      const { track } = steps[now.i];
      const eased = p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2;
      const at = track.getPointAtLength(eased * track.getTotalLength());
      dot.setAttribute("cx", at.x);
      dot.setAttribute("cy", at.y);
    }
    if (p < 1) return;
    if (now.phase === "arrow") enter((now.i + 1) % steps.length, "word");
    else if (now.phase === "word" && now.i === 3) enter(3, "verdict");
    else enter(now.i, "arrow");
  }

  // The drawing sweeps in clockwise the first time it is seen, then runs while visible.
  let drawn = false;
  new IntersectionObserver(([e]) => {
    cancelAnimationFrame(frame);
    last = 0;
    if (!e.isIntersecting) return;
    const run = () => { frame = requestAnimationFrame(tick); };
    if (drawn) return run();
    drawn = true;
    art.classList.add("sweep");
    art.addEventListener("animationend", () => {
      art.classList.remove("sweep");
      enter(0, "word");
      cancelAnimationFrame(frame);
      run();
    }, { once: true });
  }, { threshold: 0.2 }).observe(box);
})();
