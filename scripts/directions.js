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
  elapsed = Math.max(0, now - started) % (duration + 1800);
  draw(Math.min(1, elapsed / duration));
  frame = requestAnimationFrame(tick);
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
let visible = !("IntersectionObserver" in window);
let enabled = !reduced.matches;

function syncDrive() {
  if (!enabled || !visible || document.hidden) pause();
  else if (frame === null) play();
}
if (!visible) {
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncDrive();
  });
  observer.observe(car.ownerSVGElement);
}
control.addEventListener("click", () => {
  enabled = frame === null;
  syncDrive();
});
reduced.addEventListener("change", () => {
  enabled = !reduced.matches;
  syncDrive();
});
document.addEventListener("visibilitychange", syncDrive);
syncDrive();
