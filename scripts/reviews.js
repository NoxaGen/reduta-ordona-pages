(() => {
  const track = document.querySelector(".review-track");
  const cards = [...track.children];
  const controls = document.querySelector(".carousel-controls");
  const position = controls.querySelector(".review-position");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const count = cards.length;
  const wrap = (value) => ((value % count) + count) % count;

  const strip = document.createElement("div");
  strip.className = "review-strip";
  strip.append(...cards);
  for (const card of cards.slice(0, 3)) {
    const copy = card.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    copy.querySelector(".initials").style.backgroundColor =
      getComputedStyle(card.querySelector(".initials")).backgroundColor;
    strip.append(copy);
  }
  track.append(strip);
  track.classList.add("looping");
  controls.hidden = false;

  let index = 0;
  let stride;
  let frame;
  let previousTime;
  let visible = true;
  let resumeAt = 0;
  let move;
  let drag;

  function render() {
    strip.style.transform = "translate3d(" + -wrap(index) * stride + "px,0,0)";
    const label = wrap(Math.round(index)) + 1 + " / " + count;
    if (position.textContent !== label) position.textContent = label;
  }

  function measure() {
    stride = cards[1].getBoundingClientRect().left - cards[0].getBoundingClientRect().left;
    render();
  }

  function tick(time) {
    const delta = Math.min(60, time - previousTime);
    previousTime = time;
    if (move) {
      const t = Math.min(1, Math.max(0, time - move.start) / 360);
      index = move.end + (move.from - move.end) * (1 - t) ** 3;
      if (t === 1) move = null;
    } else if (time >= resumeAt && !drag && !motion.matches) {
      index = wrap(index - (delta * 0.02) / stride);
    }
    render();
    frame = move || !motion.matches ? requestAnimationFrame(tick) : null;
  }

  function sync() {
    cancelAnimationFrame(frame);
    previousTime = performance.now();
    if (visible && !document.hidden && (!motion.matches || move)) {
      frame = requestAnimationFrame(tick);
    }
  }

  function jump(end) {
    const start = performance.now();
    resumeAt = start + 3000;
    if (motion.matches) {
      index = end;
      move = null;
      render();
    } else {
      move = { from: index, end, start };
      sync();
    }
  }
  const step = (direction) => jump(Math.round(move?.end ?? index) + direction);
  controls.querySelector(".next").addEventListener("click", () => step(1));
  controls.querySelector(".previous").addEventListener("click", () => step(-1));
  track.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    if (event.key === "Home" || event.key === "End") {
      index = event.key === "Home" ? 0 : count - 1;
      jump(index);
      render();
    } else step(event.key === "ArrowRight" ? 1 : -1);
  });
  track.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    move = null;
    drag = { x: event.clientX, start: index };
    track.classList.add("dragging");
    track.setPointerCapture(event.pointerId);
  });
  track.addEventListener("pointermove", (event) => {
    if (!drag || !track.hasPointerCapture(event.pointerId)) return;
    index = drag.start + (drag.x - event.clientX) / stride;
    render();
  });
  track.addEventListener("lostpointercapture", () => {
    if (!drag) return;
    const distance = index - drag.start;
    const target =
      Math.abs(distance) > 0.12 && Math.abs(distance) < 0.5
        ? Math.round(drag.start) + Math.sign(distance)
        : Math.round(index);
    drag = null;
    track.classList.remove("dragging");
    jump(target);
  });
  track.addEventListener(
    "wheel",
    (event) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      move = null;
      index += event.deltaX / stride;
      resumeAt = performance.now() + 3000;
      render();
    },
    { passive: false },
  );

  document.addEventListener("visibilitychange", sync);
  motion.addEventListener("change", () => jump(Math.round(index)));
  new ResizeObserver(measure).observe(track);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(track);
  measure();
})();
