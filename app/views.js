// HTML for each page, built from the statistics in data.js. Every value is
// escaped before it goes into the page. Pages:
//
//   #/                 overview: world totals, top-10 chart, full table
//   #/country/<code>   one country: every indicator, its ranks, a chart
//   #/compare           up to three countries side by side
//   #/about             sources and method

import { INDICATORS, SOURCE_NOTE, byCode, countries, rankOf, ranked, worldTotals } from './data.js';
import { groupedBars, rankedBars } from './charts.js';

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const indicatorByKey = (key) => INDICATORS.find((i) => i.key === key);

export function overview(ui) {
  const totals = worldTotals();
  const ind = indicatorByKey(ui.indicator);
  const top = ranked(ui.indicator).slice(0, 10);
  const buttons = INDICATORS.slice(0, 5)
    .map((i) => `<button type="button" data-indicator="${i.key}" class="${i.key === ui.indicator ? 'chip chip-on' : 'chip'}" aria-pressed="${i.key === ui.indicator}">${escape(i.label)}</button>`)
    .join('');
  const bars = rankedBars(
    top.map((c) => ({ label: c.name, code: c.code, value: c[ui.indicator] })),
    ind.format,
    true,
  );
  return `<section class="hero">
  <p class="kicker">18 countries · 6 indicators · figures for 2024</p>
  <h1>National statistics, in one place</h1>
  <p class="lede">Population, GDP, GDP per capita, life expectancy, land area and density for the world's largest countries — every figure sourced, every page working offline.</p>
  <dl class="totals">
    <div><dt>People covered</dt><dd>${totals.population.toLocaleString('en-US')} m</dd></div>
    <div><dt>Combined GDP</dt><dd>$${totals.gdp.toLocaleString('en-US')} bn</dd></div>
    <div><dt>Land covered</dt><dd>${totals.area.toLocaleString('en-US')} km²</dd></div>
    <div><dt>Average life expectancy</dt><dd>${totals.averageLife.toFixed(1)} yrs</dd></div>
  </dl>
</section>
<section class="panel">
  <h2>Top 10 by ${escape(ind.label.toLowerCase())}</h2>
  <div class="chips" role="group" aria-label="Choose indicator">${buttons}</div>
  ${bars}
  <p class="note">${escape(ind.label)} in ${escape(ind.unit)}. Click a country to open its full profile.</p>
</section>
<section class="panel">
  <h2>All countries</h2>
  <div class="toolbar">
    <label>Search <input id="search" type="search" placeholder="Type a country or region…" value="${escape(ui.query)}" autocomplete="off"></label>
    <span id="row-count">${ui.filtered.length} of ${countries.length} countries</span>
  </div>
  <div class="table-wrap"><table>
    <thead><tr>
      <th><button type="button" data-sort="name">Country ${sortMark(ui, 'name')}</button></th>
      <th><button type="button" data-sort="region">Region ${sortMark(ui, 'region')}</button></th>
      <th class="num"><button type="button" data-sort="population">Population ${sortMark(ui, 'population')}</button></th>
      <th class="num"><button type="button" data-sort="gdp">GDP ${sortMark(ui, 'gdp')}</button></th>
      <th class="num"><button type="button" data-sort="gdpPc">GDP / capita ${sortMark(ui, 'gdpPc')}</button></th>
      <th class="num"><button type="button" data-sort="life">Life exp. ${sortMark(ui, 'life')}</button></th>
    </tr></thead>
    <tbody id="country-rows">${countryRows(ui.filtered)}</tbody>
  </table></div>
  <p class="note">Click a column heading to sort. Click a country name for its full profile.</p>
</section>
<section class="panel">
  <h2>Compare countries</h2>
  <p>Pick up to three countries and see their figures side by side, indicator by indicator.</p>
  <p><a class="button" href="#/compare">Open the comparison →</a></p>
</section>
<p class="source">${escape(SOURCE_NOTE)}</p>`;
}

function sortMark(ui, key) {
  if (ui.sortKey !== key) return '';
  return ui.sortDir === 1 ? '▲' : '▼';
}

export function countryRows(list) {
  return list
    .map((c) => `<tr>
  <td><a href="#/country/${c.code}">${escape(c.name)}</a></td>
  <td>${escape(c.region)}</td>
  <td class="num">${c.population.toLocaleString('en-US')} m</td>
  <td class="num">$${c.gdp.toLocaleString('en-US')} bn</td>
  <td class="num">$${c.gdpPc.toLocaleString('en-US')}</td>
  <td class="num">${c.life.toFixed(1)} yrs</td>
</tr>`)
    .join('');
}

export function countryPage(code, ui) {
  const c = byCode(code);
  if (!c) return missing();
  const ind = indicatorByKey(ui.indicator);
  const top = ranked(ui.indicator).slice(0, 10);
  const statCards = INDICATORS.map((i) => {
    const rank = rankOf(c, i.key);
    return `<div class="stat"><dt>${escape(i.label)}</dt><dd>${escape(i.format(c[i.key]))}</dd><dd class="rank">Rank #${rank} of ${countries.length}</dd></div>`;
  }).join('');
  const bars = rankedBars(
    top.map((x) => ({ label: x.name, code: x.code, value: x[ui.indicator], active: x.code === c.code })),
    ind.format,
    true,
  );
  const buttons = INDICATORS.slice(0, 5)
    .map((i) => `<button type="button" data-indicator="${i.key}" class="${i.key === ui.indicator ? 'chip chip-on' : 'chip'}" aria-pressed="${i.key === ui.indicator}">${escape(i.label)}</button>`)
    .join('');
  const others = countries.filter((x) => x.code !== c.code).slice(0, 4);
  return `<p><a href="#/">&larr; All countries</a></p>
<h1>${escape(c.name)}</h1>
<p class="lede">${escape(c.region)} · ${c.population.toLocaleString('en-US')} million people · $${c.gdp.toLocaleString('en-US')} bn GDP (2024)</p>
<dl class="stats">${statCards}</dl>
<section class="panel">
  <h2>Top 10 by ${escape(ind.label.toLowerCase())} — where ${escape(c.name)} stands</h2>
  <div class="chips" role="group" aria-label="Choose indicator">${buttons}</div>
  ${bars}
</section>
<section class="panel">
  <h2>Compare ${escape(c.name)} with others</h2>
  <p><a class="button" href="#/compare?c=${c.code}">Compare ${escape(c.name)} →</a></p>
  <p class="note">Also see: ${others.map((x) => `<a href="#/country/${x.code}">${escape(x.name)}</a>`).join(' · ')}</p>
</section>
<p class="source">${escape(SOURCE_NOTE)}</p>`;
}

export function comparePage(ui) {
  const picks = ui.compare.map((code) => byCode(code)).filter(Boolean);
  const colors = ['#2563eb', '#dc2626', '#059669'];
  const keys = ['population', 'gdp', 'gdpPc', 'life'];
  const indicators = keys.map((k) => {
    const ind = indicatorByKey(k);
    return { label: ind.label, max: Math.max(...picks.map((c) => c[k]), 1) };
  });
  const series = picks.map((c, i) => ({
    label: c.name,
    color: colors[i % colors.length],
    values: keys.map((k) => c[k]),
  }));
  // Short labels for the chart (the table below carries the full figures).
  const formatValue = (v, gi) => {
    if (keys[gi] === 'population') return `${(v / 1000).toFixed(2)}B`;
    if (keys[gi] === 'gdp') return v >= 1000 ? `$${(v / 1000).toFixed(1)}T` : `$${v}B`;
    if (keys[gi] === 'gdpPc') return `$${(v / 1000).toFixed(1)}k`;
    return v.toFixed(1);
  };
  const selects = [0, 1, 2]
    .map((i) => `<label>Country ${i + 1}
  <select data-compare-slot="${i}">
    <option value="">— none —</option>
    ${countries.map((c) => `<option value="${c.code}"${ui.compare[i] === c.code ? ' selected' : ''}>${escape(c.name)}</option>`).join('')}
  </select></label>`)
    .join('');
  const table = picks.length > 0
    ? `<div class="table-wrap"><table>
  <thead><tr><th>Indicator</th>${picks.map((c) => `<th class="num"><a href="#/country/${c.code}">${escape(c.name)}</a></th>`).join('')}</tr></thead>
  <tbody>${INDICATORS.map((ind) => `<tr><td>${escape(ind.label)} <span class="muted">(${escape(ind.unit)})</span></td>${picks.map((c) => `<td class="num">${escape(ind.format(c[ind.key]))}</td>`).join('')}</tr>`).join('')}</tbody>
</table></div>`
    : '<p class="note">Choose at least one country above to see the comparison.</p>';
  return `<p><a href="#/">&larr; All countries</a></p>
<h1>Compare countries</h1>
<p class="lede">Up to three countries, four headline indicators, side by side.</p>
<section class="panel">
  <div class="toolbar">${selects}</div>
  ${picks.length > 0 ? groupedBars(series, indicators, formatValue) : ''}
  ${table}
</section>
<p class="source">${escape(SOURCE_NOTE)}</p>`;
}

export function aboutPage() {
  return `<p><a href="#/">&larr; All countries</a></p>
<h1>About this site</h1>
<p class="lede">Atlas of Nations covers 18 countries with six indicators each: population, GDP, GDP per capita, life expectancy, land area and population density.</p>
<section class="panel">
  <h2>Where the figures come from</h2>
  <p>${escape(SOURCE_NOTE)}</p>
  <p>Population and GDP are 2024 estimates; life expectancy is the latest published year, 2023. GDP per capita is GDP divided by population, and population density is population divided by land area — both are computed from the published figures, not typed in.</p>
</section>
<section class="panel">
  <h2>How to use it</h2>
  <ul>
    <li><strong>Overview</strong> — the top 10 for any indicator, and the full sortable table.</li>
    <li><strong>Country pages</strong> — every indicator for one country, with its rank out of 18.</li>
    <li><strong>Compare</strong> — up to three countries side by side, as charts and as a table.</li>
  </ul>
  <p>The whole site is static files in this folder. It makes no network request, so it works offline, on a desktop and on a phone.</p>
</section>`;
}

export function missing() {
  return `<h1>Not found</h1>
<p>There is no country at this address. <a href="#/">See all countries</a>.</p>`;
}
