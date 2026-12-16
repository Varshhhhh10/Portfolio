// Cursor effects, for mice and trackpads only. Skipped when motion is reduced.
if (matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) {
  document.documentElement.classList.add("hovers");

  // Intro: a lens over the printed name shows the handwritten one beneath.
  const name = document.querySelector("h1 .name");
  const written = (window.HANDWRITING || {}).signature;
  if (written && written.img) {
    const lens = document.createElement("span");
    lens.className = "lens";
    lens.setAttribute("aria-hidden", "true");
    lens.innerHTML = "<span></span>";
    lens.firstChild.style.setProperty("--src", `url("${written.img}")`);
    name.append(lens);
    const look = (size) => (e) => {
      const r = lens.getBoundingClientRect();
      lens.style.clipPath = `circle(${size}em at ${e.clientX - r.left}px ${e.clientY - r.top}px)`;
    };
    name.addEventListener("pointerenter", look(0));
    name.addEventListener("pointermove", look(0.72));
    name.addEventListener("pointerleave", look(0));
  }

  // Logo: writes itself again.
  const logo = document.querySelector(".logo");
  logo.addEventListener("pointerenter", () => {
    const art = logo.querySelector(".real > span");
    if (art && !art.getAnimations({ subtree: true }).length) Hand.write(art);
  });

  // Project cards: tilt towards the cursor under a moving light.
  document.querySelectorAll(".card").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.style.setProperty("--mx", `${x * 100}%`);
      card.style.setProperty("--my", `${y * 100}%`);
      card.style.setProperty("--tilt-x", `${(0.5 - y) * 9}deg`);
      card.style.setProperty("--tilt-y", `${(x - 0.5) * 11}deg`);
    });
  });

  // Project rows: ink pours in from the edge the cursor crossed.
  document.querySelectorAll(".more summary").forEach((row) => {
    const edge = (e) => {
      const r = row.getBoundingClientRect();
      row.style.setProperty("--edge", e.clientY < r.top + r.height / 2 ? "top" : "bottom");
    };
    row.addEventListener("pointerenter", edge);
    row.addEventListener("pointerleave", edge);
  });

  // Links: pulled slightly towards the cursor.
  document.querySelectorAll(".button, .link, nav a, .social a").forEach((a) => {
    a.addEventListener("pointermove", (e) => {
      const r = a.getBoundingClientRect();
      a.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.18}px ${(e.clientY - r.top - r.height / 2) * 0.25}px`;
      a.style.setProperty("--mx", `${e.clientX - r.left}px`);
      a.style.setProperty("--my", `${e.clientY - r.top}px`);
    });
    a.addEventListener("pointerleave", () => { a.style.translate = ""; });
  });

  // Skills list: a tag with the tools behind each skill trails the cursor.
  const list = document.querySelector(".big-list");
  const tag = document.createElement("div");
  tag.className = "tag";
  tag.setAttribute("aria-hidden", "true");
  document.body.append(tag);
  let mouse = { x: 0, y: 0 }, at = { x: 0, y: 0 }, frame = 0;
  const follow = () => {
    const dx = mouse.x - at.x, dy = mouse.y - at.y;
    at.x += dx * 0.16;
    at.y += dy * 0.16;
    const lean = Math.max(-14, Math.min(14, dx * 0.12));
    tag.style.transform = `translate(${at.x}px, ${at.y}px) rotate(${lean}deg)`;
    const moving = Math.abs(dx) + Math.abs(dy) > 0.3;
    frame = moving || tag.classList.contains("on") ? requestAnimationFrame(follow) : 0;
  };
  list.addEventListener("pointermove", (e) => {
    const item = e.target.closest("li");
    const x = Math.min(e.clientX + 22, innerWidth - tag.offsetWidth - 16);
    // Sits under the hovered line, so it never covers the word being read.
    mouse = { x, y: item ? item.getBoundingClientRect().bottom - 6 : mouse.y };
    if (item && !tag.classList.contains("on")) at = { ...mouse };
    if (item) tag.textContent = item.dataset.note;
    tag.classList.toggle("on", !!item);
    if (!frame) frame = requestAnimationFrame(follow);
  });
  const hide = () => tag.classList.remove("on");
  list.addEventListener("pointerleave", hide);
  addEventListener("scroll", hide, { passive: true });
}
