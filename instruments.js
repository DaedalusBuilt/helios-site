// Helios instruments: draws every .dial from its data-* attributes and sweeps the needles once.
// data-min, data-max, data-value, data-majors (scale step), data-fmt ("k" for thousands),
// data-ghost (where the number started, dashed), data-active (end of the amber "active" arc),
// data-display, data-unit, data-aria. Shared by the style guide and the site.
// data-face picks the instrument: "gauge" (default, 270-degree scale), "clock" (full-turn
// elapsed timer), "drum" (rolling counter) or "trend" (a curve from data-points "x,y x,y ...").
// data-band="lo,hi" draws a hollow band on the scale (labelled by data-band-label).
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (parent) parent.appendChild(n);
    return n;
  };
  // data-min, data-max, data-value, data-majors (scale step), data-fmt (scale label suffix),
  // data-ghost (a second marked value: where it started), data-active (end of the amber arc),
  // data-display, data-unit, data-caution
  const C = 110, R = 96, START = 135, SWEEP = 270;
  const ang = (f) => START + SWEEP * Math.min(1, Math.max(0, f));
  const pt = (a, r) => [C + r * Math.cos(a * Math.PI / 180), C + r * Math.sin(a * Math.PI / 180)];
  const arc = (a0, a1, r) => {
    const [x0, y0] = pt(a0, r), [x1, y1] = pt(a1, r);
    return `M${x0.toFixed(2)},${y0.toFixed(2)} A${r},${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)},${y1.toFixed(2)}`;
  };
  const needles = [], drums = [];
  const bezel = svg => {
    el('circle', { cx: C, cy: C, r: 108, class: 'face' }, svg);
    el('circle', { cx: C, cy: C, r: 107, class: 'ring' }, svg);
    el('circle', { cx: C, cy: C, r: 103.5, class: 'ring-in' }, svg);
  };
  const label = (svg, d, y = 160) => {
    const v = el('text', { x: C, y, 'text-anchor': 'middle', class: 'val' }, svg);
    v.textContent = d.dataset.display;
    const u = el('text', { x: C, y: y + 20, 'text-anchor': 'middle', class: 'unit' }, svg);
    u.textContent = d.dataset.unit;
  };
  // a scale with ticks, labels, arcs and a needle; clock = a full turn starting at twelve
  const scale = (d, svg, clock) => {
    const S0 = clock ? -90 : START, SW = clock ? 360 : SWEEP;
    const A = fr => S0 + SW * Math.min(1, Math.max(0, fr));
    const min = +d.dataset.min, max = +d.dataset.max, val = +d.dataset.value, step = +d.dataset.majors;
    const f = v => (v - min) / (max - min);
    const majors = Math.round((max - min) / step);
    const perMajor = clock ? 2 : 5;
    for (let i = 0; i <= majors * perMajor; i++) {
      if (clock && i === majors * perMajor) break; // the last mark sits on zero
      const a = A(i / (majors * perMajor)), major = i % perMajor === 0;
      const [x1, y1] = pt(a, R), [x2, y2] = pt(a, R - (major ? 11 : 5));
      el('line', { x1, y1, x2, y2, class: 'tick' + (major ? '' : ' minor'), 'stroke-width': major ? 1.8 : 1 }, svg);
      if (major) {
        const [tx, ty] = pt(a, R - 23);
        const n = el('text', { x: tx, y: ty + 4, 'text-anchor': 'middle', class: 'num' }, svg);
        const v = min + (i / perMajor) * step;
        n.textContent = (d.dataset.fmt === 'k' ? (v ? (v / 1000) + 'k' : '0') : Number.isInteger(v) ? v : v.toFixed(1));
      }
    }
    if (!clock) el('path', { d: arc(S0, S0 + SW, R + 6), class: 'arc', 'stroke-opacity': 0.25 }, svg);
    if (d.dataset.band) {
      const [lo, hi] = d.dataset.band.split(',').map(Number);
      el('path', { d: arc(A(f(lo)), A(f(hi)), R + 6), class: 'arc band' }, svg);
      if (d.dataset.bandLabel) {
        const [bx, by] = pt(A(f((lo + hi) / 2)), R - 42);
        const t = el('text', { x: bx, y: by + 3, 'text-anchor': 'middle', class: 'band-label' }, svg);
        t.textContent = d.dataset.bandLabel;
      }
    }
    if (d.dataset.active) el('path', { d: arc(S0, A(f(+d.dataset.active)), R + 6), class: 'arc active' }, svg);
    if (clock) el('path', { d: arc(S0, A(f(val)), R + 6), class: 'arc elapsed' }, svg);
    if (d.dataset.ghost) {
      const a = A(f(+d.dataset.ghost)), [x1, y1] = pt(a, R - 30), [x2, y2] = pt(a, R + 2);
      el('line', { x1, y1, x2, y2, class: 'ghost' }, svg);
    }
    label(svg, d, clock ? 152 : 160);
    const nd = el('line', { x1: C - 14, y1: C, x2: C + R - 20, y2: C, class: 'needle' }, svg);
    el('circle', { cx: C, cy: C, r: 6, class: 'hub' }, svg);
    nd.style.transform = `rotate(${S0}deg)`;
    needles.push([nd, A(f(val))]);
  };
  // rolling counter: one drum per digit in a window, each rolls up to its digit
  const drum = (d, svg) => {
    const digits = String(Math.round(+d.dataset.value)).split('');
    const W = 22, H = 34, gap = 3, n = digits.length, k = d.dataset.fmt === 'k' && n > 3, sep = 9;
    const tw = n * W + (n - 1) * gap + (k ? sep : 0), x0 = C - tw / 2, y0 = C - 30;
    for (let i = 0; i < 60; i++) {
      const a = i * 6, major = i % 5 === 0, [x1, y1] = pt(a, R), [x2, y2] = pt(a, R - (major ? 8 : 4));
      el('line', { x1, y1, x2, y2, class: 'tick' + (major ? '' : ' minor'), 'stroke-width': major ? 1.5 : 1 }, svg);
    }
    const id = 'drum' + Math.random().toString(36).slice(2, 8);
    el('rect', { x: x0 - 6, y: y0 - 6, width: tw + 12, height: H + 12, rx: 2, class: 'window' }, svg);
    digits.forEach((g, i) => {
      const x = x0 + i * (W + gap) + (k && i >= n - 3 ? sep : 0);
      if (k && i === n - 3) { // thousands comma in the gap
        const t = el('text', { x: x - gap / 2 - sep / 2, y: y0 + H - 3, 'text-anchor': 'middle', class: 'digit-sep' }, svg);
        t.textContent = ',';
      }
      const clip = el('clipPath', { id: id + i }, svg);
      el('rect', { x, y: y0, width: W, height: H }, clip);
      el('rect', { x, y: y0, width: W, height: H, class: 'cell' }, svg);
      const grp = el('g', { 'clip-path': `url(#${id + i})` }, svg);
      const roll = el('g', { class: 'roll' }, grp);
      for (let j = 0; j <= 9; j++) {
        const t = el('text', { x: x + W / 2, y: y0 + H / 2 + 9 + j * H, 'text-anchor': 'middle', class: 'digit' }, roll);
        t.textContent = j;
      }
      roll.style.transitionDelay = `${120 * (n - 1 - i)}ms`;
      drums.push([roll, -(+g) * H]);
    });
    const u = el('text', { x: C, y: y0 + H + 34, 'text-anchor': 'middle', class: 'unit' }, svg);
    u.textContent = d.dataset.unit;
  };
  // trend: the real curve inside the bezel, start and end marked
  const trend = (d, svg) => {
    const pts = d.dataset.points.trim().split(/\s+/).map(p => p.split(',').map(Number));
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const ymin = +d.dataset.min, ymax = +d.dataset.max, xmin = Math.min(...xs), xmax = Math.max(...xs);
    const L = 54, Rt = 178, T = 52, B = 128;
    const px = x => L + (x - xmin) / (xmax - xmin) * (Rt - L), py = y => B - (y - ymin) / (ymax - ymin) * (B - T);
    const step = +d.dataset.majors;
    for (let v = ymin; v <= ymax + 1e-9; v += step) {
      el('line', { x1: L, y1: py(v), x2: Rt, y2: py(v), class: 'grid' }, svg);
      const t = el('text', { x: L - 6, y: py(v) + 3.5, 'text-anchor': 'end', class: 'num' }, svg);
      t.textContent = v.toFixed(1);
    }
    const path = el('path', { d: 'M' + pts.map(([x, y]) => `${px(x).toFixed(1)},${py(y).toFixed(1)}`).join(' L'), class: 'curve', pathLength: 1 }, svg);
    const [sx, sy] = [px(xs[0]), py(ys[0])], [ex, ey] = [px(xs.at(-1)), py(ys.at(-1))];
    el('circle', { cx: sx, cy: sy, r: 3, class: 'ghost-dot' }, svg);
    const end = el('circle', { cx: ex, cy: ey, r: 4, class: 'end-dot' }, svg);
    needles.push([path, null, end]);
    label(svg, d, 160);
  };
  document.querySelectorAll('.dial').forEach(d => {
    const svg = el('svg', { viewBox: '0 0 220 220', role: 'img', 'aria-label': d.dataset.aria || '' }, d);
    bezel(svg);
    const face = d.dataset.face || 'gauge';
    d.classList.add('face-' + face);
    if (face === 'drum') drum(d, svg);
    else if (face === 'trend') trend(d, svg);
    else scale(d, svg, face === 'clock');
  });
  // one authored moment: the panel comes alive once
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const settle = () => {
    needles.forEach(([n, a, end]) => { if (a === null) { n.classList.add('drawn'); end.classList.add('drawn'); } else n.style.transform = `rotate(${a}deg)`; });
    drums.forEach(([r, y]) => { r.style.transform = `translateY(${y}px)`; });
  };
  if (still) settle(); else requestAnimationFrame(() => requestAnimationFrame(settle));

})();
