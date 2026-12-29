(() => {
  "use strict";
  const canvas = document.querySelector("#snow");
  if (!canvas) return;
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;

  const desktop = { density: 10, size: 1.4, speed: 1 };
  const mobile = { count: 480, size: 1.1, speed: 1.0 };
  const mobileMedia = matchMedia("(max-width: 767px)");
  const layers = [
    { share: 0.63, radius: [0.55, 1.05], speed: [12, 24], opacity: [0.2, 0.43], blur: 0.16 },
    { share: 0.31, radius: [1, 1.8], speed: [23, 40], opacity: [0.32, 0.62], blur: 0.24 },
    { share: 0.06, radius: [1.9, 3], speed: [32, 54], opacity: [0.16, 0.37], blur: 0.43 },
  ];
  const mobileOpacity = [
    [0.18, 0.38],
    [0.27, 0.52],
    [0.12, 0.28],
  ];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const rand = (a, b) => a + Math.random() * (b - a);
  const control = document.querySelector(".snow-toggle");
  let paused = false;
  let isMobile = mobileMedia.matches;
  let settings = isMobile ? mobile : desktop;
  let width = 0,
    height = 0,
    flakes = [],
    frame = 0,
    last = 0,
    visible = true;
  const sprites = layers.map((l) => {
    const s = document.createElement("canvas");
    s.width = s.height = 64;
    const c = s.getContext("2d"),
      g = c.createRadialGradient(32, 32, 0, 32, 32, 30);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.35, "rgba(255,255,255,.92)");
    g.addColorStop(1 - l.blur, "rgba(248,251,255,.30)");
    g.addColorStop(1, "rgba(248,251,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
    return s;
  });
  function flake(i, initial) {
    const l = layers[i];
    return {
      i,
      x: rand(-18, width + 18),
      y: initial ? rand(0, height) : -12,
      r: rand(...l.radius) * settings.size,
      v: rand(...l.speed),
      a: rand(...(isMobile ? mobileOpacity[i] : l.opacity)),
      phase: rand(0, Math.PI * 2),
      frequency: rand(0.38, 0.85),
      wind: rand(2, 9),
      sway: rand(3, 10),
    };
  }
  function resize() {
    const b = canvas.getBoundingClientRect();
    if (!b.width || !b.height) return;
    width = b.width;
    height = b.height;
    isMobile = mobileMedia.matches;
    settings = isMobile ? mobile : desktop;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    const count = isMobile
      ? Math.round(mobile.count * Math.min(1.35, Math.max(0.65, (width * height) / (390 * 844))))
      : Math.round(Math.min(100, Math.max(42, (width * height) / 21000)) * desktop.density);
    const a = Math.round(count * layers[0].share),
      bCount = Math.round(count * layers[1].share);
    flakes = [a, bCount, count - a - bCount].flatMap((n, i) =>
      Array.from({ length: n }, () => flake(i, true)),
    );
  }
  function tick(now) {
    frame = 0;
    if (document.hidden || !visible || reduced.matches || paused) return;
    frame = requestAnimationFrame(tick);

    if (isMobile && last && now - last < 1000 / 30 - 1) return;
    const dt = last ? Math.min((now - last) / 1000, 0.065) : 0;
    last = now;
    ctx.clearRect(0, 0, width, height);
    for (let i = 0; i < flakes.length; i++) {
      let p = flakes[i];
      p.phase += p.frequency * dt;
      p.x += (p.wind + Math.sin(p.phase) * p.sway) * dt * settings.speed;
      p.y += p.v * dt * settings.speed;
      if (p.y > height + 12) p = flakes[i] = flake(p.i, false);
      if (p.x > width + 18) p.x = -18;
      if (p.x < -18) p.x = width + 18;
      ctx.globalAlpha = p.a;
      ctx.drawImage(sprites[p.i], p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    }
    ctx.globalAlpha = 1;
  }
  function sync() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
    control.hidden = reduced.matches;
    if (reduced.matches || paused) ctx.clearRect(0, 0, width, height);
    if (!document.hidden && visible && !reduced.matches && !paused) frame = requestAnimationFrame(tick);
  }
  control.addEventListener("click", () => {
    paused = !paused;
    control.setAttribute("aria-pressed", String(!paused));
    control.title = paused ? "Włącz śnieg" : "Wyłącz śnieg";
    sync();
  });
  function onModeChange() {
    resize();
    sync();
  }
  if (mobileMedia.addEventListener) mobileMedia.addEventListener("change", onModeChange);
  else mobileMedia.addListener(onModeChange);
  resize();
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas);
  else addEventListener("resize", resize, { passive: true });
  if ("IntersectionObserver" in window)
    new IntersectionObserver((e) => {
      visible = e[0].isIntersecting;
      sync();
    }).observe(canvas);
  document.addEventListener("visibilitychange", sync);
  if (reduced.addEventListener) reduced.addEventListener("change", sync);
  else reduced.addListener(sync);
  sync();
})();
