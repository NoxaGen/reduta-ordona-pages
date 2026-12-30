function paintRange(width, height, size, stage) {
  const canvas = document.createElement("canvas");
  const scale = Math.min(2 * size, 3460 / width, 2400 / height);
  canvas.width = Math.ceil(width * scale);
  canvas.height = Math.ceil(height * scale);
  const c = canvas.getContext("2d", { alpha: false });
  c.scale(scale, scale);
  c.translate(width / 2, height / 2);
  const left = -width / 2,
    top = -height / 2;
  let seed = 812;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function polygon(fill, ...p) {
    c.fillStyle = fill;
    c.beginPath();
    c.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.closePath();
    c.fill();
  }
  function line(color, w, x, y, u, v) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.strokeStyle = color;
    c.lineWidth = w;
    c.stroke();
  }
  function rect(color, x, y, w, h) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function gradient(y, end, ...colors) {
    const g = c.createLinearGradient(0, y, 0, end);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }
  function disk(color, x, y, r) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  function light(x, y, r, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(255,235,174,0)");
    rect(g, x - r, y - r, 2 * r, 2 * r);
  }
  function brand(x, y, w) {
    c.save();
    c.translate(x, y);
    c.scale(w / 340, w / 340);
    c.textAlign = "center";
    c.font = "italic 900 26px Arial";
    c.fillStyle = "#fff";
    c.fillText("REDUTA ORDONA", 0, 10);
    for (const k of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const a = k * (138 + j * 11);
        polygon("#ff243b", a - 8, 11, a - 1, -11, a + 6, -11, a - 1, 11);
      }
    }
    c.restore();
  }

  function indoor() {
    const warm = stage.distance === 15;
    const edge = warm ? 2.91 : 3.85;
    const horizon = -0.36,
      floor = 1.56;
    const ridge = warm ? -2.4 : -3.05;
    const yAt = (y, k) => horizon + (y - horizon) * k;
    const wood = warm ? "#b55f33" : "#74505a";
    const steel = warm ? "#122941" : "#102844";
    const lightEdge = warm ? "#ffd98b" : "#d4f1ff";
    rect(gradient(top, ridge, "#223149", "#718297", "#d2c2ac"), left, top, width, height);
    rect(
      gradient(floor, -top, warm ? "#ae653e" : "#8a6151", warm ? "#da9a55" : "#b58c6d", "#523442", "#111c33"),
      left,
      floor,
      width,
      -top,
    );
    // Floorboards converge on the same vanishing point as the roof ribs.
    const end = (-top - horizon) / (floor - horizon);
    for (let x = left; x < -left; x += 0.146) {
      polygon(
        rand() > 0.4 ? "#fff1c119" : "#40191014",
        x,
        floor,
        x + 0.144,
        floor,
        (x + 0.144) * end,
        -top,
        x * end,
        -top,
      );
      line("#60253361", 0.005, x, floor, x * end, -top);
      for (let j = 0; j < 3; j++) {
        const k = 1 + rand() * (end - 1);
        line("#34193445", 0.006, x * k, yAt(floor, k), (x + 0.145) * k, yAt(floor, k));
      }
    }
    for (const k of [1.1, 1.56, 2.1, 2.8, 3.8]) {
      rect("#f3d9b451", left, yAt(floor, k), width, 0.014 * k);
    }
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      const wallEdge = edge * 7;
      const right = (y) => yAt(y, 7);
      const strip = (y0, y1, color) =>
        polygon(color, edge, y0, edge, y1, wallEdge, right(y1), wallEdge, right(y0));
      strip(-1.64, floor, gradient(-1.9, 1.48, "#c4bcb4", "#978b86", "#74635d"));
      strip(0.18, floor, wood);
      strip(1.43, floor, steel);
      strip(0.145, 0.195, "#ffd495");
      strip(-1.36, -0.14, "#192d45");
      strip(-1.4, -1.34, "#546373");
      for (let f = 1; f < 6; f += 0.105) {
        const d = f + 0.093;
        for (const [a, b] of [
          [-1.3, -0.72],
          [-0.69, -0.19],
        ]) {
          polygon(
            gradient(-1.43, -0.25, "#b7e7ff", "#fffcdb", warm ? "#ffdb98" : "#c6e7ed"),
            edge * f,
            yAt(a, f),
            edge * f,
            yAt(b, f),
            edge * d,
            yAt(b, d),
            edge * d,
            yAt(a, d),
          );
        }
        line("#47243675", 0.009, edge * f, yAt(0.2, f), edge * f, yAt(1.41, f));
      }
      for (let i = 0; i < 9; i++) {
        const x = (edge * i) / 9;
        const y = ridge + 0.81 * (x / edge) ** 2;
        line("#24324b85", 0.017, x, y, x * 7, right(y));
      }
      for (const f of [4.1, 3.05, 2.35, 1.84, 1.48, 1.19, 1]) {
        const x = edge * f,
          roof = yAt(ridge + 0.8, f),
          base = yAt(floor, f);
        rect(steel, x - 0.04 * f, roof, 0.145 * f, base - roof);
        rect("#3b6694", x - 0.024 * f, roof, 0.04 * f, base - roof);
        const point = yAt(ridge, f);
        for (const [col, weight, offset] of [
          [steel, 0.15, 0],
          ["#6687aa", 0.027, 0.058],
        ]) {
          c.beginPath();
          c.moveTo(0, point + offset * f);
          c.quadraticCurveTo(x * 0.52, point + offset * f, x, roof + offset * f);
          c.strokeStyle = col;
          c.lineWidth = weight * f;
          c.stroke();
        }
        line(steel, 0.07 * f, x, roof + 0.66 * f, x * 0.73, roof - 0.31 * f);
        line("#6381a3", 0.015 * f, x, roof + 0.66 * f, x * 0.73, roof - 0.31 * f);
        rect("#29374f", x - 0.145 * f, base - 0.17 * f, 0.29 * f, 0.19 * f);
        rect("#405071", x - 0.13 * f, base - 0.165 * f, 0.08 * f, 0.167 * f);
        const lx = 0.52 * x,
          ly = point + 0.39 * f;
        rect("#262b3c", lx - 0.34 * f, ly - 0.088 * f, 0.73 * f, 0.129 * f);
        rect("#fffce1", lx - 0.32 * f, ly, 0.69 * f, 0.045 * f);
        light(lx, ly, 0.76 * f, "#fff8da85");
      }
      for (let i = 0; i < 5; i++) {
        const k = 1.05 + i * 0.46;
        polygon(
          "#fff7ca21",
          edge * k,
          yAt(floor, k),
          edge * (k + 0.28),
          yAt(floor, k + 0.28),
          -0.25,
          yAt(floor, k + 0.74),
          -0.2,
          yAt(floor, k + 0.51),
        );
      }
      c.restore();
    }
    rect(gradient(ridge, floor, "#3d4a5b", "#1d3540", "#0e242e"), -edge, ridge, edge * 2, floor - ridge);
    for (let x = -edge; x < edge; x += 0.077) {
      rect("rgba(2,12,25," + (0.05 + rand() * 0.32) + ")", x, ridge, 0.039, floor - ridge);
      rect("#a9cccf15", x + 0.051, ridge, 0.014, floor - ridge);
    }
    rect("#132234", -edge, ridge, edge * 2, 0.24);
    rect("#304a5e", -edge, floor - 0.11, edge * 2, 0.12);
    const logoY = ridge + 0.56;
    rect("#101827", -1.92, logoY - 0.28, 3.84, 0.56);
    brand(0, logoY, 3.38);
    for (const sign of [-1, 1]) {
      const x = sign * edge * 0.79;
      const y = ridge + 0.38;
      const size = warm ? 0.69 : 0.96;
      const length = warm ? 1.66 : 2.08;
      rect("#050e1d66", x - size / 2 + 0.065, y + 0.07, size, length);
      rect("#faf5e8", x - size / 2, y, size, length);
      rect("#dd1133", x - size / 2, y + length / 2, size, length / 2);
      polygon("#94213b70", x - size / 2, y + length, x - size / 2, y + length / 2, x + size / 2, y + length);
      rect("#fffae7", x - size / 2 - 0.06, y - 0.017, size + 0.12, 0.035);
      line("#ffffff99", 0.01, x - size / 2, y, x - size / 2, ridge + 0.19);
      line("#ffffff99", 0.01, x + size / 2, y, x + size / 2, ridge + 0.19);
      light(sign * edge * 0.6, ridge + 0.08, 1.81, "#ffe7ba3d");
    }
    for (const k of [-1, 1]) {
      for (const x of [1.47, 2.28]) {
        const a = k * x;
        polygon(
          x === 1.47 ? "#fff3d4cc" : "#0d4350b5",
          a,
          floor,
          a + 0.035,
          floor,
          (a + 0.035) * end,
          -top,
          a * end,
          -top,
        );
      }
      light(k * edge * 1.35, -1, 2.9, warm ? "#ffcf815e" : "#d2ebff3b");
      line(lightEdge, 0.02, k * edge, floor, k * edge * end, -top);
    }
  }

  function hangar(x, y, k) {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    polygon("#382c38aa", 0.2, 0, -12, -1, -17, 1.9, -3.1, 0.42);
    polygon(
      gradient(-5, 0.1, "#e98d74", "#b82c32", "#68172c"),
      -15,
      -2.68,
      -3.26,
      -5.22,
      -3.1,
      0.1,
      -15,
      -0.83,
    );
    for (let i = 0; i < 62; i++) {
      const p = i / 62,
        dx = -3.1 - 11.9 * p;
      line("#78152b87", 0.047, dx, -5.17 + 2.55 * p, dx - 0.21, 0.04 - 0.86 * p);
    }
    const arch = () => {
      c.beginPath();
      c.moveTo(-6.54, 0);
      c.bezierCurveTo(-6.54, -3.86, -5.33, -5.22, -3.25, -5.22);
      c.bezierCurveTo(-1.16, -5.22, 0, -3.48, 0, 0);
      c.closePath();
    };
    arch();
    c.fillStyle = stage.night
      ? gradient(-5.27, 0, "#ce455b", "#8d1d46", "#261d40")
      : gradient(-5.27, 0, "#fe6544", "#d3182a", "#96162a");
    c.fill();
    c.save();
    c.clip();
    for (let i = -6.55; i < 0; i += 0.106) {
      rect("#630e224f", i, -5.3, 0.032, 5.3);
      rect("#ffe8a335", i + 0.038, -5.3, 0.017, 5.3);
    }
    c.restore();
    arch();
    c.strokeStyle = "#ffe7bd";
    c.lineWidth = 0.072;
    c.stroke();
    rect("#6e1820", -6.6, -0.19, 6.6, 0.19);
    for (const wx of [-4.47, -2.21]) {
      rect("#672029", wx, -4.06, 0.53, 0.78);
      rect("#e19b76", wx + 0.04, -4, 0.42, 0.67);
      rect("#152336", wx + 0.08, -3.97, 0.34, 0.56);
    }
    rect("#321735", -3.63, -3, 0.82, 2.95);
    rect("#2b3439", -3.58, -2.94, 0.72, 2.9);
    polygon("#b5a999", -4.65, 0.18, -4.68, -2.08, -1.05, -2.22, -1.05, 0);
    rect("#fff2db", -4.66, -2.06, 3.54, 2.21);
    polygon("#8b554a", -6.98, -1.78, -4.64, -2.06, -4.66, 0.15, -6.98, -0.19);
    polygon("#202635", -7.35, -1.78, -4.78, -2.25, -0.72, -2.21, -0.75, -1.98, -4.71, -2.01, -7.35, -1.6);
    for (const x of [-6.61, -5.81, -5.02]) rect("#362434", x, -1.43, 0.44, 0.88);
    c.save();
    c.translate(-2.87, -1.09);
    c.scale(0.009, 0.009);
    c.textAlign = "center";
    c.font = "900 48px Arial";
    c.fillStyle = "#182136";
    c.fillText("REDUTA", 0, 0);
    c.fillStyle = "#d91532";
    c.fillText("ORDONA", 0, 44);
    c.restore();
    if (stage.night) {
      rect("#1c143544", -7.35, -2.19, 6.62, 2.32);
      for (const x of [-4.47, -2.21]) {
        rect("#ffd589", x + 0.08, -3.97, 0.34, 0.56);
        light(x + 0.25, -3.74, 1.21, "#ff984ad9");
      }
      for (const x of [-6.61, -5.81, -5.02]) {
        rect("#ffc979", x, -1.43, 0.44, 0.88);
        light(x + 0.21, -1.03, 1.31, "#ff803d9a");
      }
      light(-2.87, -1, 1.88, "#ffc4817a");
    }
    c.restore();
  }

  function twilight() {
    const upper = Math.max(top * 0.88, -26);
    rect(
      gradient(upper, -1, "#040e2a", "#14204d", "#38366e", "#944c7b", "#fd8865", "#ffb962"),
      left,
      top,
      width,
      2 - top,
    );
    for (let i = 0; i < width * 9; i++) {
      const x = left + width * rand(),
        y = top * rand() - 4;
      const r = 0.009 + 0.07 * rand() ** 5;
      disk(rand() > 0.36 ? "#fff0d9ce" : "#73baff95", x, y, r);
      if (r > 0.068) {
        line("#ffeab980", 0.026, x - r * 2.7, y, x + r * 2.7, y);
        line("#ffebc590", 0.026, x, y - r * 3, x, y + r * 3);
      }
    }
    const moonX = Math.min(-left * 0.55, 13);
    const moonY = -10.3;
    light(moonX, moonY, 6.7, "#ffcf8e66");
    light(moonX, moonY, 2.4, "#fffde6aa");
    disk("#fff1c8", moonX, moonY, 1.12);
    for (let i = 0; i < 22; i++) {
      const angle = rand() * Math.PI * 2;
      const radius = rand() * 0.84;
      disk("#e8bf8c52", moonX + Math.cos(angle) * radius, moonY + Math.sin(angle) * radius, rand() * 0.19);
    }
    for (let i = 0; i < 50; i++) {
      const x = left + rand() * width,
        y = -3.2 - rand() * 8.5;
      const r = 0.25 + rand() * 3.8;
      polygon(
        rand() > 0.45 ? "#291c505e" : "#ff907a3d",
        x,
        y,
        x + r * 0.6,
        y - r * 0.087,
        x + r * 1.1,
        y - 0.09 * r,
        x + r * 1.64,
        y - 0.13 * r,
        x + r * 3.1,
        y + 0.04 * r,
      );
    }
  }

  function outdoor() {
    const night = stage.night;
    if (night) twilight();
    const far = stage.scope;
    const sunX = Math.min(-left * 0.52, far ? 10 : 6);
    if (!night) {
      rect(
        gradient(top * 0.72, 0.55, far ? "#3464ac" : "#237ec7", "#8ad9f5", "#fff7c0"),
        left,
        top,
        width,
        height,
      );
      for (let i = 0; i < 48; i++) {
        const x = left + width * rand(),
          y = top * 0.63 * rand() - 3.5;
        const r = rand() * 2.9 + 0.3;
        polygon(
          "#fffce683",
          x,
          y,
          x + r,
          y - 0.1 * r,
          x + r * 1.6,
          y - 0.06 * r,
          x + r * 2,
          y - 0.23 * r,
          x + r * 2.8,
          y - 0.12 * r,
          x + r * 5,
          y + 0.06 * r,
        );
      }
      light(sunX, -5.87, 8, "#fff5bceb");
      disk("#fffeda", sunX, -5.87, 0.74);
    }
    for (let i = 0; i < 3; i++) {
      for (let x = left; x < -left; x += 0.27) {
        const ridge = (u) => -3.3 + 0.64 * Math.sin(u * 0.39 + i) + 0.35 * Math.cos(u * 1.18) + i * 0.8;
        polygon(
          (night ? ["#884f76", "#513c66", "#312f55"] : ["#74a4ab", "#4a8981", "#396b5d"])[i],
          x,
          ridge(x),
          x + 0.32,
          ridge(x + 0.32),
          x + 0.32,
          2,
          x,
          2,
        );
      }
    }
    const foliage = night
      ? ["#45416d", "#2c2e55", "#1c2342", "#131933"]
      : ["#88a94c", "#49824f", "#215f49", "#1d4c42"];
    function tree(x, y, h) {
      const crown = rand() > 0.42;
      const w = h * (crown ? 0.27 : 0.157);
      line(night ? "#12162e" : "#314139", 0.058 * h, x, y, x, y - h * 0.78);
      for (let i = 0; i < 42; i++) {
        const level = i / 42,
          off = (rand() - 0.5) * w * 1.6;
        const rad = w * (0.18 + rand() * 0.41) * (crown ? 1 : 1 - 0.63 * level);
        const xx = x + off * (crown ? 0.94 : 1 - level),
          yy = y - h * (0.28 + level * 0.62);
        const tone = level + rand() * 0.17 + off * 0.12;
        disk(foliage[tone > 0.92 ? 0 : tone > 0.64 ? 1 : tone > 0.35 ? 2 : 3], xx, yy, rad);
        disk(night ? "#b895d421" : "#b6d36740", xx + 0.22 * rad, yy - 0.39 * rad, 0.61 * rad);
      }
    }
    for (let i = 0; i < width * 1.45; i++) {
      const x = left + rand() * width;
      tree(x, 0.57, 1.92 + Math.abs(Math.sin(x * 0.31)) * (1.3 + rand() * 3.05));
    }
    rect(
      night
        ? gradient(0.92, -top * 0.92, "#384568", "#253558", "#192441", "#101932", "#0c1123")
        : gradient(0.92, -top * 0.92, "#dbe482", "#9bb948", "#6d983f", "#336740", "#133f39"),
      left,
      0.88,
      width,
      -top,
    );
    c.save();
    if (night) c.globalAlpha = 0.6;
    for (let x = left; x < -left; x += 0.25) {
      const a = rand() * 0.09;
      rect(rand() > 0.56 ? "#8b7b62" : "#796c57", x, -1.06 + a, 0.255, 2.17);
      rect("#504e41", x, -1.06 + a, 0.033, 2.2);
      rect("#d7b982", x + 0.032, -1.06 + a, 0.022, 2.2);
    }
    for (const y of [-0.89, 0.57]) {
      rect("#514e42", left, y, width, 0.11);
      rect("#b9a687", left, y, width, 0.036);
    }
    for (let x = left; x < -left; x += 2.35) {
      rect("#514e46", x, -1.21, 0.145, 2.41);
      rect("#c9bd9e", x, -1.21, 0.043, 2.41);
    }
    for (let i = 0; i < 900; i++) {
      const x = left + rand() * width;
      disk(rand() > 0.45 ? "#486c36" : "#628236", x, 1.14, rand() * 0.18 + 0.054);
    }
    c.restore();
    if (night) rect("#0a0c29aa", left, -1.23, width, 2.62);
    for (let i = 0; i < 16; i++) {
      const k = i * 0.88;
      polygon(
        night ? "#13173530" : i % 2 ? "#fbe7901a" : "#133d3317",
        -2 - k * 0.93,
        1.2,
        -2 - k * 0.93 - 0.94,
        1.2,
        -top * (-2.06 - k * 0.77),
        -top,
        -top * (-1.29 - k * 0.77),
        -top,
      );
    }
    for (let i = 0; i < 5400; i++) {
      const x = left + rand() * width,
        y = 1.2 + rand() ** 1.5 * (-top - 1.2);
      const h = (0.032 + rand() * 0.086) * y,
        b = 0.028 * y;
      const blade = night
        ? rand() > 0.43
          ? "#11152f53"
          : "#8c8ed539"
        : rand() > 0.63
          ? "#fff1a059"
          : rand() > 0.4
            ? "#174c382b"
            : "#b3d94b55";
      polygon(
        blade,
        x,
        y,
        x + b * 0.37,
        y - h * 0.36,
        x + b * 0.32,
        y - h,
        x + b,
        y - h * 0.45,
        x + b * 1.55,
        y - h * 0.77,
        x + b * 1.28,
        y,
      );
    }
    hangar(-Math.min(-left * 0.38, 3.05), 1.9, Math.min(1.34, -left * 0.092));
    for (let i = 0; i < 180; i++) {
      const x = left + rand() * width;
      if (x > 2.87 || x < -3.1) disk(night ? "#242949ba" : "#487938b8", x, 1.87 + rand() * 0.2, rand() * 0.1);
    }
    if (night) {
      rect(gradient(-4, 4, "#14133500", "#15113842", "#0a0b285a"), left, -4, width, -top + 5);
      light(0, 0.15, 3.8, "#ff935a42");
    } else light(sunX, -5.87, 9, "#ffe88554");
  }

  if (stage.venue === "Hala") indoor();
  else outdoor();
  return canvas;
}
