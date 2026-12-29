const track = document.querySelector("#drive-path");
const car = document.querySelector("#route-car");
const control = document.querySelector("#drive");
const label = control.querySelector("span");
const icon = control.querySelector("path");
const distance = track.getTotalLength();
const duration = 9000;
let elapsed = 0;
let started = 0;
let frame = null;

function draw(progress) {
  const at = distance * progress;
  const point = track.getPointAtLength(at);
  const before = track.getPointAtLength(Math.max(0, at - 8));
  const after = track.getPointAtLength(Math.min(distance, at + 8));
  const angle = (Math.atan2(after.y - before.y, after.x - before.x) * 180) / Math.PI;
  car.setAttribute("transform", `translate(${point.x} ${point.y}) rotate(${angle})`);
}

function setLabel(text, playing) {
  label.textContent = text;
  icon.setAttribute("d", playing ? "M6 4h3v16H6zM15 4h3v16h-3z" : "M6 4l13 8-13 8z");
}

function tick(now) {
  elapsed = Math.max(0, now - started);
  draw(Math.min(1, elapsed / duration));
  if (elapsed < duration) {
    frame = requestAnimationFrame(tick);
    return;
  }
  frame = null;
  elapsed = 0;
  setLabel("Pokaż ponownie", false);
}

function play() {
  started = performance.now() - elapsed;
  setLabel("Zatrzymaj przejazd", true);
  frame = requestAnimationFrame(tick);
}

function pause() {
  if (frame === null) return;
  cancelAnimationFrame(frame);
  frame = null;
  setLabel("Wznów przejazd", false);
}

control.hidden = false;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let observer;
if (!reduced.matches && "IntersectionObserver" in window) {
  observer = new IntersectionObserver(
    ([entry]) => {
      if (entry.intersectionRatio < 0.4) return;
      observer.disconnect();
      if (!reduced.matches && frame === null) play();
    },
    { threshold: 0.4 },
  );
  observer.observe(car.ownerSVGElement);
}

control.addEventListener("click", () => {
  observer?.disconnect();
  if (frame === null) play();
  else pause();
});
reduced.addEventListener("change", () => {
  if (reduced.matches) pause();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
