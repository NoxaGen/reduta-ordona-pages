const RangeView = (() => {
  const { height, radius, trajectory, camera, ease, clamp } = ArcheryRound;
  const tau = Math.PI * 2;
  const bows = new Map(
    [...ArcheryRound.stages, ArcheryRound.bonus].map((stage) => {
      const image = new Image();
      image.src = "images/klub/luk-olimpijski-28-lbs.svg?v=2#" + stage.color;
      return [stage.color, image];
    }),
  );
  const field = ["#fcf6e5", "#192035", "#10a7ed", "#ed213a", "#ffcd1b"];

  function circle(c, x, y, r, color, outline, lineWidth) {
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    if (color) {
      c.fillStyle = color;
      c.fill();
    }
    if (outline) {
      c.strokeStyle = outline;
      c.lineWidth = lineWidth;
      c.stroke();
    }
  }

  function line(c, color, w, ...path) {
    c.beginPath();
    c.moveTo(path[0], path[1]);
    for (let i = 2; i < path.length; i += 2) c.lineTo(path[i], path[i + 1]);
    c.lineWidth = w;
    c.strokeStyle = color;
    c.stroke();
  }

  function shape(c, color, ...path) {
    c.beginPath();
    c.moveTo(path[0], path[1]);
    for (let i = 2; i < path.length; i += 2) c.lineTo(path[i], path[i + 1]);
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }

  function face(c) {
    for (let i = 10; i >= 1; i--) {
      const color = field[Math.floor((10 - i) / 2)];
      circle(c, 0, 0, i / 10, color, i === 7 ? "#e2edf7" : "#131523", 0.006);
    }
    circle(c, 0, 0, 0.05, null, "#6e4112", 0.004);
    line(c, "#532300", 0.005, -0.015, 0, 0.015, 0);
    line(c, "#532300", 0.005, 0, -0.015, 0, 0.015);
  }

  function board(distance) {
    const layer = document.createElement("canvas");
    layer.width = 1000;
    layer.height = 1480;
    const c = layer.getContext("2d");
    c.translate(500, 596);
    c.scale(364, 364);
    for (const k of [-1, 1]) {
      const x = k * 0.6;
      line(c, "#211a2c", 0.129, x, 0.55, k * 0.96, 2.32);
      line(c, "#a75839", 0.076, x - 0.006, 0.56, k * 0.96, 2.29);
      line(c, "#ffbe74", 0.014, x + 0.034, 0.56, k * 0.96 + 0.034, 2.29);
    }
    line(c, "#352231", 0.1, -0.8, 1.56, 0.8, 1.56);
    line(c, "#af633b", 0.024, -0.8, 1.52, 0.8, 1.52);
    c.fillStyle = "#130f21";
    c.fillRect(-1.22, -1.2, 2.44, 2.46);
    c.fillStyle = "#483347";
    c.fillRect(-1.211, -1.2, 2.42, 2.399);
    for (let i = -1.195; i < 1.2; i += 0.013) {
      line(c, Math.sin(i * 60) > 0 ? "#563748" : "#301f36", 0.006, -1.198, i, 1.198, i);
    }
    line(c, "#ffa76f", 0.017, -1.21, -1.2, 1.21, -1.2, 1.21, 1.19);
    for (const x of [-1.17, 1.14]) {
      c.fillStyle = "#131326";
      c.fillRect(x, -1.19, 0.042, 2.42);
    }
    c.fillStyle = "#180e1c";
    c.fillRect(-1.096, -1.067, 2.192, 2.205);
    const paper = c.createLinearGradient(-1, 1, 0.75, -1);
    paper.addColorStop(0, "#c7c9dd");
    paper.addColorStop(0.63, "#fffbef");
    paper.addColorStop(1, "#fff1c8");
    c.fillStyle = paper;
    c.fillRect(-1.09, -1.09, 2.18, 2.18);
    face(c);
    for (const x of [-1.02, 1.02]) {
      for (const y of [-1.02, 1.02]) {
        circle(c, x - 0.008, y + 0.015, 0.033, "#281b3588");
        circle(c, x, y, 0.029, "#29253b");
        circle(c, x + 0.009, y - 0.011, 0.009, "#ffdd9f");
      }
    }
    c.font = "bold .071px Arial";
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (let i = 1; i <= 9; i++) {
      c.fillStyle = i === 3 || i === 4 ? "#f7f3e7" : "#0b1120";
      c.fillText(String(i), (i - 10.5) / 10, 0);
    }
    c.fillStyle = "#181929";
    c.fillRect(-0.28, 1.39, 0.56, 0.31);
    c.fillStyle = "#ffc92d";
    c.fillRect(-0.27, 1.4, 0.54, 0.27);
    c.font = distance >= 100 ? "900 .145px Arial" : "900 .176px Arial";
    c.fillStyle = "#10152b";
    c.fillText(distance + " m", 0, 1.55);
    return layer;
  }

  function flag(c, p, t) {
    c.save();
    c.translate(p.x, p.y);
    c.scale(p.scale, p.scale);
    line(c, "#16162c", 0.018, 0, 0.6, 0, -0.81);
    line(c, "#ffdfa2", 0.005, 0.008, 0.6, 0.008, -0.81);
    circle(c, 0, -0.81, 0.018, "#ffcc7c");
    const flap = Math.sin(t * 5) * 0.021;
    shape(
      c,
      "#c50932",
      0,
      -0.79,
      0.15,
      -0.76 + flap,
      0.37,
      -0.75 - flap,
      0.29,
      -0.68,
      0.37,
      -0.61 - flap,
      0.16,
      -0.63 + flap,
      0,
      -0.62,
    );
    shape(c, "#ff3040", 0, -0.79, 0.15, -0.76 + flap, 0.16, -0.63 + flap, 0, -0.62);
    line(c, "#ffd7af", 0.014, 0.02, -0.775, 0.143, -0.748 + flap, 0.352, -0.738 - flap);
    c.restore();
  }

  function glow(c, x, y, r, color) {
    const light = c.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, color);
    light.addColorStop(1, "#ff751400");
    circle(c, x, y, r, light);
  }

  function torch(c, post, t) {
    c.save();
    c.translate(post.x, post.y);
    c.scale(post.scale, post.scale);
    const flicker = 0.02 * Math.sin(t * 13) + 0.012 * Math.sin(t * 27);
    c.save();
    c.scale(1, 0.22);
    glow(c, 0, 0, 1.1 + flicker, "#ff823e6b");
    c.restore();
    line(c, "#150f23", 0.052, 0, 0.03, 0, -1.23);
    line(c, "#934631", 0.012, -0.013, 0, -0.013, -1.23);
    c.translate(0, -1.24);
    glow(c, 0, -0.16, 0.83 + flicker, "#ff5417c9");
    glow(c, 0, -0.16, 0.36 + flicker, "#ffad17db");
    shape(c, "#25172a", -0.108, -0.02, 0.108, -0.02, 0.038, 0.16, -0.038, 0.16);
    for (const y of [0, 0.061, 0.116]) {
      const w = 0.12 - y * 0.46;
      line(c, "#bd5e32", 0.018, -w, y, w, y);
    }
    for (let i = 0; i < 8; i++) {
      const p = (t * 0.77 + i * 0.37) % 1;
      circle(
        c,
        0.072 * Math.sin(i * 12 + p * 5) + 0.1 * p,
        -0.22 - 0.55 * p,
        0.016 * (1 - p),
        i % 2 ? "#ffd54b" : "#ff8b38",
      );
    }
    for (const [k, col] of [
      [1, "#ff5416"],
      [0.78, "#ffae00"],
      [0.47, "#fff8b6"],
    ]) {
      c.save();
      c.scale(k, k);
      const bend = 0.065 * Math.sin(t * 8 + k) + 0.03;
      c.beginPath();
      c.moveTo(-0.09, 0);
      c.bezierCurveTo(-0.19, -0.11, -0.06, -0.17, -0.09, -0.29 + flicker);
      c.lineTo(-0.054, -0.215);
      c.bezierCurveTo(0.019, -0.28, -0.091, -0.36, bend, -0.53 + flicker * 2);
      c.bezierCurveTo(bend - 0.04, -0.35, 0.143, -0.27, 0.065, -0.14);
      c.lineTo(0.12, -0.22);
      c.quadraticCurveTo(0.15, -0.09, 0.09, 0);
      c.fillStyle = col;
      c.fill();
      c.restore();
    }
    c.restore();
  }

  function meteors(c, x, y, r, t) {
    c.save();
    c.translate(x, y);
    c.scale(r, r);
    for (const [i, start, alt, offset] of [
      [0, 2, -17, 0.34],
      [1, 14, -19, 1.76],
      [2, -9, -18, 3.8],
      [3, 25, -20, 2.1],
      [4, 6, -14, 5.7],
    ]) {
      const lap = t + offset;
      const p = (lap % 6.6) / 1.31;
      if (p > 1) continue;
      c.save();
      c.globalAlpha = clamp(Math.min(p * 6, (1 - p) * 4));
      c.translate(start + Math.sin(Math.floor(lap / 6.6) * 11 + i) * 4 - 13 * p, alt + 9 * p);
      c.rotate(-0.606);
      const trail = c.createLinearGradient(0, 0, 6, 0);
      trail.addColorStop(0, "#fffbd9");
      trail.addColorStop(0.24, "#ffcc7bb0");
      trail.addColorStop(1, "#ff7b8500");
      shape(c, trail, 0, -0.102, 6, 0, 0, 0.102);
      glow(c, 0, 0, 0.63, "#ffcd72cf");
      circle(c, 0, 0, 0.127, "#ffffed");
      c.restore();
    }
    c.restore();
  }

  function surroundings(c, project, t, stage) {
    const { distance } = stage;
    if (stage.venue === "Plener") {
      for (const side of [-1, 1]) {
        if (stage.night) torch(c, project(side * 1.17, 1.31, distance * 0.37), t + side + 2);
        else flag(c, project(side * 1.28, 0.2, distance * 1.12), t + side);
        const points = [
          [side * 0.86, 1.31, distance * 1.26],
          [side * 0.883, 1.31, distance * 1.26],
          [side * 0.883, 1.31, distance * 0.06],
          [side * 0.86, 1.31, distance * 0.06],
        ].map((p) => project(...p));
        shape(c, stage.night ? "#c2bbde73" : "#fff8ddbc", ...points.flatMap((p) => [p.x, p.y]));
        for (let z = distance; z >= distance * 0.12; z -= 10) {
          const a = project(side * 0.965, 1.31, z);
          line(c, "#fff7daae", a.scale * 0.01, a.x, a.y, a.x + 0.045 * side * a.scale, a.y);
        }
      }
    }
    const p = project(0, 1.31, distance);
    c.save();
    c.translate(p.x, p.y);
    c.scale(p.scale, p.scale);
    shape(c, "#12152a70", -0.45, 0.005, 0.5, 0, -0.7, 0.64, -2.61, 0.64);
    c.restore();
  }

  function birds(c, x, y, u, t) {
    c.save();
    c.translate(x, y);
    c.scale(u, u);
    for (const [i, dx, dy, k] of [
      [0, 0, 0, 1],
      [1, 0.34, -0.19, 0.76],
      [2, -0.48, -0.28, 0.6],
      [3, 0.66, -0.05, 0.51],
    ]) {
      const v = 0.063 * k * (0.78 + 0.37 * Math.sin(t * 3 + i * 2));
      c.strokeStyle = "#20213d";
      c.lineWidth = 0.019 * k;
      c.beginPath();
      c.moveTo(dx - 0.119 * k, dy - v);
      c.quadraticCurveTo(dx - 0.049 * k, dy - v, dx, dy);
      c.quadraticCurveTo(dx + 0.03 * k, dy - v, dx + 0.115 * k, dy - v * 1.3);
      c.stroke();
    }
    c.restore();
  }

  function mark(c, p, latest) {
    const u = p.scale * radius;
    const { x, y } = p;
    const dx = u * 0.092,
      dy = -u * 0.057;
    circle(c, x, y, 0.018 * u, "#160d24", "#fff4d8", 0.005 * u);
    line(c, "#0f1026", 0.014 * u, x, y, x + dx, y + dy);
    line(c, "#ffe69c", 0.004 * u, x + 0.008 * u, y - 0.008 * u, x + dx, y + dy);
    shape(
      c,
      latest ? "#e80f33" : "#59c7ff",
      x + dx * 0.49,
      y + dy * 0.49,
      x + dx * 0.71,
      y + dy * 1.14,
      x + dx,
      y + dy,
      x + dx * 0.75,
      y + dy * 0.54,
    );
    circle(c, x + dx, y + dy, 0.016 * u, latest ? "#ff2445" : "#85ddff", "#1f1933", 0.008 * u);
  }

  function arrowFlight(c, hit, project, fraction) {
    const at = (t) => {
      const p = trajectory(hit, t);
      return project(p.x, p.y, p.z);
    };
    const t = 0.026 + 0.974 * fraction;
    const tip = at(t);
    const end = at(Math.max(0.009, t - 0.025));
    const a = at(Math.max(0.009, t - 0.235));
    const trace = c.createLinearGradient(a.x, a.y, tip.x, tip.y);
    trace.addColorStop(0, "#fff5b900");
    trace.addColorStop(1, "#ffedaa");
    line(c, trace, 5, a.x, a.y, tip.x, tip.y);
    const w = clamp(tip.scale * 0.013, 3.4, 25);
    line(c, "#111328", w, end.x, end.y, tip.x, tip.y);
    circle(c, end.x, end.y, w * 0.9, "#f50f33", "#fff6ad", w * 0.27);
  }

  function limb(c, top, bend) {
    c.save();
    c.translate(416, top ? -144 : 1194);
    if (!top) c.scale(0.9, -0.88);
    c.beginPath();
    c.moveTo(-22, 0);
    c.bezierCurveTo(-20, -163, bend - 75, -264, bend - 5, -399);
    c.lineTo(bend + 7, -398);
    c.bezierCurveTo(bend - 39, -285, 23, -156, 26, 0);
    c.fillStyle = "#10192e";
    c.fill();
    c.beginPath();
    c.moveTo(-12, 0);
    c.quadraticCurveTo(-11, -165, bend - 12, -370);
    c.quadraticCurveTo(13, -150, 14, 0);
    c.fillStyle = "#eee7d6";
    c.fill();
    circle(c, bend, -395, 7, "#0c1323", "#ffc474", 2);
    c.restore();
  }

  function equipment(c, x, y, u, lift, kick, sway, bow) {
    c.save();
    c.translate(x - u * 195 * (1 - lift), y + u * (118 * (1 - lift) + kick * 100));
    c.rotate(-0.16 * (1 - lift) - 0.16 * kick + sway);
    c.scale(u, u);
    c.translate(-600, -396);
    const bend = 46 + lift * 85 - 62 * kick;
    limb(c, true, bend);
    limb(c, false, bend);
    if (bow.naturalWidth) c.drawImage(bow, -100, -150, 700, 1350);
    const nock = 675 + 132 * lift - 360 * ease(kick * 3);
    const string = [416 + bend, -539, nock, 990, 416 + bend * 0.9, 1542];
    line(c, "#171729b8", 4, ...string);
    line(c, "#ffe3b188", 1.3, ...string);
    if (kick === 0) {
      const tx = 469 + lift * 17,
        ty = 523 + lift * 4;
      c.translate(nock, 990);
      c.rotate(Math.atan2(ty - 990, tx - nock));
      const length = Math.hypot(nock - tx, 990 - ty);
      shape(c, "#161a30", -7, -10, length, -4, length, 4, -7, 10);
      line(c, "#ffc287", 3, 0, 5, length, 2);
      shape(c, "#1d1e2c", length + 13, 0, length - 6, -8, length - 6, 8);
      shape(c, "#e81738", 12, -8, 32, -37, 107, -27, 146, -6);
      shape(c, "#ffcc7c", 35, -32, 102, -23, 76, -21, 23, -25);
      shape(c, "#c8173a", 12, 9, 38, 27, 102, 22, 146, 6);
      line(c, "#ffebae", 5, 15, 0, 106, 0);
      line(c, "#ef2640", 9, 0, -12, 0, 12);
    }
    c.restore();
  }

  function reticle(c, x, y, size, aim) {
    const gap = size * (0.091 + aim.spread * 0.274);
    c.save();
    c.translate(x, y);
    circle(c, 0, 0, gap, null, "#11182f99", 3);
    circle(c, 0, 0, gap, null, "#ffffffd9", 1.25);
    for (let i = 0; i < 4; i++) {
      line(c, "#111325", 4.4, gap * 0.77, 0, gap + size * 0.088, 0);
      line(c, "#fdfcf4", 1.75, gap * 0.77, 0, gap + size * 0.088, 0);
      c.rotate(tau / 4);
    }
    circle(c, 0, 0, 3.8, "#101a31", "#fff", 1);
    circle(c, 0, 0, 1.9, "#ff3040");
    c.restore();
  }

  class View {
    constructor(canvas, stage, width, height) {
      this.canvas = canvas;
      this.c = canvas.getContext("2d", { alpha: false });
      this.resize(stage, width, height);
    }

    resize(stage = this.stage, width, height) {
      if (stage !== this.stage) {
        this.stage = stage;
        this.target = board(stage.distance);
      }
      const w = width || this.canvas.clientWidth,
        h = height || this.canvas.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(devicePixelRatio, 2, Math.sqrt(3300000 / (w * h)));
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.c.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.x = w / 2;
      this.y = h * (w < h * 0.91 ? 0.4 : 0.438);
      this.base = stage.scale * Math.min(0.235 * w, 0.151 * h);
      this.size = stage.scale * Math.min(0.31 * w, 0.203 * h);
      this.travel = Math.max(this.size, Math.min(w * 0.16, h * 0.104));
      this.bowScale = Math.min(w / 985, h / 870);
      this.skyWidth = w / this.base + 5;
      this.skyHeight = (2 * (h - this.y)) / this.base + 5;
      this.landscape = paintRange(this.skyWidth, this.skyHeight, this.base, stage);
    }

    world(x, y, r, direction, shots, time) {
      const c = this.c;
      const { distance } = this.stage;
      const project = camera(x, y, r, direction, distance);
      const target = project(0, height, distance);
      const u = target.scale * radius;
      const w = this.skyWidth * r,
        h = this.skyHeight * r;
      c.drawImage(this.landscape, target.x - w / 2, target.y - h / 2, w, h);
      if (this.stage.night) meteors(c, target.x, target.y, r, time);
      else if (this.stage.venue === "Plener")
        birds(c, target.x + r * (3.25 + Math.sin(time * 0.19) * 1.6), target.y - 5.32 * r, r * 2.7, time);
      surroundings(c, project, time, this.stage);
      c.drawImage(
        this.target,
        target.x - (500 * u) / 364,
        target.y - (596 * u) / 364,
        (1000 * u) / 364,
        (1480 * u) / 364,
      );
      const point = (s) => project(s.x * radius, s.y * radius + height, distance);
      shots.forEach((s, i) => {
        if (Math.max(Math.abs(s.x), Math.abs(s.y)) <= 1.19) mark(c, point(s), i === shots.length - 1);
      });

      return { project, point, u };
    }

    binoculars(shots, time, zoom) {
      const { c, x, base } = this;
      const h = this.canvas.clientHeight;
      const cy = h * 0.437;
      const r = Math.min(h * 0.244, x * 0.59),
        offset = 0.51 * r;
      const edge = Math.acos(offset / r);
      c.save();
      c.fillStyle = "#030912e8";
      c.fillRect(0, 0, x * 2, h);
      c.beginPath();
      c.arc(x - offset, cy, r, edge, tau - edge);
      c.arc(x + offset, cy, r, Math.PI + edge, 3 * Math.PI - edge);
      c.closePath();
      c.lineWidth = 7;
      c.strokeStyle = "#131f33";
      c.stroke();
      c.lineWidth = 1.5;
      c.strokeStyle = "#93a6c5";
      c.stroke();
      c.clip();
      this.world(x, cy, base * zoom, { x: 0, y: 0 }, shots, time);
      const shading = c.createRadialGradient(x, cy, 0.65 * r, x, cy, 1.52 * r);
      shading.addColorStop(0, "#10253100");
      shading.addColorStop(1, "#040e21de");
      c.fillStyle = shading;
      c.fillRect(0, 0, x * 2, h);
      c.restore();
    }

    paint(round, now, reduced, magnification = 0) {
      const { x, y, c, base, size } = this;
      const { state, shots, hit, lock, landed, released } = round;
      const aiming = state === "aim";
      const flying = state === "flight";
      const landedNow = state === "impact" || state === "done";
      const time = reduced ? 0 : now / 1000;
      if (magnification && this.stage.scope && state === "ready") {
        this.binoculars(shots, time, magnification);
        return null;
      }
      const view = aiming ? round.aim(now, reduced) : lock;
      const phase = flying ? clamp((now - released) / (landed - released)) : 0;
      const impact = landedNow ? (now - landed) / 1000 : 0;
      const zoom = flying ? ease(phase) : landedNow ? 1 : 0;
      const reset = landedNow && shots.length < ArcheryRound.count ? ease((impact - 0.86) / 0.47) : 0;
      const lift = aiming ? ease((now - round.started) / 520) : flying ? 1 : 0;
      const aimWeight = aiming
        ? reduced
          ? 1
          : ease((now - round.started) / 320)
        : flying
          ? 1 - zoom * 0.95
          : landedNow
            ? 0.05 * (1 - reset)
            : 0;
      const direction = { x: (view?.x || 0) * aimWeight, y: (view?.y || 0) * aimWeight };
      const closeUp = Math.min(x * 0.85, this.canvas.clientHeight * 0.259);
      const zoomSize = zoom * (closeUp - size);
      const r = reduced
        ? size
        : base + (size - base) * Math.max(lift, zoom) * (1 - reset) + zoomSize * (1 - reset);
      const { project, point, u } = this.world(x, y, r, direction, shots, time);
      if (landedNow && !reduced && impact < 0.47) {
        const p = point(hit);
        c.globalAlpha = clamp(1 - impact / 0.47);
        circle(c, p.x, p.y, u * (0.03 + 0.49 * ease(impact / 0.47)), null, "#ffffed", 3);
        c.globalAlpha = 1;
      }
      if (flying && !reduced) arrowFlight(c, hit, project, phase);
      const visible = landedNow ? reset : flying ? 1 - ease(phase * 3.1) : 1;
      if (visible > 0) {
        c.globalAlpha = visible;
        const sway = 0.009 * Math.sin(time * 1.95) + (aiming ? view.fatigue : 0) * 0.023 * Math.cos(time * 4);
        equipment(
          c,
          x,
          y,
          this.bowScale,
          lift,
          flying ? Math.max(0.001, phase * 3) : 0,
          reduced ? 0 : sway,
          bows.get(this.stage.color),
        );
        c.globalAlpha = 1;
      }
      if (aiming) reticle(c, x, y, Math.max(96, r), view);
      return aiming ? view : null;
    }
  }

  function summary(canvas, shots) {
    const c = canvas.getContext("2d");
    const half = canvas.width / 2;
    c.setTransform(half * 0.78, 0, 0, half * 0.78, half, half);
    c.clearRect(-2, -2, 4, 4);
    face(c);
    shots.forEach(({ x, y, points }, i) => {
      if (!points) return;
      circle(c, x, y, 0.048, "#0f182a", "#fff", 0.015);
      c.fillStyle = "#fff";
      c.textBaseline = "middle";
      c.textAlign = "center";
      c.font = "bold .065px Arial";
      c.fillText(String(i + 1), x, y);
    });
  }

  return { View, summary };
})();
