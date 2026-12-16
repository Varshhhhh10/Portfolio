// Renders captured handwriting. Each entry is either
//   { w, h, pen, strokes: [[x, y, x, y, ...], ...] }  written on the pad
//   { w, h, img: "data:image/png..." }                taken from a photo
const Hand = {
  path(p) {
    if (p.length < 6) return `M${p[0]} ${p[1]}L${p[p.length - 2] + 0.1} ${p[p.length - 1]}`;
    let d = `M${p[0]} ${p[1]}`;
    for (let i = 2; i < p.length - 2; i += 2) {
      d += `Q${p[i]} ${p[i + 1]} ${(p[i] + p[i + 2]) / 2} ${(p[i + 1] + p[i + 3]) / 2}`;
    }
    return d + `L${p[p.length - 2]} ${p[p.length - 1]}`;
  },

  mount(el, data) {
    const label = el.textContent.replace(/\s+/g, " ").trim();
    el.classList.add("real");
    el.style.aspectRatio = `${data.w} / ${data.h}`;
    const art = document.createElement("span");
    art.style.cssText = "display:block;height:100%";
    art.setAttribute("role", "img");
    art.setAttribute("aria-label", label);
    if (data.img) {
      art.innerHTML = '<span class="photo"></span>';
      art.firstChild.style.setProperty("--src", `url("${data.img}")`);
    } else {
      // Keep the line readable when the writing is shown small, as in the logo.
      const pen = Math.max(data.pen, (2.4 * data.w) / (el.clientWidth || data.w));
      art.innerHTML = `<svg viewBox="0 0 ${data.w} ${data.h}">${data.strokes
        .map((s) => `<path d="${Hand.path(s)}" stroke-width="${pen}"/>`).join("")}</svg>`;
    }
    el.replaceChildren(art);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    new IntersectionObserver((entries, seen) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      seen.disconnect();
      Hand.write(art);
    }, { threshold: 0.4 }).observe(el);
  },

  // Draws strokes one after another, in the order they were written.
  write(art) {
    const photo = art.querySelector(".photo");
    if (photo) {
      photo.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], { duration: 1400, easing: "ease-in-out" });
      return;
    }
    const paths = [...art.querySelectorAll("path")];
    const lengths = paths.map((p) => p.getTotalLength());
    const total = lengths.reduce((a, b) => a + b, 0) || 1;
    const time = Math.min(3200, 700 + total * 0.5);
    let delay = 0;
    paths.forEach((p, i) => {
      const duration = Math.max(30, (lengths[i] / total) * time);
      const gap = lengths[i] + 40;
      p.animate(
        [{ strokeDasharray: `${gap} ${gap}`, strokeDashoffset: gap }, { strokeDasharray: `${gap} ${gap}`, strokeDashoffset: 0 }],
        { duration, delay, fill: "backwards" }
      );
      delay += duration;
    });
  },

  mountAll(all) {
    document.querySelectorAll("[data-hand]").forEach((el) => {
      if (all[el.dataset.hand]) Hand.mount(el, all[el.dataset.hand]);
    });
  },
};
