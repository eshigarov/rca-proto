import fs from 'fs';
const E = JSON.parse(fs.readFileSync(new URL('../src/data/home-events.json', import.meta.url), 'utf8'));
const LAB = JSON.parse(fs.readFileSync(new URL('../src/data/sys-orig-labels.json', import.meta.url), 'utf8'));
const D0 = Date.UTC(2025, 0, 1);
const ymOf = (day) => new Date(D0 + day * 86400000).toISOString().slice(0, 7);
const months = [];
for (let d = 0; d < 638; d++) { const k = ymOf(d); if (months[months.length - 1] !== k) months.push(k); }
const JS = new Set(months.slice(-12));
function cleanAgg(v) {
  const parts = String(v || '').split('(');
  let head = parts[0].trim();
  const tail = parts.slice(1).map((x) => x.replace(')', '').trim());
  const keep = tail.filter((x) => !(x.indexOf('СГОК') >= 0 || x.indexOf('УД') >= 0 || x.indexOf('ОФ.') >= 0));
  if (keep.length) head += ' · ' + keep[keep.length - 1];
  return head.replace(/\s+/g, ' ').trim();
}
const emptyLab = (v) => (v === 'не указано' ? 'не заполнено' : v);

/* часы листьев из данных (для сортировки списков) */
const hours = new Map();
for (let i = 0; i < E.h.length; i++) {
  if (!JS.has(ymOf(E.d[i]))) continue;
  const sp = E.sp[i] < 0 ? 'не указана' : E.sprs[E.sp[i]];
  const k = [cleanAgg(E.aggs[E.a[i]]), emptyLab(E.macs[E.mc[i]]), emptyLab(E.mecs[E.mh[i]]), E.causes[E.c[i]], sp].join('|');
  hours.set(k, (hours.get(k) || 0) + E.h[i]);
}

/* метки берём из оригинального движка (полный обход дерева 2.3.6, 2790 листьев) */
const cnt = { sys: 0, one: 0, low: 0 };
const sys = [], one = [];
for (const L of LAB) {
  const k = [L.agg, L.ma, L.me, L.pr, L.sp].join('|');
  const h = +(hours.get(k) || 0).toFixed(1);
  const rec = { ag: L.agg, ma: L.ma, me: L.me, pr: L.pr, sp: L.sp, h };
  if (L.badge === 'системный') { cnt.sys++; sys.push(rec); }
  else if (L.badge === 'разовый') { cnt.one++; one.push(rec); }
  else cnt.low++;
}
sys.sort((a, b) => b.h - a.h);
one.sort((a, b) => b.h - a.h);
const rule = { window: 6, monthsMin: 3, minHours: 8, minShare: 0.05, depth: 12 };
fs.writeFileSync(new URL('../src/data/sys-class.json', import.meta.url), JSON.stringify({ rule, cnt, leaves: LAB.length, sys: sys.slice(0, 30), one: one.slice(0, 30) }));
console.log('cnt', cnt, 'leaves', LAB.length);
