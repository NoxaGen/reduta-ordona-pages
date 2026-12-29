(() => {
  const quest = document.querySelector(".quest");
  const board = quest.querySelector(".quest-board");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const compact = matchMedia(
    "(max-height: 640px), (min-width: 641px) and (max-width: 960px) and (max-height: 730px)",
  );
  const slides = [...quest.querySelectorAll("article")];
  const meters = [...quest.querySelectorAll(".meter i")];
  const label = quest.querySelector(".hit-label");
  const trigger = quest.querySelector(".release");
  const counter = quest.querySelector(".chapter-counter b");
  const title = trigger.querySelector("span");
  const svg = quest.querySelector(".range");
  const part = (id) => svg.querySelector("#" + id);
  const shots = [
    { x: 644, y: 420, angle: 12, label: "Pudło", skills: [3, 2, 2] },
    { x: 728, y: 291, angle: -1, label: "4 pkt", skills: [6, 3, 4] },
    { x: 736, y: 243, angle: -3, label: "8 pkt", skills: [7, 7, 6] },
    { x: 734, y: 215, angle: -5, label: "10 pkt", skills: [10, 9, 10] },
  ];
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const pose = (shot, t) => {
    const radians = (shot.angle * Math.PI) / 180;
    const startX = 176 + 168 * Math.cos(radians);
    const startY = 178 + 168 * Math.sin(radians);
    const dx = shot.x - startX,
      dy = shot.y - startY;
    const bend = dy - dx * Math.tan(radians);
    const angle = (Math.atan2(dy + bend * (2 * t - 1), dx) * 180) / Math.PI;
    return { x: startX + dx * t, y: startY + dy * t - bend * t * (1 - t), angle };
  };
  const place = (arrow, { x, y, angle }) =>
    arrow.setAttribute("transform", `translate(${x} ${y}) rotate(${angle})`);
  const previous = shots.map((shot) => {
    const arrow = part("flying").cloneNode();
    arrow.removeAttribute("id");
    place(arrow, pose(shot, 1));
    part("landed").append(arrow);
    return arrow;
  });
  let progress = 0,
    scene = -1,
    ready = false,
    manual = false,
    frame = 0,
    animation = 0;
  function render(value) {
    progress = Math.max(0, Math.min(shots.length - 0.01, value));
    const index = Math.floor(progress);
    const shot = shots[index];
    const phase = progress - index;
    const flight = clamp((phase - 0.16) / 0.49);
    const release = Math.sin((Math.PI / 2) * clamp((phase - 0.16) / 0.065));
    const hit = flight === 1;
    if (index !== scene) {
      scene = index;
      slides.forEach((s, i) => (s.hidden = i !== index));
      counter.textContent = String(index + 1).padStart(2, "0");
      previous.forEach((arrow, i) => arrow.setAttribute("visibility", i < index ? "visible" : "hidden"));
      label.textContent = shot.label;
    }
    if (ready !== hit || title.dataset.scene !== String(index)) {
      const [before, after] = slides[index].querySelectorAll("p");
      before.hidden = hit;
      after.hidden = !hit;
      ready = hit;
      title.dataset.scene = String(index);
      title.textContent = !hit
        ? "Oddaj strzał"
        : index === shots.length - 1
          ? "Zagraj ponownie"
          : "Kolejny strzał";
      label.hidden = !hit;
    }
    const shake = hit || reduced.matches ? 0 : (1 - flight) * Math.sin(phase * 36) * (3 - index) * 0.32;
    part("aim").setAttribute("transform", "rotate(" + (shot.angle + shake) + " 176 178)");
    const tip = 262 + 43 * release;
    part("limbs").setAttribute("d", `M${tip} 43Q338 86 321 138M321 241Q338 294 ${tip} 336`);
    part("string").setAttribute("d", `M${tip} 43L${176 + 123 * release} 178 ${tip} 336`);
    part("release-hand").setAttribute("transform", "translate(" + -36 * release + " " + release * 6 + ")");
    part("forearm").setAttribute("d", `M62 190L${158 - 36 * release} ${178 + release * 6}`);
    part("nocked").setAttribute("visibility", flight ? "hidden" : "visible");
    part("flying").setAttribute("visibility", flight ? "visible" : "hidden");
    place(part("flying"), pose(shot, flight));
    const trail = Array.from({ length: 25 }, (_, i) => pose(shot, (flight * i) / 24));
    part("trail").setAttribute("d", flight ? "M" + trail.map((p) => p.x + " " + p.y).join("L") : "");
    const pulse = clamp((phase - 0.65) / 0.25);
    const ring = part("impact");
    ring.setAttribute("cx", shot.x);
    ring.setAttribute("cy", shot.y);
    ring.setAttribute("r", 16 + pulse * 55);
    ring.setAttribute("opacity", hit ? 1 - pulse : 0);
    meters.forEach((meter, i) => {
      const start = shots[index - 1]?.skills[i] ?? 1;
      const level = start + clamp(flight * 1.1) * (shot.skills[i] - start);
      meter.style.transform = "scaleX(" + level / 10 + ")";
    });
  }
  function length() {
    return quest.offsetHeight - board.offsetHeight;
  }
  function update() {
    frame = 0;
    if (manual) return;
    const value = (-quest.getBoundingClientRect().top / Math.max(1, length())) * 3.93;
    if (scene >= 0 && ((progress === 0 && value <= 0) || (progress >= 3.93 && value >= 3.93))) return;
    render(value);
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  function configure() {
    cancelAnimationFrame(animation);
    manual = reduced.matches || compact.matches;
    quest.classList.toggle("scroll-story", !manual);
    if (manual) render(progress);
    else schedule();
  }
  trigger.addEventListener("click", () => {
    const dest = ready ? (scene === 3 ? 0 : scene + 1.86) : scene + 0.86;
    if (!manual) {
      const top = scrollY + quest.getBoundingClientRect().top;
      window.scrollTo({ top: top + (length() * dest) / 3.93, behavior: dest ? "smooth" : "instant" });
      return;
    }
    cancelAnimationFrame(animation);
    if (!dest || reduced.matches) {
      render(dest);
      return;
    }
    const start = performance.now(),
      from = progress;
    function step(now) {
      const t = clamp((now - start) / 820);
      render(from + (dest - from) * t);
      if (t < 1) animation = requestAnimationFrame(step);
    }
    animation = requestAnimationFrame(step);
  });
  quest.querySelector(".quest-controls").hidden = false;
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  reduced.addEventListener("change", configure);
  compact.addEventListener("change", configure);
  configure();
})();
