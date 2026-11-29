// National statistics for 18 countries. Figures are rounded World Bank
// World Development Indicators estimates: population and GDP for 2024,
// life expectancy for 2023; land area from the World Bank / UN
// Demographic Yearbook. GDP per capita is GDP divided by population.
// Nothing here is fetched over the network: the site works offline.
export const SOURCE_NOTE =
  'World Bank, World Development Indicators (population and GDP 2024; life expectancy 2023). Land area: World Bank / UN Demographic Yearbook. Figures rounded; GDP per capita = GDP ÷ population.';

export const INDICATORS = [
  { key: 'population', label: 'Population', unit: 'million people', decimals: 1, format: (v) => `${v.toLocaleString('en-US')} m` },
  { key: 'gdp', label: 'GDP', unit: 'billion US$', decimals: 0, format: (v) => `$${v.toLocaleString('en-US')} bn` },
  { key: 'gdpPc', label: 'GDP per capita', unit: 'US$', decimals: 0, format: (v) => `$${v.toLocaleString('en-US')}` },
  { key: 'life', label: 'Life expectancy', unit: 'years', decimals: 1, format: (v) => `${v.toFixed(1)} yrs` },
  { key: 'area', label: 'Land area', unit: 'km²', decimals: 0, format: (v) => `${v.toLocaleString('en-US')} km²` },
  { key: 'density', label: 'Population density', unit: 'people per km²', decimals: 0, format: (v) => `${v.toLocaleString('en-US')} / km²` },
];

// population: millions (2024). gdp: billion US$ (2024). gdpPc: US$ (2024).
// life: years (2023). area: km².
export const countries = [
  { code: 'chn', name: 'China', region: 'East Asia', population: 1408.7, gdp: 18740, gdpPc: 13300, life: 78.6, area: 9596961 },
  { code: 'ind', name: 'India', region: 'South Asia', population: 1450.9, gdp: 3910, gdpPc: 2700, life: 67.7, area: 3287263 },
  { code: 'usa', name: 'United States', region: 'North America', population: 340.1, gdp: 29180, gdpPc: 85800, life: 78.4, area: 9833517 },
  { code: 'idn', name: 'Indonesia', region: 'South-East Asia', population: 283.5, gdp: 1400, gdpPc: 4900, life: 71.1, area: 1904569 },
  { code: 'pak', name: 'Pakistan', region: 'South Asia', population: 251.3, gdp: 370, gdpPc: 1500, life: 65.9, area: 881913 },
  { code: 'nga', name: 'Nigeria', region: 'West Africa', population: 232.7, gdp: 190, gdpPc: 800, life: 52.7, area: 923768 },
  { code: 'bra', name: 'Brazil', region: 'South America', population: 212.0, gdp: 2170, gdpPc: 10200, life: 75.5, area: 8514877 },
  { code: 'bgd', name: 'Bangladesh', region: 'South Asia', population: 173.6, gdp: 450, gdpPc: 2600, life: 72.4, area: 147570 },
  { code: 'rus', name: 'Russia', region: 'Europe & N. Asia', population: 144.8, gdp: 2170, gdpPc: 15000, life: 72.8, area: 17098246 },
  { code: 'mex', name: 'Mexico', region: 'North America', population: 130.9, gdp: 1850, gdpPc: 14100, life: 75.4, area: 1964375 },
  { code: 'eth', name: 'Ethiopia', region: 'East Africa', population: 129.7, gdp: 210, gdpPc: 1600, life: 65.5, area: 1104300 },
  { code: 'jpn', name: 'Japan', region: 'East Asia', population: 124.4, gdp: 4030, gdpPc: 32400, life: 84.0, area: 377975 },
  { code: 'deu', name: 'Germany', region: 'Western Europe', population: 84.6, gdp: 4660, gdpPc: 55100, life: 81.7, area: 357588 },
  { code: 'gbr', name: 'United Kingdom', region: 'Western Europe', population: 69.2, gdp: 3640, gdpPc: 52600, life: 81.8, area: 242495 },
  { code: 'fra', name: 'France', region: 'Western Europe', population: 66.7, gdp: 3070, gdpPc: 46000, life: 83.3, area: 551695 },
  { code: 'kor', name: 'South Korea', region: 'East Asia', population: 51.7, gdp: 1710, gdpPc: 33100, life: 83.4, area: 100210 },
  { code: 'can', name: 'Canada', region: 'North America', population: 39.7, gdp: 2240, gdpPc: 56400, life: 82.6, area: 9984670 },
  { code: 'aus', name: 'Australia', region: 'Oceania', population: 26.7, gdp: 1750, gdpPc: 65500, life: 83.5, area: 7692024 },
];

// Density is derived, never typed in: people per km².
for (const c of countries) c.density = Math.round((c.population * 1e6) / c.area);

export function byCode(code) {
  return countries.find((c) => c.code === code);
}

export function ranked(key) {
  return [...countries].sort((a, b) => b[key] - a[key]);
}

export function rankOf(country, key) {
  return ranked(key).findIndex((c) => c.code === country.code) + 1;
}

export function worldTotals() {
  const sum = (key) => countries.reduce((t, c) => t + c[key], 0);
  return {
    population: sum('population'),
    gdp: sum('gdp'),
    area: sum('area'),
    averageLife: countries.reduce((t, c) => t + c.life, 0) / countries.length,
  };
}
