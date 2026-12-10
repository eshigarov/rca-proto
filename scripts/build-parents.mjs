import fs from 'fs';
const E = JSON.parse(fs.readFileSync(new URL('../src/data/home-events.json', import.meta.url), 'utf8'));
const chains = JSON.parse(fs.readFileSync(new URL('../src/data/chains.json', import.meta.url), 'utf8'));
const D0 = Date.UTC(2025, 0, 1);
const dateOf = (day) => new Date(D0 + day * 86400000).toISOString().slice(0, 10);
const r1 = (x) => +x.toFixed(1);

const byAgg = new Map();
for (let i = 0; i < E.h.length; i++) {
  const agg = E.aggs[E.a[i]];
  const cause = E.causes[E.c[i]];
  const day = E.d[i];
  if (!byAgg.has(agg)) byAgg.set(agg, { agg, h: 0, n: 0, first: day, last: day, causes: new Map() });
  const a = byAgg.get(agg);
  a.h += E.h[i]; a.n++;
  if (day < a.first) a.first = day;
  if (day > a.last) a.last = day;
  const key = cause;
  if (!a.causes.has(key)) a.causes.set(key, { cause, h: 0, n: 0 });
  const c = a.causes.get(key);
  c.h += E.h[i]; c.n++;
}
const registry = [...byAgg.values()].sort((x, y) => y.h - x.h).map((a) => ({
  agg: a.agg, h: r1(a.h), n: a.n, first: dateOf(a.first), last: dateOf(a.last),
  top: [...a.causes.values()].sort((x, y) => y.h - x.h).slice(0, 3).map((c) => ({ cause: c.cause, h: r1(c.h), n: c.n })),
}));

const parents = chains.topRoots.map((t) => {
  const parts = String(t.label).split(' · ');
  return { unit: parts[0] || '—', cause: parts.slice(1).join(' · ') || t.label, h: t.h, n: t.n, stage: t.stage };
});
fs.writeFileSync(new URL('../src/data/chains-extra.json', import.meta.url), JSON.stringify({ registry, parents }));
console.log('registry', registry.length, 'parents', parents.length, 'topParent', parents[0]);
