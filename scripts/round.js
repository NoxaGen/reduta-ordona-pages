const ArcheryRound = (() => {
  const count = 6;
  const stages = [
    { distance: 15, weight: 18, scale: 0.76, color: "red", venue: "Hala", name: "Rozgrzewka" },
    { distance: 30, weight: 28, scale: 0.48, color: "blue", venue: "Hala", name: "Precyzja" },
    { distance: 60, weight: 42, scale: 0.33, color: "gold", venue: "Plener", name: "Długi tor" },
    {
      distance: 90,
      movement: 0.95,
      weight: 48,
      scale: 0.17,
      color: "mint",
      venue: "Plener",
      name: "Sokole oko",
      scope: true,
    },
  ];
  const bonus = {
    distance: 120,
    movement: 1.05,
    weight: 54,
    scale: 0.135,
    color: "violet",
    venue: "Plener",
    name: "Noc meteorów",
    scope: true,
    night: true,
  };
  const limit = count * stages.length * 10;
  const radius = 0.5;
  const height = 0.18;
  const clamp = (n, low = 0, high = 1) => Math.min(high, Math.max(low, n));
  const ease = (n) => clamp(n) ** 2 * (3 - 2 * clamp(n));

  // Aim and hit coordinates use the target radius as a unit, positive down.
  function points({ x, y }) {
    return Math.max(0, 11 - Math.max(1, Math.ceil(Math.hypot(x, y) * 10 - 1e-8)));
  }

  function sight(seconds, index, input, reduced, stage) {
    const load = (stage.weight - 18) / 30;
    const draw = ease(seconds / (0.85 + load * 0.42));
    const steadyUntil = stage.night ? 1.98 : 3.34 - load * 1.04;
    const fatigue = ease((seconds - steadyUntil) / (3.35 - load * 1.22));
    const spread = 1 - draw + fatigue;
    const angle = 2.45 + 2.4 * index + load * 4.1;
    const sway = stage.night ? 0.295 : 0.071 + 0.145 * load;
    const movement = stage.movement ?? 1;
    const drift = movement * (sway + (0.26 + 0.24 * load) * spread) * (reduced ? 0.6 : 1);
    const time = seconds * (1.07 + load * 0.24) * (reduced ? 0.65 : 1);
    const gust = stage.night ? movement * 0.18 * Math.sin(time * 1.64 + index) * Math.sin(time * 3.1) : 0;
    const reach = ease(seconds / 0.55);
    return {
      draw,
      spread,
      fatigue,
      x:
        input.x +
        reach * (0.69 + load * 0.28) * Math.cos(angle) +
        gust +
        drift * (Math.sin(time * 2.9 + index) + 0.3 * Math.sin(time * 6.1)),
      y:
        input.y +
        reach * (0.29 + (0.43 + 0.18 * load) * Math.sin(angle)) +
        drift * (Math.cos(time * 3.4) + 0.26 * Math.sin(time * 4.7 + index)),
    };
  }

  function release(aim, { distance, weight }) {
    const fullSpeed = 50 * Math.sqrt(weight / 28);
    const speed = fullSpeed * (0.56 + 0.44 * aim.draw);
    const duration = distance / speed;
    // The sight compensates for gravity at full draw.
    const drop = 4.905 * (duration ** 2 - (distance / fullSpeed) ** 2);
    const hit = { x: aim.x, y: aim.y + drop / radius };
    return { ...hit, distance, duration, points: points(hit) };
  }

  function trajectory(hit, fraction) {
    const t = clamp(fraction);
    const arc = 4.905 * hit.duration ** 2 * t * (1 - t);
    return {
      x: t * hit.x * radius,
      y: t * (height + hit.y * radius) + 0.072 * (1 - t) - arc,
      z: hit.distance * t,
    };
  }

  // Rotate a ray through the current sight point, then project from the shooting line.
  function camera(cx, cy, size, aim, distance) {
    const yaw = Math.atan2(aim.x * radius, distance);
    const pitch = Math.atan2((height + aim.y * radius) * Math.cos(yaw), distance);
    const sy = Math.sin(yaw),
      cyaw = Math.cos(yaw);
    const sp = Math.sin(pitch),
      cp = Math.cos(pitch);
    const focal = (size * distance) / radius;
    return (x, y, z) => {
      const depth = z * cyaw + x * sy;
      const scale = focal / (depth * cp + y * sp);
      return {
        x: cx + (x * cyaw - z * sy) * scale,
        y: cy + (y * cp - depth * sp) * scale,
        scale,
      };
    };
  }

  class Round {
    constructor(stage = stages[0]) {
      this.stage = stage;
    }
    shots = [];
    state = "ready";
    input = { x: 0, y: 0 };

    get total() {
      return this.shots.reduce((sum, hit) => sum + hit.points, 0);
    }

    begin(now) {
      if (this.state !== "ready") return false;
      this.started = now;
      this.input = { x: 0, y: 0 };
      this.state = "aim";
      return true;
    }

    move(dx, dy) {
      if (this.state !== "aim") return;
      this.input.x = clamp(this.input.x + dx, -1.32, 1.32);
      this.input.y = clamp(this.input.y + dy, -1.32, 1.32);
    }

    drag(dx, dy, size, type) {
      const ratio = (type === "mouse" ? 1 : 1.08) / size;
      this.move(dx * ratio, dy * ratio);
    }

    aim(now, reduced) {
      return sight((now - this.started) / 1000, this.shots.length, this.input, reduced, this.stage);
    }

    cancel() {
      if (this.state === "aim") this.state = "ready";
    }

    shoot(now, reduced) {
      if (this.state !== "aim") return false;
      this.lock = this.aim(now, reduced);
      this.hit = release(this.lock, this.stage);
      this.state = "flight";
      this.released = now;
      this.landed = now + (reduced ? 80 : this.hit.duration * 1000);
      return true;
    }

    tick(now, reduced) {
      if (this.state === "flight" && now >= this.landed) {
        this.shots.push(this.hit);
        this.state = "impact";
        this.landed = now;
      } else if (this.state === "impact" && now - this.landed >= (reduced ? 780 : 1330)) {
        this.state = this.shots.length === count ? "done" : "ready";
      }
    }
  }

  class Match {
    rounds = [new Round()];
    get current() {
      return this.rounds.at(-1);
    }
    get total() {
      return this.rounds.reduce((sum, r) => sum + r.total, 0);
    }
    get complete() {
      return this.rounds.length === stages.length && this.current.state === "done";
    }
    get perfect() {
      return this.complete && this.total === limit;
    }
    advance() {
      if (this.current.state !== "done" || this.complete) return false;
      this.rounds.push(new Round(stages[this.rounds.length]));
      return true;
    }
    get hits() {
      return this.rounds.flatMap((r) => r.shots.map(({ x, y }) => [x, y]));
    }
  }

  return {
    count,
    height,
    radius,
    stages,
    bonus,
    limit,
    points,
    trajectory,
    camera,
    ease,
    clamp,
    Round,
    Match,
  };
})();
