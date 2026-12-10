import fs from 'fs';
const E = JSON.parse(fs.readFileSync(new URL('../src/data/home-events.json', import.meta.url), 'utf8'));
const D0 = Date.UTC(2025, 0, 1);
const ymOf = (day) => new Date(D0 + day * 86400000).toISOString().slice(0, 7);
const months = [];
for (let d = 0; d < 638; d++) { const k = ymOf(d); if (months[months.length - 1] !== k) months.push(k); }
const daysIn = (ym) => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 0)).getUTCDate();

/* Правило оригинала (2.3.6 / метка «системный/разовый»):
   окно — последние 6 месяцев с наработкой агрегата (SYS_WINDOW = 6);
   связка значима, если ≥ 8 ч за период (SYS_MIN_HOURS) или ≥ 5 % часов узла (SYS_MIN_SHARE);
   системная — значимая связка встречается в ≥ 3 месяцах окна (SYS_MONTHS_MIN), иначе разовая. */
const SYS_WINDOW = 6, SYS_MONTHS_MIN = 3, SYS_MIN_HOURS = 8, SYS_MIN_SHARE = 0.05, SYS_DEPTH = 12;
const JS = months.slice(-SYS_DEPTH);
const WIN = JS.slice(-SYS_WINDOW);
const inJs = new Set(JS);
const mi = new Map(JS.map((m, i) => [m, i]));

const aggMonthH = new Map();
const leaves = new Map();
const nodeH = new Map();
for (let i = 0; i < E.h.length; i++) {
  const ym = ymOf(E.d[i]);
  if (!inJs.has(ym)) continue;
  const nk = E.a[i] + '|' + E.mc[i] + '|' + E.mh[i];
  const lk = nk + '|' + E.c[i] + '|' + E.sp[i];
  nodeH.set(nk, (nodeH.get(nk) || 0) + E.h[i]);
  aggMonthH.set(E.a[i] + '|' + ym, (aggMonthH.get(E.a[i] + '|' + ym) || 0) + E.h[i]);
  let L = leaves.get(lk);
  if (!L) { L = { ag: E.a[i], ma: E.mc[i], me: E.mh[i], pr: E.c[i], sp: E.sp[i], h: 0, m: new Map() }; leaves.set(lk, L); }
  L.h += E.h[i];
  L.m.set(ym, (L.m.get(ym) || 0) + E.h[i]);
}
const hasWork = (ag, ym) => 24 * daysIn(ym) - (aggMonthH.get(ag + '|' + ym) || 0) > 0;
const cnt = { sys: 0, one: 0, low: 0, nd: 0 };
const sysList = [], oneList = [];
for (const L of leaves.values()) {
  const win = WIN.filter((ym) => hasWork(L.ag, ym));
  if (win.length < SYS_WINDOW) { cnt.nd++; continue; }
  const nh = nodeH.get(L.ag + '|' + L.ma + '|' + L.me) || 0;
  if (!(L.h >= SYS_MIN_HOURS || (nh > 0 && L.h / nh >= SYS_MIN_SHARE))) { cnt.low++; continue; }
  let mos = 0;
  for (const ym of win) if ((L.m.get(ym) || 0) > 0) mos++;
  const label = mos >= SYS_MONTHS_MIN ? 'sys' : 'one';
  cnt[label]++;
  const rec = { ag: E.aggs[L.ag], ma: E.macs[L.ma], me: E.mecs[L.me], pr: E.causes[L.pr], sp: E.sprs[L.sp], h: +L.h.toFixed(1), mos };
  (label === 'sys' ? sysList : oneList).push(rec);
}
sysList.sort((a, b) => b.h - a.h);
oneList.sort((a, b) => b.h - a.h);
fs.writeFileSync(new URL('../src/data/sys-class.json', import.meta.url), JSON.stringify({
  rule: { window: SYS_WINDOW, monthsMin: SYS_MONTHS_MIN, minHours: SYS_MIN_HOURS, minShare: SYS_MIN_SHARE, depth: SYS_DEPTH },
  cnt, leaves: leaves.size, sys: sysList.slice(0, 30), one: oneList.slice(0, 30),
}));
console.log('cnt', cnt, 'leaves', leaves.size);
