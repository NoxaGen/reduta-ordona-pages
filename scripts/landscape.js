function paintRange(width, height, size, sunX) {
  // Keep the landscape static in world space. One unit spans one target radius.
  const canvas = document.createElement("canvas");
  const scale = Math.min(1.7 * size, 3200 / width, 2400 / height);
  canvas.width = Math.ceil(width * scale);
  canvas.height = Math.ceil(height * scale);
  const c = canvas.getContext("2d", { alpha: false });
  c.scale(scale, scale);
  c.translate(width / 2, height / 2);
  const left = -width / 2,
    top = -height / 2;
  let seed = 169;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  function poly(color, x, y, ...points) {
    c.beginPath();
    c.moveTo(x, y);
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }
  function gradient(y, end, colors) {
    const paint = c.createLinearGradient(0, y, 0, end);
    colors.forEach((v, i) => paint.addColorStop(i / (colors.length - 1), v));
    return paint;
  }
  function halo(x, y, r, colors) {
    const paint = c.createRadialGradient(x, y, 0, x, y, r);
    colors.forEach((color, i) => paint.addColorStop(i / (colors.length - 1), color));
    c.fillStyle = paint;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }

  c.fillStyle = gradient(-3.9, 0.15, ["#14274b", "#364982", "#876990", "#fc8c7c", "#ffd98f", "#ffeab9"]);
  c.fillRect(left, top, width, height);
  for (let i = 0; i < 110; i++) {
    const x = left + rand() * width,
      y = -3.6 + rand() * 2.9;
    const length = 0.32 + rand() ** 2 * 2.7;
    const h = length * (0.01 + 0.034 * rand());
    const slope = (sunX - x) * 0.013;
    poly(
      rand() > 0.36 ? "#ffb28638" : "#6671aa36",
      x,
      y,
      x + length * 0.18,
      y - h,
      x + length * 0.5,
      y - h * 0.51,
      x + length,
      y + slope,
      x + length * 0.45,
      y + slope * 0.55 + h * 0.48,
    );
    poly(
      "#ffe59555",
      x + length * 0.18,
      y + h,
      x + length * 0.65,
      y + h * 0.6 + slope * 0.7,
      x + length * 0.23,
      y + h * 1.35,
    );
  }
  const sunY = -0.96;
  halo(sunX, sunY, 2.4, ["#fff9ac", "#ffb65dbd", "#ff845733", "#f2694e00"]);
  halo(sunX, sunY, 0.7, ["#fffddf", "#fffabb", "#ffefac00"]);
  c.beginPath();
  c.arc(sunX, sunY, 0.42, 0, Math.PI * 2);
  c.fillStyle = "#fffdd5";
  c.fill();
  for (let i = 0; i < 16; i++) {
    const x = sunX - 1.6 + rand() * 2.9,
      y = sunY - 0.4 + rand() * 0.83;
    const span = 0.12 + rand() * 0.93;
    poly("#ffebaf8a", x, y, x + span * 0.54, y - 0.014, x + span, y + 0.003, x + span * 0.38, y + 0.009);
  }
  function pine(x, y, h, color) {
    const w = h * (0.12 + rand() * 0.12);
    c.beginPath();
    c.moveTo(x, y - h);
    for (const sign of [-1, 1]) {
      for (let j = 1; j <= 9; j++) {
        const step = sign === -1 ? j : 10 - j;
        const extent = w * sign * (0.09 + step * 0.1) * (0.78 + rand() * 0.34);
        const base = y - h * (1 - 0.101 * step);
        c.lineTo(x + extent * (sign === -1 ? 0.38 : 1), base - h * (sign === -1 ? 0.045 : 0));
        c.lineTo(x + extent * (sign === -1 ? 1 : 0.4), base - h * (sign === -1 ? 0 : 0.056));
      }
      if (sign === -1) {
        c.lineTo(x - w * 0.09, y - h * 0.11);
        c.lineTo(x - w * 0.08, y);
        c.lineTo(x + w * 0.08, y);
        c.lineTo(x + w * 0.095, y - h * 0.105);
      }
    }
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }
  for (const [layer, color] of ["#ec9076", "#bc6a73", "#7c5774", "#48456a", "#272f50", "#18273d"].entries()) {
    const step = 0.11 + layer * 0.008;
    const base = (x) =>
      -0.45 +
      layer * 0.24 -
      0.36 * Math.abs(Math.sin((x - sunX) * 0.53)) +
      0.17 * Math.sin(x * 1.5 + layer) +
      0.12 * Math.cos(x * 3.1 - layer * 1.7);
    let y = base(left);
    for (let x = left; x < -left; x += step) {
      const next = base(x + step) + rand() * 0.076;
      poly(color, x - 0.008, y, x + step + 0.01, next, x + step + 0.01, 2.5, x - 0.008, 2.5);
      if (layer < 3) {
        poly("#ffa37a38", x, y, x + step, next, x + step * 0.2, y + rand() * 0.2);
      } else {
        for (let i = 0; i < 4; i++) {
          const tx = x + (step * i) / 4;
          const pineHeight = (0.24 + rand() * 0.77) * (layer - 2) * 0.185;
          pine(tx, y + ((next - y) * i) / 4 + 0.06, pineHeight, color);
        }
      }
      y = next;
    }
  }
  for (let i = 0; i < 120; i++) {
    const x = (rand() > 0.5 ? 1 : -1) * (2.68 + rand() * 7.8);
    const h = Math.min(3.2, (Math.abs(x) - 1.9) * 0.55) * (0.42 + rand() * 0.78);
    pine(x, 0.78 + rand() * 0.29, h, rand() > 0.4 ? "#12223a" : "#192d47");
  }
  c.fillStyle = gradient(0.56, 3.8, ["#59606a", "#595669", "#36445d", "#23314c", "#0b1a33"]);
  c.fillRect(left, 0.84, width, height);
  for (let i = 0; i < 2600; i++) {
    const x = left + width * rand(),
      y = 0.78 + rand() * 0.31;
    const h = 0.025 + rand() * 0.11;
    poly(
      y < 0.84 ? "#192d47" : "#513c5266",
      x - 0.06,
      y + 0.06,
      x,
      y - h,
      x + 0.011,
      y - 0.02,
      x + 0.036,
      y - h * 0.5,
      x + 0.07,
      y + 0.03,
    );
  }
  for (let i = 0; i < 1400; i++) {
    const x = left + width * rand(),
      y = 0.9 + rand() ** 1.5 * 3;
    const len = (0.17 + rand() * 0.94) * (y * 0.36);
    const h = len * (0.01 + rand() * 0.08);
    const slope = (sunX - x) * 0.007;
    const lit = Math.abs(x - sunX) < rand() * 1.6 + 0.53;
    poly(
      lit ? "#ffbb7460" : rand() < 0.52 ? "#9e7b734d" : "#121e394d",
      x,
      y,
      x + len * 0.33,
      y - h,
      x + len,
      y + slope,
      x + len * 0.24,
      y + slope * 0.5 + h,
    );
  }
  for (let i = 0; i < 3200; i++) {
    const x = left + width * rand(),
      y = 1.2 + rand() * 3.5;
    const h = 0.004 + rand() * 0.015 * y,
      t = rand() * 0.02 * y;
    poly(
      rand() > 0.5 ? "#ffca8244" : "#0e1e37aa",
      x,
      y,
      x + t * 0.5,
      y - h,
      x + t * 0.34,
      y - h * 0.15,
      x + t,
      y - 0.014,
    );
  }
  halo(sunX, sunY, 3.6, ["#ffdd8a88", "#ffa44f66", "#ff754a30", "#ff6f3100"]);
  halo(sunX, 0.63, 2.5, ["#ffba6266", "#ff944038", "#ff844200"]);
  return canvas;
}
