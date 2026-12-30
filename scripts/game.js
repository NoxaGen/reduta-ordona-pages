(() => {
  const { Round, Match, stages, bonus, count, limit } = ArcheryRound;
  const dialog = document.querySelector("#strzelnica");
  const play = document.querySelector(".play-range");
  const launcher = document.querySelector(".sim-launcher");
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) =>
      launcher.classList.toggle("in-story", entry.isIntersecting),
    ).observe(play);
  }
  launcher.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    open();
  });
  const $ = (s) => dialog.querySelector(s);
  const scene = $(".game-scene");
  const pad = $(".game-pad");
  const hold = $(".hold");
  const audio = new RangeAudio($(".sound"));
  const retry = $(".retry");
  const result = $(".stage-result");
  const board = new RangeBoard(dialog);
  const intro = $(".sim-intro");
  let matchStarted = false;
  const picker = $(".course-picker");
  const course = $(".course-menu");
  let match, practice, magnify, zoom;
  const strength = $(".strength");
  const power = $(".draw-track i");
  const hint = $(".game-hint");
  const call = $(".points-call");
  const status = $('[role="status"]');
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const touch = matchMedia("(pointer: coarse)");
  const arrows = new Set();
  const bestKey = "reduta:four-ranges:best";
  let view, round, pointer, request;
  let previous = 0;
  let keyboard = false;
  let best = 0;
  const digits = (n) => String(n).padStart(2, "0");
  const message = (el, text) => {
    if (el.textContent !== text) el.textContent = text;
  };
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
    message($(".round-total"), String(practice ? total : match.total));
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
    const final = !practice && match.complete;
    const total = final ? match.total : round.total;
    const max = final ? limit : count * 10;
    const next = stages[match.rounds.length];
    const label = round.stage.night
      ? bonus.name
      : practice
        ? "Trening"
        : final
          ? "Wynik turnieju"
          : "Etap " + match.rounds.length + " / 4";
    result.classList.toggle("tournament-end", final);
    message($(".result-label"), final ? label : label + " · " + round.stage.distance + " m");
    message($(".final-score"), String(total));
    message($(".possible"), "/ " + max);
    message(status, label + ". Wynik " + total + " na " + max + ".");
    $(".stage-scores").hidden = !final;
    $(".summary-disc").hidden = final;
    $(".result-data .round-slots").hidden = final;
    $(".advance").hidden = practice || final;
    retry.hidden = !practice && !final;
    $(".return-match").hidden = !practice;
    $(".practice-note").hidden = !practice || round.stage.night;
    $(".practice-again").hidden = !practice && !final;
    $(".return-site").hidden = practice;
    $(".personal-best").hidden = practice;
    const perfect = final && match.perfect;
    $(".perfect-run").hidden = !perfect;
    $(".podium-board").hidden = !final;
    message(
      $(".return-match"),
      match.complete ? "Wróć do wyniku" : matchStarted ? "Wróć do turnieju" : "Zagraj w turnieju",
    );
    if (perfect) {
      message(status, "Gratulacje! Masz 240 na 240 punktów. Odblokowujesz ukryty poziom. Noc meteorów.");
      const preview = new RangeView.View($(".perfect-run canvas"), bonus, 760, 240);
      preview.world(558, 115, preview.base * 1.52, { x: 0, y: 0 }, [], 0);
    }
    if (final) {
      const record = total > best;
      if (record) {
        best = total;
        try {
          localStorage.setItem(bestKey, String(best));
        } catch {}
      }
      message(
        $(".personal-best span"),
        record ? "Nowy rekord osobisty!" : "Twój rekord • " + best + " / " + limit,
      );
      $(".stage-scores").replaceChildren(
        ...match.rounds.map(({ stage, total }) => {
          const item = document.createElement("li");
          const score = document.createElement("b");
          score.textContent = total + " / 60";
          item.append(stage.distance + " m · " + stage.weight + " lbs", score);
          return item;
        }),
      );
      if (board.match !== match) board.show(match);
    } else {
      RangeView.summary($(".summary-disc canvas"), round.shots);
      if (!practice) {
        message($(".advance"), "Dalej · " + next.distance + " m / " + next.weight + " lbs");
        message($(".personal-best span"), "Łącznie " + match.total + " / " + limit + " pkt");
      }
    }
    result.hidden = false;
    result.scrollTop = 0;
    (perfect ? $(".unlock-night") : retry.hidden ? $(".advance") : retry).focus({ preventScroll: true });
  }

  function zoomTo(value) {
    zoom = ArcheryRound.clamp(value, 2, 6);
    $(".scope-zoom output").textContent = zoom + "×";
    $(".zoom-out").disabled = zoom === 2;
    $(".zoom-in").disabled = zoom === 6;
  }

  function readyHint() {
    hint.textContent = magnify
      ? "Oglądasz tarczę. Naciąg schowa lornetkę."
      : round.stage.scope
        ? "Obejrzyj tarczę przez lornetkę między strzałami."
        : touch.matches
          ? "Przesuwaj palcem. Puść, żeby strzelić."
          : "Przesuń mysz i puść lub użyj spacji i strzałek.";
  }

  function scope(on) {
    if (on && (round.state !== "ready" || !round.stage.scope || !picker.hidden)) return;
    magnify = on;
    $(".scope-toggle").setAttribute("aria-pressed", String(on));
    $(".scope-zoom").hidden = !on;
    $(".scope-toggle span").textContent = on ? "Odłóż" : "Lornetka";
    if (round.state === "ready") {
      readyHint();
      hold.focus({ preventScroll: true });
    }
  }

  function pickCourse(open) {
    if (open && !["ready", "done"].includes(round.state)) return;
    const atMenu = dialog.dataset.state === "intro";
    intro.hidden = !atMenu || open;
    if (round.state === "done") result.hidden = open;
    if (open && magnify) scope(false);
    const list = $(".course-list");
    const courses = best === limit ? [...stages, bonus] : stages;
    if (open && list.childElementCount !== courses.length) {
      list.replaceChildren();
      list.classList.toggle("unlocked", best === limit);
      for (const stage of courses) {
        const button = document.createElement("button");
        button.type = "button";
        if (stage.night) button.className = "night-course";
        const canvas = document.createElement("canvas");
        canvas.setAttribute("aria-hidden", "true");
        const view = new RangeView.View(canvas, stage, 340, 224);
        view.world(170, 108, view.base, { x: 0, y: 0 }, [], 0);
        const title = document.createElement("strong");
        title.textContent = stage.distance + " m";
        const desc = document.createElement("span");
        desc.textContent = (stage.night ? "Noc" : stage.venue) + " · " + stage.weight + " lbs";
        button.append(canvas, title, desc);
        button.addEventListener("click", () => {
          audio.play("release");
          startRound(new Round(stage));
        });
        list.append(button);
      }
    }
    message(
      $(".resume span"),
      atMenu
        ? "Wróć do menu"
        : round.state === "done" || match.complete
          ? "Wróć do wyniku"
          : matchStarted
            ? "Wróć do turnieju"
            : "Zagraj w turnieju",
    );
    pad.inert = open;
    picker.hidden = !open;
    course.setAttribute("aria-expanded", String(open));
    showTools();
    if (open) {
      picker.scrollTop = 0;
      $(".course-list button").focus({ preventScroll: true });
    } else
      (atMenu ? $(".begin-match") : round.state === "done" ? $(".practice-again") : hold).focus({
        preventScroll: true,
      });
  }

  function showTools() {
    $(".scope-tools").hidden = !picker.hidden || !round.stage.scope || round.state !== "ready";
    course.disabled = round.state !== "ready";
  }

  function updateHud() {
    const { state, hit } = round;
    if (magnify && state !== "ready") scope(false);
    dialog.dataset.state = state;
    showTools();
    pad.hidden = state === "done";
    hold.hidden = state !== "ready";
    strength.hidden = state !== "aim";
    call.hidden = state !== "impact" && state !== "flight";
    if (state === "ready") {
      scores();
      readyHint();
      if (keyboard) hold.focus({ preventScroll: true });
    } else if (state === "aim") {
      audio.play("draw");
      hint.textContent = "Puść, gdy celownik się zwęzi.";
    } else if (state === "flight") {
      call.textContent = "";
      hint.textContent = "Strzała w locie";
    } else if (state === "impact") {
      scores();
      audio.play(hit.points === 10 ? "center" : hit.points ? "hit" : "miss");
      call.textContent = hit.points ? "+" + hit.points + " pkt" : "Pudło";
      hint.textContent =
        round.lock.draw < 0.88
          ? "Następnym razem naciągnij łuk do końca."
          : hit.points === 10
            ? "W sam środek!"
            : band(hit.points)[1];
      message(
        status,
        "Strzała " +
          round.shots.length +
          ". " +
          call.textContent +
          ". Razem " +
          round.total +
          " na 60 w tej serii.",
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
    if (!picker.hidden) {
      request = requestAnimationFrame(frame);
      return;
    }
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
      const aim = view.paint(round, now, reduced.matches, magnify ? zoom : 0);
      if (aim) charge(aim);
    }
    request = requestAnimationFrame(frame);
  }

  function startRound(active) {
    cancelAnimationFrame(request);
    round = active;
    practice = round !== match.current;
    if (!practice && !matchStarted) {
      board.begin();
      matchStarted = true;
    }
    dialog.dataset.state = round.state;
    result.hidden = true;
    pad.hidden = false;
    pickCourse(false);
    zoomTo(4);
    scope(false);
    const { distance, weight, venue } = round.stage;
    message($(".target-distance"), distance + " m");
    message($(".bow-weight"), weight + " lbs");
    const mode = round.stage.night ? "Bonus" : "Trening";
    message($(".score-title"), practice ? mode : "Łącznie");
    message($(".score-limit"), " / " + (practice ? count * 10 : limit) + " pkt");
    message($(".course-menu small"), practice ? mode : "Etap " + match.rounds.length + " / " + stages.length);
    message($(".course-menu b"), round.stage.night ? "Noc" : venue);
    message(status, (practice ? mode : "Turniej") + ". " + distance + " m. Łuk " + weight + " lbs.");
    keyboard = false;
    arrows.clear();
    previous = 0;
    if (round.state === "done") {
      scores();
      updateHud();
      return;
    }
    if (view) view.resize(round.stage);
    else view = new RangeView.View(scene, round.stage);
    updateHud();
    hold.focus({ preventScroll: true });
    frame(performance.now());
  }

  function reset() {
    match = new Match();
    matchStarted = false;
    startRound(match.current);
  }

  function open() {
    if (dialog.open) return;
    try {
      best = Math.max(best, Number(localStorage.getItem(bestKey)) || 0);
    } catch {}
    match = new Match();
    round = match.current;
    matchStarted = practice = magnify = false;
    dialog.dataset.state = "intro";
    result.hidden = pad.hidden = picker.hidden = $(".scope-tools").hidden = true;
    intro.hidden = false;
    dialog.showModal();
    intro.scrollTop = 0;
    $(".begin-match").focus({ preventScroll: true });
  }

  function cancel() {
    arrows.clear();
    const id = pointer?.id;
    pointer = null;
    if (id !== undefined && pad.hasPointerCapture(id)) pad.releasePointerCapture(id);
    if (round?.state === "aim") {
      audio.stop();
      round.cancel();
      updateHud();
    }
  }

  function startPointer(event) {
    if (!event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    if (!round.begin(performance.now())) return;
    keyboard = false;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    pad.setPointerCapture(pointer.id);
    updateHud();
  }

  function move(event) {
    if (event.pointerId !== pointer?.id) return;
    const dx = event.clientX - pointer.x,
      dy = event.clientY - pointer.y;
    round.drag(dx, dy, view.travel, event.pointerType);
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  }

  function shoot() {
    arrows.clear();
    if (round.shoot(performance.now(), reduced.matches)) {
      updateHud();
      audio.play("release");
    }
  }

  function keydown(event) {
    if (!dialog.open) return;
    if (!picker.hidden) {
      if (event.key === "Escape") {
        event.preventDefault();
        pickCourse(false);
      }
      return;
    }
    if (!intro.hidden || round.state === "done") return;
    if (round.stage.scope && round.state === "ready" && !event.ctrlKey && !event.metaKey && !event.altKey) {
      if ((event.code === "KeyB" && !event.repeat) || (magnify && event.key === "Escape")) {
        event.preventDefault();
        scope(!magnify);
        return;
      }
      if (["+", "-", "="].includes(event.key)) {
        event.preventDefault();
        scope(true);
        zoomTo(zoom + (event.key === "-" ? -1 : 1));
        return;
      }
    }
    if (event.key === "Escape" && round.state === "aim") {
      event.preventDefault();
      cancel();
      return;
    }
    if (event.key === "Tab" && round.state === "aim") cancel();
    if (event.target.closest(".game-tools,.course-menu,.scope-tools")) return;
    if (event.code === "Space" || event.key === "Enter") {
      event.preventDefault();
      if (event.repeat || !round.begin(performance.now())) return;
      keyboard = true;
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
    view.resize(round.stage);
    previous = 0;
  }

  $(".begin-match").addEventListener("click", () => {
    audio.play("release");
    startRound(match.current);
  });
  for (const button of [$(".select-map"), $(".practice-again")])
    button.addEventListener("click", () => pickCourse(true));
  play.addEventListener("click", open);
  pad.addEventListener("pointerdown", startPointer);
  pad.addEventListener("pointermove", move);
  pad.addEventListener("pointerup", (event) => {
    if (event.pointerId !== pointer?.id) return;
    move(event);
    pointer = null;
    shoot();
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
    if (document.hidden) {
      cancel();
      audio.close();
    }
  });
  window.addEventListener("resize", resize);
  reduced.addEventListener("change", resize);
  for (const target of [play, dialog]) {
    for (const type of ["pointerdown", "pointerup", "touchend", "click", "keydown"]) {
      target.addEventListener(type, () => audio.unlock(), { capture: true, passive: true });
    }
  }
  $(".unlock-night").addEventListener("click", () => {
    if (match.perfect) startRound(new Round(bonus));
  });
  retry.addEventListener("click", () => (practice ? startRound(new Round(round.stage)) : reset()));
  course.addEventListener("click", () => pickCourse(picker.hidden));
  $(".resume").addEventListener("click", () =>
    practice && round.state !== "done" ? startRound(match.current) : pickCourse(false),
  );
  $(".return-match").addEventListener("click", () => startRound(match.current));
  $(".advance").addEventListener("click", () => {
    if (match.advance()) startRound(match.current);
  });
  $(".scope-toggle").addEventListener("click", () => scope(!magnify));
  $(".zoom-in").addEventListener("click", () => zoomTo(zoom + 1));
  $(".zoom-out").addEventListener("click", () => zoomTo(zoom - 1));
  dialog.addEventListener(
    "wheel",
    (e) => {
      if ($(".scope-tools").hidden || e.ctrlKey || !e.deltaY) return;
      e.preventDefault();
      if (!magnify) scope(true);
      zoomTo(zoom - Math.sign(e.deltaY));
    },
    { passive: false },
  );
  for (const name of [".leave", ".return-site"]) {
    $(name).addEventListener("click", () => dialog.close());
  }
  dialog.addEventListener("close", () => {
    cancel();
    audio.close();
    cancelAnimationFrame(request);
    view = null;
    scene.width = scene.height = 1;
    if (location.hash === "#strzelnica")
      history.replaceState(history.state, "", location.pathname + location.search);
  });
  window.addEventListener("hashchange", () => {
    if (location.hash === "#strzelnica") open();
    else if (dialog.open) dialog.close();
  });
  const url = new URL(location.href);
  if (url.searchParams.has("symulator") || url.hash === "#strzelnica") {
    url.searchParams.delete("symulator");
    url.hash = "";
    history.replaceState(history.state, "", url);
    window.scrollTo({ top: 0, behavior: "instant" });
    open();
  }
})();
