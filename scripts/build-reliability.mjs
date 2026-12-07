import fs from "fs";
import zlib from "zlib";
import { buildModel, buildGlue } from "./chain-engine.mjs";
import { sgBalance } from "./sg-engine.mjs";

const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL("../data/dataset.json.gz", import.meta.url))));
const m = buildModel(raw.p);
const g = buildGlue(m);
const all = Array.from({ length: m.D.AGG.length }, (_, i) => i + 1);
const park = sgBalance(m, all, 0, 637);
const kfv = 24 * 638;

const per = new Map();
for (const a of all) per.set(a, { a, work: kfv, fail: 0, failH: 0 });
const perRaw = new Map();
for (let i = 0; i < m.n; i++) {
  const a = m.ag[i];
  if (!perRaw.has(a)) perRaw.set(a, 0);
  perRaw.set(a, perRaw.get(a) + m.h[i]);
}
for (let i = 0; i < g.n; i++) {
  const a = g.ag[i];
  if (g.tp[i] === m.tehnpCode) { const e = per.get(a); e.fail++; e.failH += g.h[i]; }
}
const aggs = [...per.values()].map((e) => {
  const work = kfv - (perRaw.get(e.a) || 0);
  return { id: e.a, name: m.D.AGG[e.a - 1], fail: e.fail, failH: +e.failH.toFixed(1), work: +work.toFixed(1),
    mtbf: e.fail ? +(work / e.fail).toFixed(1) : null, mttr: e.fail ? +(e.failH / e.fail).toFixed(2) : null,
    rate: work ? +((e.fail / work) * 1000).toFixed(1) : null };
});
const totalFail = aggs.reduce((s, x) => s + x.fail, 0);
const totalFailH = aggs.reduce((s, x) => s + x.failH, 0);
const work = park.workHours;
const kpi = {
  mtbf: +(work / totalFail).toFixed(1), mttr: +(totalFailH / totalFail).toFixed(2),
  fail: totalFail, failH: Math.round(totalFailH), work: Math.round(work),
  rate: +((totalFail / work) * 1000).toFixed(2), cal: Math.round(park.calendarHours), failShare: +((totalFailH / park.calendarHours) * 100).toFixed(1),
};
// MTTF: repair releases -> first unplanned stop (no-load excluded)
const NOLOAD = /отсутстви[ея]\s+(руды|загрузки)|перебои\s+по\s+руде|нет\s+руды/i;
let ttfSum = 0, failed = 0, censored = 0, cycles = 0;
for (const a of all) {
  const idx = [];
  for (let i = 0; i < m.n; i++) if (m.ag[i] === a) idx.push(i);
  idx.sort((x, y) => m.ts[x] - m.ts[y] || x - y);
  // repair blocks: consecutive technical planned, gap <= 600s
  const rep = [];
  for (const i of idx) {
    if (m.tp[i] !== m.tehplCode) continue;
    const last = rep[rep.length - 1];
    if (last && m.ts[i] <= last.end) { last.end = Math.max(last.end, m.te[i]); }
    else rep.push({ start: m.ts[i], end: m.te[i] });
  }
  for (let k = 0; k < rep.length; k++) {
    const from = rep[k].end, nextStart = k + 1 < rep.length ? rep[k + 1].start : Infinity;
    cycles++;
    let hit = null;
    for (const i of idx) {
      if (m.ts[i] < from) continue;
      if (m.ts[i] >= nextStart) break;
      if (m.tp[i] === m.tehplCode) continue;
      if (m.planOf[m.tp[i]]) continue;
      if (/^отсутствие загрузки/i.test(m.D.TIP[m.tp[i] - 1] || '')) continue;
      const cause = m.D.PRI[m.pr[i] - 1] || "";
      if (NOLOAD.test(cause)) continue;
      hit = i; break;
    }
    if (hit == null) censored++;
    else { ttfSum += m.ts[hit] - from; failed++; }
  }
}
kpi.cycles = cycles; kpi.cyclesFailed = failed; kpi.censoredShare = Math.round((censored / Math.max(1, cycles)) * 100);
kpi.mttf = +(ttfSum / Math.max(1, failed) / 86400).toFixed(2);
const out = { kpi, aggs };
fs.writeFileSync(new URL("../src/data/reliability.json", import.meta.url), JSON.stringify(out));
console.log(kpi);
console.log(aggs.slice(0, 3));
