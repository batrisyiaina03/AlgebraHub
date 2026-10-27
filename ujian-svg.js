/* ===========================================================================
   UJIAN SVG — diagram builders for the exam papers.
   ---------------------------------------------------------------------------
   Every diagram produced here is rendered inside a ".no-frac" wrapper by the
   exam renderer. That is important: the app's fraction formatter (fracFmt)
   rewrites text nodes into HTML <span class="frac"> elements, and an SVG
   <text> node cannot display an HTML <span> — it would vanish.

   As a second layer of safety, no diagram text ever contains a "/" character.
   =========================================================================== */

const UJIAN_SVG = (() => {
  const PURPLE = "#7C3AED";
  const INK    = "#2E2A45";
  const MUTED  = "#6B6880";
  const GRID   = "#ECE7FB";
  const AXIS   = "#8A86A0";
  const RED    = "#EF4444";
  const GREEN  = "#10B981";

  // -------------------------------------------------------------------------
  // NUMBER LINE
  //   o: { from, to, step, shade:{from,to},
  //        boundary:{at,open}, boundary2:{at,open}, caption }
  // -------------------------------------------------------------------------
  function numberLine(o) {
    const from = o.from ?? -5;
    const to   = o.to ?? 5;
    const step = o.step ?? 1;
    const W = o.width ?? 560;
    const H = o.height ?? 120;
    const padL = 42, padR = 42;
    const y = 62;
    const X = v => padL + (v - from) / (to - from) * (W - padL - padR);

    let ticks = "";
    const n = Math.max(1, Math.round((to - from) / step));
    for (let i = 0; i <= n; i++) {
      const v = +(from + i * step).toFixed(6);
      const x = X(v);
      ticks += `<line x1="${x}" y1="${y - 7}" x2="${x}" y2="${y + 7}" stroke="${AXIS}" stroke-width="1.5"/>`;
      ticks += `<text x="${x}" y="${y + 26}" font-size="13" text-anchor="middle" fill="${MUTED}" font-family="Nunito, sans-serif">${v}</text>`;
    }

    let shade = "";
    if (o.shade) {
      const s = o.shade;
      const a = X(Math.max(from, Math.min(s.from, s.to)));
      const b = X(Math.min(to, Math.max(s.from, s.to)));
      shade = `<rect x="${Math.min(a, b)}" y="${y - 24}" width="${Math.abs(b - a)}" height="48" rx="3" fill="${o.shadeColor || "#C9B6F6"}" opacity="0.5"/>`;
    }

    const dot = (b) => {
      if (!b) return "";
      const bx = X(b.at);
      return b.open
        ? `<circle cx="${bx}" cy="${y}" r="6.5" fill="#FFFFFF" stroke="${PURPLE}" stroke-width="2.6"/>`
        : `<circle cx="${bx}" cy="${y}" r="6" fill="${PURPLE}"/>`;
    };

    const cap = o.caption
      ? `<text x="${W / 2}" y="16" font-size="14" text-anchor="middle" fill="${INK}" font-family="Fredoka, sans-serif" font-weight="600">${o.caption}</text>`
      : "";

    return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;height:auto" role="img">
      ${cap}${shade}
      <line x1="${padL - 14}" y1="${y}" x2="${W - padR + 14}" y2="${y}" stroke="${INK}" stroke-width="2"/>
      <path d="M ${padL - 14} ${y} l 9 -5 v 10 z" fill="${INK}"/>
      <path d="M ${W - padR + 14} ${y} l -9 -5 v 10 z" fill="${INK}"/>
      ${ticks}${dot(o.boundary)}${dot(o.boundary2)}
    </svg>`;
  }

  // -------------------------------------------------------------------------
  // GRAPH FRAME — grid, axes, arrow heads, tick labels.
  // -------------------------------------------------------------------------
  function frame(o) {
    const xMin = o.xMin, xMax = o.xMax, yMin = o.yMin, yMax = o.yMax;
    const W = o.width ?? 520;
    const H = (o.height ?? 330) + (o.caption ? 24 : 0);
    const M = { l: 50, r: 18, t: 16, b: 40 };
    const PW = W - M.l - M.r, PH = H - M.t - M.b;
    const X = v => M.l + (v - xMin) / (xMax - xMin) * PW;
    const Y = v => M.t + (yMax - v) / (yMax - yMin) * PH;

    let grid = "";
    const xStep = o.xStep ?? 1, yStep = o.yStep ?? 1;
    for (let v = xMin; v <= xMax + 1e-9; v += xStep) {
      const x = X(v);
      grid += `<line x1="${x}" y1="${M.t}" x2="${x}" y2="${M.t + PH}" stroke="${GRID}" stroke-width="1"/>`;
    }
    for (let v = yMin; v <= yMax + 1e-9; v += yStep) {
      const y = Y(v);
      grid += `<line x1="${M.l}" y1="${y}" x2="${M.l + PW}" y2="${y}" stroke="${GRID}" stroke-width="1"/>`;
    }

    const y0 = Y(Math.max(yMin, Math.min(0, yMax)));
    const x0 = X(Math.max(xMin, Math.min(0, xMax)));

    let axes = "";
    axes += `<line x1="${M.l}" y1="${y0}" x2="${M.l + PW + 8}" y2="${y0}" stroke="${AXIS}" stroke-width="1.6"/>`;
    axes += `<path d="M ${M.l + PW + 8} ${y0} l -8 -4.5 v 9 z" fill="${AXIS}"/>`;
    axes += `<line x1="${x0}" y1="${M.t + PH}" x2="${x0}" y2="${M.t - 8}" stroke="${AXIS}" stroke-width="1.6"/>`;
    axes += `<path d="M ${x0} ${M.t - 8} l -4.5 8 h 9 z" fill="${AXIS}"/>`;
    axes += `<text x="${M.l + PW + 12}" y="${y0 + 16}" font-size="14" fill="${INK}" font-family="Fredoka, sans-serif" font-style="italic">x</text>`;
    axes += `<text x="${x0 - 15}" y="${M.t - 11}" font-size="14" fill="${INK}" font-family="Fredoka, sans-serif" font-style="italic">y</text>`;

    let labels = "";
    for (let v = xMin; v <= xMax + 1e-9; v += xStep) {
      if (v === 0) continue;
      labels += `<text x="${X(v)}" y="${y0 + 17}" font-size="11" text-anchor="middle" fill="${MUTED}" font-family="Nunito, sans-serif">${+v.toFixed(4)}</text>`;
    }
    for (let v = yMin; v <= yMax + 1e-9; v += yStep) {
      if (v === 0) continue;
      labels += `<text x="${x0 - 8}" y="${Y(v) + 4}" font-size="11" text-anchor="end" fill="${MUTED}" font-family="Nunito, sans-serif">${+v.toFixed(4)}</text>`;
    }

    const cap = o.caption
      ? `<text x="${W / 2}" y="${H - 5}" font-size="13" text-anchor="middle" fill="${INK}" font-family="Fredoka, sans-serif" font-weight="600">${o.caption}</text>`
      : "";

    return { X, Y, W, H, M, PW, PH, svg: grid + axes + labels + cap };
  }

  // -------------------------------------------------------------------------
  // STRAIGHT LINE GRAPH — y = mx + c
  //   o: { id, m, c, xMin, xMax, yMin, yMax, points:[[x,y]], caption }
  // -------------------------------------------------------------------------
  function lineGraph(o) {
    const f = frame(o);
    const { X, Y } = f;
    const y1 = o.m * o.xMin + o.c;
    const y2 = o.m * o.xMax + o.c;
    const d = `M ${X(o.xMin)} ${Y(y1)} L ${X(o.xMax)} ${Y(y2)}`;

    let dots = "";
    (o.points || []).forEach(([px, py]) => {
      dots += `<circle cx="${X(px)}" cy="${Y(py)}" r="5" fill="${PURPLE}" stroke="#FFFFFF" stroke-width="2"/>`;
    });

    const clipId = `uj-clip-${o.id || "a"}`;
    const clip = `<clipPath id="${clipId}"><rect x="${f.M.l}" y="${f.M.t}" width="${f.PW}" height="${f.PH}"/></clipPath>`;

    return `<svg viewBox="0 0 ${f.W} ${f.H}" width="100%" style="max-width:${f.W}px;height:auto" role="img">
      <defs>${clip}</defs>
      ${f.svg}
      <g clip-path="url(#${clipId})">
        <path d="${d}" stroke="${RED}" stroke-width="2.8" fill="none" stroke-linecap="round"/>
      </g>
      ${dots}
    </svg>`;
  }

  // -------------------------------------------------------------------------
  // PARABOLA — y = a(x − h)² + k
  //   o: { id, a, h, k, xMin, xMax, yMin, yMax, points:[[x,y]], caption }
  // -------------------------------------------------------------------------
  function parabola(o) {
    const f = frame(o);
    const { X, Y } = f;
    const g = x => o.a * (x - o.h) ** 2 + o.k;

    const N = 200;
    let path = "";
    let started = false;
    for (let i = 0; i <= N; i++) {
      const x = o.xMin + (o.xMax - o.xMin) * (i / N);
      const y = g(x);
      if (y < o.yMin - 6 || y > o.yMax + 6) { started = false; continue; }
      path += (started ? " L " : "M ") + `${X(x).toFixed(2)} ${Y(y).toFixed(2)}`;
      started = true;
    }

    let dots = "";
    (o.points || []).forEach(([px, py]) => {
      dots += `<circle cx="${X(px)}" cy="${Y(py)}" r="5" fill="${PURPLE}" stroke="#FFFFFF" stroke-width="2"/>`;
    });

    let vertex = "";
    if (g(o.h) >= o.yMin && g(o.h) <= o.yMax) {
      vertex = `<circle cx="${X(o.h)}" cy="${Y(g(o.h))}" r="4.5" fill="${GREEN}" stroke="#FFFFFF" stroke-width="2"/>`;
    }

    const clipId = `uj-clip-${o.id || "p"}`;
    const clip = `<clipPath id="${clipId}"><rect x="${f.M.l}" y="${f.M.t}" width="${f.PW}" height="${f.PH}"/></clipPath>`;

    return `<svg viewBox="0 0 ${f.W} ${f.H}" width="100%" style="max-width:${f.W}px;height:auto" role="img">
      <defs>${clip}</defs>
      ${f.svg}
      <g clip-path="url(#${clipId})">
        <path d="${path}" stroke="${PURPLE}" stroke-width="2.8" fill="none" stroke-linecap="round"/>
      </g>
      ${vertex}${dots}
    </svg>`;
  }

  // -------------------------------------------------------------------------
  // MATRIX — one or two bracketed grids
  //   o: { matrices:[{name, rows:[[..],[..]]}], op }
  // -------------------------------------------------------------------------
  function matrix(o) {
    const cellW = o.cellW ?? 62, cellH = o.cellH ?? 44;
    const gap = o.gap ?? 74;
    const n = o.matrices.length;
    const W = 30 + n * cellW + (n - 1) * gap + 40;
    const H = o.matrices[0].rows.length * cellH + 44;

    function one(m, offsetX) {
      const rows = m.rows;
      const w = cellW * rows[0].length;
      const h = cellH * rows.length;
      let cells = "";
      rows.forEach((row, r) => {
        row.forEach((val, c) => {
          cells += `<rect x="${offsetX + c * cellW}" y="${r * cellH}" width="${cellW}" height="${cellH}" fill="${r % 2 === 0 ? "#FAF8FF" : "#FFFFFF"}" stroke="#D9CDF7" stroke-width="1"/>`;
          cells += `<text x="${offsetX + c * cellW + cellW / 2}" y="${r * cellH + cellH / 2 + 6}" font-size="17" text-anchor="middle" fill="${INK}" font-family="Nunito, sans-serif" font-weight="700">${val}</text>`;
        });
      });
      const brackets =
        `<path d="M ${offsetX - 9} 0 v ${h} h 7" stroke="${INK}" stroke-width="2.6" fill="none"/>` +
        `<path d="M ${offsetX + w + 9} 0 v ${h} h -7" stroke="${INK}" stroke-width="2.6" fill="none"/>`;
      const name = m.name
        ? `<text x="${offsetX + w / 2}" y="${h + 28}" font-size="16" text-anchor="middle" fill="${INK}" font-family="Fredoka, sans-serif" font-style="italic" font-weight="600">${m.name}</text>`
        : "";
      return cells + brackets + name;
    }

    let body = "";
    o.matrices.forEach((m, i) => { body += one(m, 30 + i * (cellW + gap)); });

    let op = "";
    if (o.op) {
      const opX = 30 + cellW + gap / 2;
      const opY = (o.matrices[0].rows.length * cellH) / 2 + 8;
      op = `<text x="${opX}" y="${opY}" font-size="24" text-anchor="middle" fill="${INK}" font-family="Fredoka, sans-serif" font-weight="700">${o.op}</text>`;
    }

    return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;height:auto" role="img">
      ${body}${op}
    </svg>`;
  }

  // -------------------------------------------------------------------------
  // SHAPES — for the "Rumus Algebra" questions
  // -------------------------------------------------------------------------

  // Rectangle / square with two labelled sides
  function rectangle(o) {
    const w = o.w ?? 250, h = o.h ?? 145;
    const W = w + 130, H = h + 110;
    const x = 62, y = 30;
    let dims = "";
    dims += `<line x1="${x}" y1="${y + h + 26}" x2="${x + w}" y2="${y + h + 26}" stroke="${MUTED}" stroke-width="1.4"/>`;
    dims += `<line x1="${x}" y1="${y + h + 20}" x2="${x}" y2="${y + h + 32}" stroke="${MUTED}" stroke-width="1.4"/>`;
    dims += `<line x1="${x + w}" y1="${y + h + 20}" x2="${x + w}" y2="${y + h + 32}" stroke="${MUTED}" stroke-width="1.4"/>`;
    dims += `<text x="${x + w / 2}" y="${y + h + 46}" font-size="15" text-anchor="middle" fill="${INK}" font-family="Nunito, sans-serif" font-weight="700">${o.wLabel}</text>`;
    dims += `<line x1="${x + w + 26}" y1="${y}" x2="${x + w + 26}" y2="${y + h}" stroke="${MUTED}" stroke-width="1.4"/>`;
    dims += `<line x1="${x + w + 20}" y1="${y}" x2="${x + w + 32}" y2="${y}" stroke="${MUTED}" stroke-width="1.4"/>`;
    dims += `<line x1="${x + w + 20}" y1="${y + h}" x2="${x + w + 32}" y2="${y + h}" stroke="${MUTED}" stroke-width="1.4"/>`;
    dims += `<text x="${x + w + 44}" y="${y + h / 2 + 5}" font-size="15" fill="${INK}" font-family="Nunito, sans-serif" font-weight="700">${o.hLabel}</text>`;

    return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;height:auto" role="img">
      <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#F5F1FF" stroke="${PURPLE}" stroke-width="2.4" rx="4"/>
      ${dims}
    </svg>`;
  }

  // Trapezium: parallel sides a (top) and b (bottom), height h
  function trapezium(o) {
    const b = 270, a = 160, h = 125;
    const W = 430, H = 285;
    const cx = W / 2 - 20, y = 36;
    const x1 = cx - b / 2, x2 = cx + b / 2;
    const x3 = cx - a / 2, x4 = cx + a / 2;
    let dims = "";
    dims += `<line x1="${x3}" y1="${y - 22}" x2="${x4}" y2="${y - 22}" stroke="${MUTED}" stroke-width="1.4"/>`;
    dims += `<line x1="${x3}" y1="${y - 28}" x2="${x3}" y2="${y - 16}" stroke="${MUTED}" stroke-width="1.4"/>`;
    dims += `<line x1="${x4}" y1="${y - 28}" x2="${x4}" y2="${y - 16}" stroke="${MUTED}" stroke-width="1.4"/>`;
    dims += `<text x="${cx}" y="${y - 30}" font-size="15" text-anchor="middle" fill="${INK}" font-family="Nunito, sans-serif" font-weight="700">${o.aLabel}</text>`;
    dims += `<line x1="${x1}" y1="${y + h + 26}" x2="${x2}" y2="${y + h + 26}" stroke="${MUTED}" stroke-width="1.4"/>`;
    dims += `<line x1="${x1}" y1="${y + h + 20}" x2="${x1}" y2="${y + h + 32}" stroke="${MUTED}" stroke-width="1.4"/>`;
    dims += `<line x1="${x2}" y1="${y + h + 20}" x2="${x2}" y2="${y + h + 32}" stroke="${MUTED}" stroke-width="1.4"/>`;
    dims += `<text x="${cx}" y="${y + h + 46}" font-size="15" text-anchor="middle" fill="${INK}" font-family="Nunito, sans-serif" font-weight="700">${o.bLabel}</text>`;
    dims += `<line x1="${x2 + 30}" y1="${y}" x2="${x2 + 30}" y2="${y + h}" stroke="${MUTED}" stroke-width="1.4"/>`;
    dims += `<line x1="${x2 + 24}" y1="${y}" x2="${x2 + 36}" y2="${y}" stroke="${MUTED}" stroke-width="1.4"/>`;
    dims += `<line x1="${x2 + 24}" y1="${y + h}" x2="${x2 + 36}" y2="${y + h}" stroke="${MUTED}" stroke-width="1.4"/>`;
    dims += `<text x="${x2 + 48}" y="${y + h / 2 + 5}" font-size="15" fill="${INK}" font-family="Nunito, sans-serif" font-weight="700">${o.hLabel}</text>`;

    return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;height:auto" role="img">
      <path d="M ${x3} ${y} L ${x4} ${y} L ${x2} ${y + h} L ${x1} ${y + h} z" fill="#F5F1FF" stroke="${PURPLE}" stroke-width="2.4" stroke-linejoin="round"/>
      ${dims}
    </svg>`;
  }

  // Right-angled triangle with base and height marked
  function triangle(o) {
    const b = 240, h = 145;
    const W = 400, H = 275;
    const x = 62, y = 38;
    let dims = "";
    dims += `<line x1="${x}" y1="${y + h + 26}" x2="${x + b}" y2="${y + h + 26}" stroke="${MUTED}" stroke-width="1.4"/>`;
    dims += `<line x1="${x}" y1="${y + h + 20}" x2="${x}" y2="${y + h + 32}" stroke="${MUTED}" stroke-width="1.4"/>`;
    dims += `<line x1="${x + b}" y1="${y + h + 20}" x2="${x + b}" y2="${y + h + 32}" stroke="${MUTED}" stroke-width="1.4"/>`;
    dims += `<text x="${x + b / 2}" y="${y + h + 46}" font-size="15" text-anchor="middle" fill="${INK}" font-family="Nunito, sans-serif" font-weight="700">${o.bLabel}</text>`;
    dims += `<line x1="${x - 28}" y1="${y}" x2="${x - 28}" y2="${y + h}" stroke="${MUTED}" stroke-width="1.4"/>`;
    dims += `<line x1="${x - 34}" y1="${y}" x2="${x - 22}" y2="${y}" stroke="${MUTED}" stroke-width="1.4"/>`;
    dims += `<line x1="${x - 34}" y1="${y + h}" x2="${x - 22}" y2="${y + h}" stroke="${MUTED}" stroke-width="1.4"/>`;
    dims += `<text x="${x - 46}" y="${y + h / 2 + 5}" font-size="15" text-anchor="end" fill="${INK}" font-family="Nunito, sans-serif" font-weight="700">${o.hLabel}</text>`;
    dims += `<path d="M ${x + 20} ${y + h} L ${x + 20} ${y + h - 20} L ${x} ${y + h - 20}" stroke="${MUTED}" stroke-width="1.4" fill="none"/>`;

    return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;height:auto" role="img">
      <path d="M ${x} ${y} L ${x + b} ${y + h} L ${x} ${y + h} z" fill="#F5F1FF" stroke="${PURPLE}" stroke-width="2.4" stroke-linejoin="round"/>
      ${dims}
    </svg>`;
  }

  // Circle with radius marked
  function circle(o) {
    const r = 76, cx = 145, cy = 118;
    const W = 330, H = 240;
    let dims = "";
    dims += `<line x1="${cx}" y1="${cy}" x2="${cx + r}" y2="${cy}" stroke="${RED}" stroke-width="2"/>`;
    dims += `<circle cx="${cx + r}" cy="${cy}" r="3.6" fill="${RED}"/>`;
    dims += `<text x="${cx + r / 2}" y="${cy - 10}" font-size="15" text-anchor="middle" fill="${INK}" font-family="Nunito, sans-serif" font-weight="700">${o.rLabel}</text>`;
    dims += `<circle cx="${cx}" cy="${cy}" r="3" fill="${INK}"/>`;
    dims += `<text x="${cx - 12}" y="${cy + 20}" font-size="14" fill="${INK}" font-family="Nunito, sans-serif" font-weight="700">O</text>`;

    return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;height:auto" role="img">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="#F5F1FF" stroke="${PURPLE}" stroke-width="2.4"/>
      ${dims}
    </svg>`;
  }

  return { numberLine, lineGraph, parabola, matrix, rectangle, trapezium, triangle, circle };
})();
