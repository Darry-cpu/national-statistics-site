// Small chart builders. Everything is plain HTML/CSS or inline SVG, so the
// charts render with no network and no library. All values are escaped
// before they reach the page.

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// One ranked bar per row: label, a bar sized against the largest value,
// and the formatted value. `link` makes each row a link to the country.
export function rankedBars(rows, format, link) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  const items = rows
    .map((r, i) => {
      const pct = Math.max(2, (r.value / max) * 100);
      const label = `<span class="bar-label">${i + 1}. ${escape(r.label)}</span>`;
      const inner = link
        ? `<a class="bar-row-link" href="#/country/${r.code}">${label}</a>`
        : label;
      return `<li class="bar-row${r.active ? ' bar-row-active' : ''}">${inner}
  <span class="bar-track"><span class="bar-fill" style="width:${pct.toFixed(1)}%"></span></span>
  <span class="bar-value">${escape(format(r.value))}</span></li>`;
    })
    .join('');
  return `<ol class="bars">${items}</ol>`;
}

// Grouped vertical bars: one group per indicator, one bar per country.
// `series` is [{ label, color, values: [v per indicator] }].
// `indicators` is [{ label, max }] used to scale each group.
export function groupedBars(series, indicators, formatValue) {
  const W = 640;
  const H = 300;
  const padL = 8;
  const padB = 34;
  const padT = 30;
  const plotH = H - padT - padB;
  const groupW = (W - padL * 2) / indicators.length;
  const barW = Math.min(34, (groupW * 0.62) / series.length);
  let bars = '';
  let lastLabel = null;
  indicators.forEach((ind, gi) => {
    const gx = padL + gi * groupW;
    series.forEach((s, si) => {
      const v = s.values[gi];
      const h = Math.max(2, (v / ind.max) * plotH);
      const x = gx + (groupW - barW * series.length) / 2 + si * barW;
      const y = padT + plotH - h;
      bars += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW}" height="${h.toFixed(1)}" rx="2" fill="${s.color}"><title>${escape(s.label)} — ${escape(ind.label)}: ${escape(formatValue(v, gi))}</title></rect>`;
      // Value label above the bar; nudge it up when it would collide with
      // the previous label in the same group.
      let ly = y - 4;
      const lx = x + barW / 2;
      if (lastLabel && Math.abs(lx - lastLabel.x) < 62 && Math.abs(ly - lastLabel.y) < 13) ly = lastLabel.y - 13;
      lastLabel = { x: lx, y: ly };
      bars += `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" font-size="10" fill="#334155">${escape(formatValue(v, gi))}</text>`;
    });
    bars += `<text x="${(gx + groupW / 2).toFixed(1)}" y="${H - 12}" text-anchor="middle" font-size="11" fill="#475569">${escape(ind.label)}</text>`;
  });
  const legend = series
    .map((s) => `<span class="legend-item"><span class="legend-swatch" style="background:${s.color}"></span>${escape(s.label)}</span>`)
    .join('');
  return `<div class="chart-wrap"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Comparison chart">${bars}</svg><div class="legend">${legend}</div></div>`;
}
