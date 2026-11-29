// Atlas of Nations: the overview, one page per country, a comparison page
// and an about page, on hash routes. The site needs no network: its data
// lives in data.js, so it works offline.
//
//   #/                 overview
//   #/country/<code>   one country
//   #/compare           up to three countries side by side
//   #/about             sources and method
//
// window.__shotReady is false while a page renders and true once it is on
// screen, so a screenshot script knows when to capture.

import { byCode, countries } from './data.js';
import { aboutPage, comparePage, countryPage, countryRows, missing, overview } from './views.js';

const app = document.getElementById('app');

const ui = {
  indicator: 'population',
  sortKey: 'population',
  sortDir: -1,
  query: '',
  filtered: [...countries],
  compare: ['chn', 'ind', 'usa'],
};

function applyFilterAndSort() {
  const q = ui.query.trim().toLowerCase();
  let list = countries.filter(
    (c) => !q || c.name.toLowerCase().includes(q) || c.region.toLowerCase().includes(q),
  );
  const key = ui.sortKey;
  list = [...list].sort((a, b) => {
    const av = a[key];
    const bv = b[key];
    if (typeof av === 'string') return av.localeCompare(bv) * ui.sortDir;
    return (av - bv) * ui.sortDir;
  });
  ui.filtered = list;
}

function render() {
  window.__shotReady = false;
  const hash = location.hash || '#/';
  const countryMatch = hash.match(/^#\/country\/([^/?]+)/);
  const compareMatch = hash.match(/^#\/compare(?:\?c=([^&]+))?/);
  if (countryMatch) {
    const code = decodeURIComponent(countryMatch[1]);
    const found = byCode(code);
    document.title = `${found ? found.name : 'Not found'} | Atlas of Nations`;
    app.innerHTML = countryPage(code, ui);
  } else if (compareMatch) {
    if (compareMatch[1]) {
      const first = decodeURIComponent(compareMatch[1]);
      if (byCode(first) && !ui.compare.includes(first)) ui.compare = [first, ...ui.compare.slice(0, 2)];
    }
    document.title = 'Compare countries | Atlas of Nations';
    app.innerHTML = comparePage(ui);
  } else if (hash.startsWith('#/about')) {
    document.title = 'About | Atlas of Nations';
    app.innerHTML = aboutPage();
  } else if (hash === '#/' || hash === '' || hash === '#') {
    applyFilterAndSort();
    document.title = 'Atlas of Nations — National Statistics';
    app.innerHTML = overview(ui);
  } else {
    document.title = 'Not found | Atlas of Nations';
    app.innerHTML = missing();
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

// One delegated listener for every control: indicator chips, column
// sorting, the search box and the comparison pickers.
document.addEventListener('click', (event) => {
  const chip = event.target.closest('[data-indicator]');
  if (chip) {
    ui.indicator = chip.getAttribute('data-indicator');
    render();
    return;
  }
  const sort = event.target.closest('[data-sort]');
  if (sort) {
    const key = sort.getAttribute('data-sort');
    if (ui.sortKey === key) ui.sortDir = -ui.sortDir;
    else {
      ui.sortKey = key;
      ui.sortDir = key === 'name' || key === 'region' ? 1 : -1;
    }
    render();
  }
});

document.addEventListener('input', (event) => {
  if (event.target.id !== 'search') return;
  ui.query = event.target.value;
  applyFilterAndSort();
  const rows = document.getElementById('country-rows');
  const count = document.getElementById('row-count');
  if (rows) rows.innerHTML = countryRows(ui.filtered);
  if (count) count.textContent = `${ui.filtered.length} of ${countries.length} countries`;
});

document.addEventListener('change', (event) => {
  const slot = event.target.closest('[data-compare-slot]');
  if (!slot) return;
  const i = Number(slot.getAttribute('data-compare-slot'));
  const value = slot.value;
  ui.compare[i] = value;
  ui.compare = ui.compare.filter((code, index) => !code || ui.compare.indexOf(code) === index);
  render();
});

window.addEventListener('hashchange', render);
render();
