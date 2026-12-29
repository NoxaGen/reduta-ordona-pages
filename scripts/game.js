(() => {
  const { Round, count } = ArcheryRound;
  const dialog = document.querySelector("#strzelnica");
  const play = document.querySelector(".play-range");
  const $ = (s) => dialog.querySelector(s);
  const scene = $(".game-scene");
  const pad = $(".game-pad");
  const hold = $(".hold");
  const sound = $(".sound");
  const retry = $(".retry");
  const result = $(".range-result");
  const strength = $(".strength");
  const power = $(".draw-track i");
  const hint = $(".game-hint");
  const call = $(".points-call");
  const status = $('[role="status"]');
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const touch = matchMedia("(pointer: coarse)");
  const arrows = new Set();
  const bestKey = "reduta:30m:best";
  let view, round, pointer, request, audio;
  let previous = 0;
  let keyboard = false;
  let best = 0;
  const digits = (n) => String(n).padStart(2, "0");
  const message = (el, text) => {
    if (el.textContent !== text) el.textContent = text;
  };
  const enabled = () => sound.getAttribute("aria-pressed") === "true";

  function unlockAudio() {
    if (!enabled()) return;
    try {
      audio ??= new AudioContext();
      if (audio.state === "suspended") audio.resume();
    } catch {
      sound.hidden = true;
    }
  }

  function effect(impact) {
    if (!enabled() || !audio) return;
    const t = audio.currentTime;
    const source = audio.createOscillator();
    const gain = audio.createGain();
    source.type = impact ? "triangle" : "sine";
    source.frequency.setValueAtTime(impact ? 155 : 430, t);
    source.frequency.exponentialRampToValueAtTime(impact ? 41 : 72, t + 0.12);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(impact ? 0.36 : 0.15, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    source.connect(gain).connect(audio.destination);
    source.start(t);
    source.stop(t + 0.26);
  }

  const bands = [
    ["miss", "Poza tarczą"],
    ["white", "Białe pole"],
    ["black", "Czarne pole"],
    ["blue", "Niebieskie pole"],
    ["red", "Czerwone pole"],
    ["gold", "Złote pole!"],
  ];
  const band = (points) => bands[Math.ceil(points / 2)];

  function scores() {
    const { shots, total } = round;
    const current = Math.min(count, shots.length + (round.state === "impact" ? 0 : 1));
    message($(".shot-index"), digits(current));
    message($(".round-total"), String(total));
    for (const list of dialog.querySelectorAll(".round-slots")) {
      list.replaceChildren(
        ...Array.from({ length: count }, (_, i) => {
          const item = document.createElement("li");
          const hit = shots[i];
          item.className = hit ? band(hit.points)[0] : i + 1 === current ? "current" : "";
          item.textContent = hit ? String(hit.points) : "–";
          return item;
        }),
      );
    }
  }

  function finish() {
    const { shots, total } = round;
    const record = total > best;
    if (record) {
      best = total;
      try {
        localStorage.setItem(bestKey, String(best));
      } catch {}
    }
    message($(".personal-best span"), record ? "Nowy rekord!" : "Twój rekord • " + best + " / 60");
    message($(".final-score"), String(total));
    message(status, "Koniec serii. Wynik " + total + " na 60.");
    RangeView.summary($(".summary-disc canvas"), shots);
    result.hidden = false;
    retry.focus({ preventScroll: true });
  }

  function updateHud() {
    const { state, hit } = round;
    dialog.dataset.state = state;
    pad.hidden = state === "done";
    hold.hidden = state !== "ready";
    strength.hidden = state !== "aim";
    call.hidden = state !== "impact" && state !== "flight";
    if (state === "ready") {
      scores();
      hint.textContent = touch.matches
        ? "Przesuwaj palcem. Puść, żeby strzelić."
        : "Przesuń mysz i puść lub użyj spacji i strzałek.";
      if (keyboard) hold.focus({ preventScroll: true });
    } else if (state === "aim") {
      hint.textContent = "Puść, gdy celownik się zwęzi.";
    } else if (state === "flight") {
      call.textContent = "";
      hint.textContent = "Strzała w locie";
    } else if (state === "impact") {
      scores();
      effect(true);
      call.textContent = hit.points ? "+" + hit.points + " pkt" : "Pudło";
      hint.textContent =
        round.lock.draw < 0.88
          ? "Następnym razem naciągnij łuk do końca."
          : hit.points === 10
            ? "W sam środek!"
            : band(hit.points)[1];
      message(
        status,
        "Strzała " + round.shots.length + ". " + call.textContent + ". Razem " + round.total + " na 60.",
      );
    } else {
      finish();
    }
  }

  function charge(aim) {
    const phase = aim.fatigue > 0.03 ? "tired" : aim.draw >= 1 ? "steady" : "drawing";
    if (strength.dataset.phase !== phase) {
      strength.dataset.phase = phase;
      message(
        $(".charge-caption b"),
        phase === "tired" ? "Zmęczenie" : phase === "steady" ? "Pełny naciąg" : "Naciąg",
      );
    }
    const percent = phase === "tired" ? aim.fatigue : aim.draw;
    power.style.transform = "scaleX(" + percent + ")";
    message($(".charge-caption span"), Math.floor(percent * 100) + "%");
    message(
      hint,
      phase === "tired"
        ? "Ręka drży. Puść, gdy złapiesz cel."
        : phase === "steady"
          ? "Wyceluj w złoto i puść!"
          : "Puść, gdy celownik się zwęzi.",
    );
  }

  function frame(now) {
    if (!dialog.open) return;
    const dt = Math.max(0, Math.min(0.05, (now - previous) / 1000));
    if (round.state === "aim" && arrows.size) {
      const step = dt * (arrows.has("Shift") ? 0.35 : 0.98);
      round.move(
        (arrows.has("ArrowRight") - arrows.has("ArrowLeft")) * step,
        (arrows.has("ArrowDown") - arrows.has("ArrowUp")) * step,
      );
    }
    if (round.state !== "ready" || now - previous >= 50 || !previous) {
      previous = now;
      round.tick(now, reduced.matches);
      if (round.state !== dialog.dataset.state) updateHud();
      if (round.state === "done") return;
      const aim = view.paint(round, now, reduced.matches);
      if (aim) charge(aim);
    }
    request = requestAnimationFrame(frame);
  }

  function reset() {
    cancelAnimationFrame(request);
    result.hidden = true;
    pad.hidden = false;
    status.textContent = "";
    round = new Round();
    keyboard = false;
    previous = 0;
    if (view) view.resize();
    else view = new RangeView.View(scene);
    updateHud();
    hold.focus({ preventScroll: true });
    frame(performance.now());
  }

  function open() {
    if (dialog.open) return;
    try {
      best = Math.max(best, Number(localStorage.getItem(bestKey)) || 0);
    } catch {}
    dialog.showModal();
    reset();
  }

  function cancel() {
    arrows.clear();
    const id = pointer?.id;
    pointer = null;
    if (id !== undefined && pad.hasPointerCapture(id)) pad.releasePointerCapture(id);
    if (round?.state === "aim") {
      round.cancel();
      updateHud();
    }
  }

  function startPointer(event, opening) {
    if (!event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    if (opening) open();
    if (!round.begin(performance.now())) return;
    keyboard = false;
    unlockAudio();
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, opening };
    pad.setPointerCapture(pointer.id);
    updateHud();
  }

  function move(event) {
    if (event.pointerId !== pointer?.id) return;
    const dx = event.clientX - pointer.x,
      dy = event.clientY - pointer.y;
    round.drag(dx, dy, view.size, event.pointerType);
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  }

  function shoot() {
    arrows.clear();
    if (round.shoot(performance.now(), reduced.matches)) {
      updateHud();
      effect(false);
    }
  }

  function keydown(event) {
    if (!dialog.open || round.state === "done") return;
    if (event.key === "Escape" && round.state === "aim") {
      event.preventDefault();
      cancel();
      return;
    }
    if (event.key === "Tab" && round.state === "aim") cancel();
    if (event.target.closest(".game-tools")) return;
    if (event.code === "Space" || event.key === "Enter") {
      event.preventDefault();
      if (event.repeat || !round.begin(performance.now())) return;
      keyboard = true;
      unlockAudio();
      updateHud();
    } else if (
      round.state === "aim" &&
      ["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown", "Shift"].includes(event.key)
    ) {
      event.preventDefault();
      arrows.add(event.key);
    }
  }

  function resize() {
    if (!dialog.open || !view || round.state === "done") return;
    cancel();
    view.resize();
    previous = 0;
  }

  play.addEventListener("pointerdown", (event) => startPointer(event, true));
  play.addEventListener("click", open);
  pad.addEventListener("pointerdown", (event) => startPointer(event, false));
  pad.addEventListener("pointermove", move);
  pad.addEventListener("pointerup", (event) => {
    if (event.pointerId !== pointer?.id) return;
    move(event);
    const tap = pointer.opening && performance.now() - round.started < 320;
    pointer = null;
    if (tap) cancel();
    else shoot();
  });
  for (const name of ["pointercancel", "lostpointercapture"]) {
    pad.addEventListener(name, (event) => {
      if (event.pointerId === pointer?.id) cancel();
    });
  }
  pad.addEventListener("contextmenu", (event) => event.preventDefault());
  window.addEventListener("keydown", keydown);
  window.addEventListener("keyup", (event) => {
    arrows.delete(event.key);
    if (
      dialog.open &&
      keyboard &&
      round.state === "aim" &&
      (event.code === "Space" || event.key === "Enter")
    ) {
      event.preventDefault();
      shoot();
    }
  });
  window.addEventListener("blur", cancel);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) cancel();
  });
  window.addEventListener("resize", resize);
  reduced.addEventListener("change", resize);
  sound.addEventListener("click", () => {
    sound.setAttribute("aria-pressed", String(!enabled()));
    unlockAudio();
    effect(false);
  });
  retry.addEventListener("click", reset);
  for (const name of [".leave", ".return-site"]) {
    $(name).addEventListener("click", () => dialog.close());
  }
  dialog.addEventListener("close", () => {
    cancel();
    cancelAnimationFrame(request);
    view = null;
    scene.width = scene.height = 1;
    if (location.hash === "#strzelnica")
      history.replaceState(history.state, "", location.pathname + location.search);
    play.focus({ preventScroll: true });
  });
  window.addEventListener("hashchange", () => {
    if (location.hash === "#strzelnica") open();
    else if (dialog.open) dialog.close();
  });
  if (location.hash === "#strzelnica") open();
})();
