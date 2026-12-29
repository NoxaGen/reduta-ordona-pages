const ArcheryRound = (() => {
  const count = 6;
  const distance = 30;
  const radius = 0.5;
  const height = 0.18;
  const clamp = (n, low = 0, high = 1) => Math.min(high, Math.max(low, n));
  const ease = (n) => clamp(n) ** 2 * (3 - 2 * clamp(n));

  // Aim and hit coordinates use the target radius as a unit, positive down.
  function points({ x, y }) {
    return Math.max(0, 11 - Math.max(1, Math.ceil(Math.hypot(x, y) * 10 - 1e-8)));
  }

  function sight(seconds, index, input, reduced) {
    const draw = ease(seconds / 0.95);
    const fatigue = ease((seconds - 3.2) / 3.8);
    const spread = 1 - draw + fatigue;
    const angle = 2.45 + 2.4 * index;
    const drift = (0.047 + 0.28 * spread) * (reduced ? 0.45 : 1);
    const time = seconds * (reduced ? 0.72 : 1);
    const reach = ease(seconds / 0.55);
    return {
      draw,
      spread,
      fatigue,
      x:
        input.x +
        reach * 0.72 * Math.cos(angle) +
        drift * (Math.sin(time * 2.9 + index) + 0.3 * Math.sin(time * 6.1)),
      y:
        input.y +
        reach * (0.25 + 0.46 * Math.sin(angle)) +
        drift * (Math.cos(time * 3.4) + 0.26 * Math.sin(time * 4.7 + index)),
    };
  }

  function release(aim) {
    const speed = 28 + 22 * aim.draw;
    const duration = distance / speed;
    // The sight compensates for gravity at full draw.
    const drop = 4.905 * (duration ** 2 - (distance / 50) ** 2);
    const hit = { x: aim.x, y: aim.y + drop / radius };
    return { ...hit, duration, points: points(hit) };
  }

  function trajectory(hit, fraction) {
    const t = clamp(fraction);
    const arc = 4.905 * hit.duration ** 2 * t * (1 - t);
    return {
      x: t * hit.x * radius,
      y: t * (height + hit.y * radius) + 0.072 * (1 - t) - arc,
      z: distance * t,
    };
  }

  // Rotate a ray through the current sight point, then project from the shooting line.
  function camera(cx, cy, size, aim) {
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
      return sight((now - this.started) / 1000, this.shots.length, this.input, reduced);
    }

    cancel() {
      if (this.state === "aim") this.state = "ready";
    }

    shoot(now, reduced) {
      if (this.state !== "aim") return false;
      this.lock = this.aim(now, reduced);
      this.hit = release(this.lock);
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

  return { count, height, radius, distance, points, trajectory, camera, ease, clamp, Round };
})();
