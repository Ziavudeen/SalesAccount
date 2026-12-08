// Helpers shared by the three mockups: formats, icons, totals, tooltips and two charts.
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const nf = new Intl.NumberFormat('en-US');

  const usd = (n) => '$' + nf.format(Math.round(n));
  const usdShort = (n) => {
    if (n === 0) return '$0';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(n % 1e6 ? 1 : 0) + 'M';
    return '$' + Math.round(n / 1000) + 'k';
  };
  const sum = (arr, f) => arr.reduce((t, x) => t + f(x), 0);
  const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
  const initials = (name) => name.split(' ').map((p) => p[0]).join('').slice(0, 2);
  const stage = (id) => MOCK.stages.find((s) => s.id === id);

  // Lucide-style outline icons.
  const ICONS = {
    dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    building: '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    deals: '<circle cx="12" cy="12" r="10"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 18V6"/>',
    kanban: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M8 7v7"/><path d="M12 7v4"/><path d="M16 7v9"/>',
    call: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
    email: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    note: '<path d="M15.5 3H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h14a2 2 0 0 0 2-2V8.5L15.5 3Z"/><path d="M15 3v6h6"/>',
    stage: '<path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    pencil: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  };
  const icon = (name, size = 18, sw = 1.75) =>
    `<svg class="i" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
  const mark = () =>
    '<span class="mark" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#073B4C" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>';
  const NAV = [['dashboard', 'Dashboard'], ['building', 'Organizations'], ['users', 'Contacts'], ['deals', 'Deals'], ['kanban', 'Pipeline']];

  function column(id) {
    const s = stage(id);
    const deals = MOCK.board[id];
    const value = sum(deals, (d) => d.value);
    return { stage: s, deals, count: deals.length, value, expected: (value * s.prob) / 100 };
  }
  function openPipeline() {
    const byStage = MOCK.stages.filter((s) => !s.closed).map((s) => column(s.id));
    return {
      byStage,
      count: sum(byStage, (c) => c.count),
      value: sum(byStage, (c) => c.value),
      expected: sum(byStage, (c) => c.expected),
    };
  }

  // SVG helpers
  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function txt(parent, x, y, str, attrs) {
    const t = el('text', Object.assign({ x, y }, attrs || {}), parent);
    t.textContent = str;
    return t;
  }
  // A bar rising from the baseline, rounded only at its data end.
  function barUp(x, y, w, h, r) {
    r = Math.min(r, w / 2, h);
    return `M${x},${y + h}V${y + r}A${r},${r} 0 0 1 ${x + r},${y}H${x + w - r}A${r},${r} 0 0 1 ${x + w},${y + r}V${y + h}Z`;
  }
  // A bar growing right from x, rounded only at its data end.
  function barRight(x, y, w, h, r) {
    r = Math.min(r, h / 2, w);
    return `M${x},${y}H${x + w - r}A${r},${r} 0 0 1 ${x + w},${y + r}V${y + h - r}A${r},${r} 0 0 1 ${x + w - r},${y + h}H${x}Z`;
  }

  // One tooltip for the page: any element with data-tip shows it on hover.
  function tooltips() {
    const tip = document.createElement('div');
    tip.className = 'tip';
    tip.setAttribute('role', 'tooltip');
    document.body.appendChild(tip);
    document.addEventListener('mousemove', (e) => {
      const t = e.target.closest && e.target.closest('[data-tip]');
      if (!t) return tip.classList.remove('on');
      tip.innerHTML = t.getAttribute('data-tip');
      tip.classList.add('on');
      const r = tip.getBoundingClientRect();
      let x = e.clientX + 16;
      let y = e.clientY + 16;
      if (x + r.width > innerWidth - 8) x = e.clientX - r.width - 16;
      if (y + r.height > innerHeight - 8) y = e.clientY - r.height - 16;
      tip.style.left = x + 'px';
      tip.style.top = y + 'px';
    });
  }

  // Revenue won by month: one line, the target as a dashed line, filled points
  // for months that met the target and hollow ones for months that missed.
  function lineChart(host, o) {
    const W = o.width || host.clientWidth;
    const H = o.height;
    const P = Object.assign({ l: 48, r: 64, t: 28, b: 30 }, o.pad || {});
    const c = o.colors;
    const ms = MOCK.months;
    const n = ms.length;
    const band = (W - P.l - P.r) / n;
    const x = (i) => P.l + band * (i + 0.5);
    const y = (v) => P.t + (H - P.t - P.b) * (1 - v / o.yMax);
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'chart', role: 'img', 'aria-label': 'Revenue won by month for the last 12 months, against the monthly target' });

    o.ticks.forEach((t) => {
      el('line', { x1: P.l, x2: W - P.r, y1: y(t), y2: y(t), stroke: c.grid, 'stroke-width': 1 }, svg);
      txt(svg, P.l - 10, y(t) + 4, usdShort(t), { 'text-anchor': 'end', fill: c.axis });
    });
    ms.forEach((m, i) => txt(svg, x(i), H - 8, m.m, { 'text-anchor': 'middle', fill: c.axis }));

    const pts = ms.map((m, i) => [x(i), y(m.rev)]);
    if (c.area) {
      const id = 'area' + Math.random().toString(36).slice(2, 8);
      const g = el('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 }, el('defs', {}, svg));
      el('stop', { offset: '0%', 'stop-color': c.area, 'stop-opacity': c.areaOpacity || 0.18 }, g);
      el('stop', { offset: '100%', 'stop-color': c.area, 'stop-opacity': 0 }, g);
      const base = y(0);
      el('path', { d: `M${pts[0][0]},${base}` + pts.map((p) => `L${p[0]},${p[1]}`).join('') + `L${pts[n - 1][0]},${base}Z`, fill: `url(#${id})` }, svg);
    }

    const ty = y(MOCK.target);
    el('line', { x1: P.l, x2: W - P.r, y1: ty, y2: ty, stroke: c.target, 'stroke-width': 1.5, 'stroke-dasharray': '6 5' }, svg);
    txt(svg, W - P.r + 10, ty - 3, 'Target', { fill: c.label, class: 'lbl' });
    txt(svg, W - P.r + 10, ty + 12, usdShort(MOCK.target), { fill: c.axis });

    const crosshair = el('line', { x1: 0, x2: 0, y1: P.t - 8, y2: H - P.b, stroke: c.axis, 'stroke-width': 1, opacity: 0 }, svg);

    const partial = ms[n - 1].partial;
    const solid = partial ? n - 1 : n;
    el('path', { d: pts.slice(0, solid).map((p, i) => (i ? 'L' : 'M') + p[0] + ',' + p[1]).join(''), fill: 'none', stroke: c.line, 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
    if (partial) el('path', { d: `M${pts[n - 2][0]},${pts[n - 2][1]}L${pts[n - 1][0]},${pts[n - 1][1]}`, fill: 'none', stroke: c.line, 'stroke-width': 2.5, 'stroke-dasharray': '1 6', 'stroke-linecap': 'round' }, svg);

    ms.forEach((m, i) => {
      const [px, py] = pts[i];
      if (m.rev >= MOCK.target) {
        el('circle', { cx: px, cy: py, r: 7, fill: c.surface }, svg);
        el('circle', { cx: px, cy: py, r: 5, fill: c.point || c.line }, svg);
      } else {
        el('circle', { cx: px, cy: py, r: 5, fill: c.surface, stroke: c.point || c.line, 'stroke-width': 2 }, svg);
      }
    });

    const best = ms.reduce((b, m, i) => (m.rev > ms[b].rev ? i : b), 0);
    txt(svg, pts[best][0], pts[best][1] - 14, usd(ms[best].rev), { 'text-anchor': 'middle', fill: c.label, class: 'val' });
    if (partial) {
      txt(svg, pts[n - 1][0], pts[n - 1][1] + 24, usd(ms[n - 1].rev), { 'text-anchor': 'middle', fill: c.label, class: 'val' });
      txt(svg, pts[n - 1][0], pts[n - 1][1] + 38, 'so far', { 'text-anchor': 'middle', fill: c.axis, class: 'small' });
    }

    ms.forEach((m, i) => {
      const diff = m.rev - MOCK.target;
      const verdict = m.partial ? usd(-diff) + ' to go' : diff >= 0 ? 'Beat the target by ' + usd(diff) : 'Missed the target by ' + usd(-diff);
      const hit = el('rect', { x: P.l + band * i, y: P.t - 8, width: band, height: H - P.t - P.b + 8, fill: 'transparent' }, svg);
      hit.setAttribute('data-tip', `<b>${m.m} ${MOCK.year}${m.partial ? ' so far' : ''}</b><br>Revenue won <span class="num">${usd(m.rev)}</span><br>${plural(m.won, 'deal')} won<br>${verdict}`);
      hit.addEventListener('mouseenter', () => { crosshair.setAttribute('x1', x(i)); crosshair.setAttribute('x2', x(i)); crosshair.setAttribute('opacity', 0.5); });
      hit.addEventListener('mouseleave', () => crosshair.setAttribute('opacity', 0));
    });
    host.appendChild(svg);
  }

  // Deals won and lost by month: two thin bars per month with a 2px gap.
  function wonLostBars(host, o) {
    const W = o.width || host.clientWidth;
    const H = o.height;
    const P = Object.assign({ l: 48, r: 64, t: 12, b: 30 }, o.pad || {});
    const c = o.colors;
    const ms = MOCK.months;
    const n = ms.length;
    const yMax = 3;
    const band = (W - P.l - P.r) / n;
    const bw = o.barWidth || Math.min(12, band * 0.24);
    const y = (v) => P.t + (H - P.t - P.b) * (1 - v / yMax);
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'chart', role: 'img', 'aria-label': 'Deals won and lost by month for the last 12 months' });
    [0, 1, 2, 3].forEach((t) => {
      el('line', { x1: P.l, x2: W - P.r, y1: y(t), y2: y(t), stroke: c.grid, 'stroke-width': 1 }, svg);
      txt(svg, P.l - 10, y(t) + 4, String(t), { 'text-anchor': 'end', fill: c.axis });
    });
    ms.forEach((m, i) => {
      const cx = P.l + band * (i + 0.5);
      if (o.xLabels !== false) txt(svg, cx, H - 8, m.m, { 'text-anchor': 'middle', fill: c.axis });
      if (m.won) el('path', { d: barUp(cx - bw - 1, y(m.won), bw, y(0) - y(m.won), 4), fill: c.won }, svg);
      if (m.lost) el('path', { d: barUp(cx + 1, y(m.lost), bw, y(0) - y(m.lost), 4), fill: c.lost }, svg);
      const hit = el('rect', { x: P.l + band * i, y: P.t, width: band, height: H - P.t - P.b, fill: 'transparent' }, svg);
      hit.setAttribute('data-tip', `<b>${m.m} ${MOCK.year}${m.partial ? ' so far' : ''}</b><br>Won: ${plural(m.won, 'deal')}<br>Lost: ${plural(m.lost, 'deal')}`);
    });
    host.appendChild(svg);
  }

  window.Kit = { usd, usdShort, sum, plural, initials, stage, icon, mark, NAV, column, openPipeline, el, txt, barUp, barRight, tooltips, lineChart, wonLostBars };
})();
