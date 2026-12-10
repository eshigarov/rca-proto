import fs from 'fs';
const E = JSON.parse(fs.readFileSync(new URL('../src/data/home-events.json', import.meta.url), 'utf8'));
const D0 = Date.UTC(2025, 0, 1);
const ymOf = (day) => new Date(D0 + day * 86400000).toISOString().slice(0, 7);
const months = [];
const mi = new Map();
for (let d = 0; d < 638; d++) { const k = ymOf(d); if (!mi.has(k)) { mi.set(k, months.length); months.push(k); } }

const byAgg = new Map(), byLink = new Map();
for (let i = 0; i < E.h.length; i++) {
  const agg = E.aggs[E.a[i]];
  const cause = E.causes[E.c[i]];
  const m = mi.get(ymOf(E.d[i]));
  const h = E.h[i];
  const isPlanned = E.types[E.t[i]] === 'Технические плановые' || E.types[E.t[i]] === 'Технологические плановые';
  if (!byAgg.has(agg)) byAgg.set(agg, { agg, all: new Array(months.length).fill(0), unpl: new Array(months.length).fill(0), total: 0 });
  const a = byAgg.get(agg);
  a.all[m] += h; a.total += h;
  if (!isPlanned) a.unpl[m] += h;
  const key = agg + '|' + cause;
  if (!byLink.has(key)) byLink.set(key, { agg, cause, n: 0, total: 0, series: new Array(months.length).fill(0) });
  const l = byLink.get(key);
  l.n++; l.total += h; l.series[m] += h;
}
const r1 = (x) => +x.toFixed(1);
const rows = [...byAgg.values()].sort((x, y) => y.total - x.total)
  .map((a) => ({ agg: a.agg, total: r1(a.total), all: a.all.map(r1), unpl: a.unpl.map(r1) }));
const links = [...byLink.values()].sort((x, y) => y.total - x.total).slice(0, 120)
  .map((l) => ({ agg: l.agg, cause: l.cause, n: l.n, total: r1(l.total), series: l.series.map(r1) }));
const allLinks = [...byLink.values()];
const counts = { total: allLinks.length, systemic: allLinks.filter((l) => l.n >= 3).length, oneOff: allLinks.filter((l) => l.n === 1).length };
fs.writeFileSync(new URL('../src/data/month-agg.json', import.meta.url), JSON.stringify({ months, rows, links, counts }));
console.log('months', months.length, 'rows', rows.length, 'links', links.length, 'top', links[0].agg, links[0].cause, links[0].total);
