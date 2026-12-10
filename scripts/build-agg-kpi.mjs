import fs from 'fs';
import zlib from 'zlib';
import { buildModel, buildGlue } from './chain-engine.mjs';

const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../data/dataset.json.gz', import.meta.url))));
const m = buildModel(raw.p), g = buildGlue(m);
const DAY = 86400;
const n = g.n;
const byAgg = new Map();
const push = (k, f) => { if (!byAgg.has(k)) byAgg.set(k, []); byAgg.get(k).push(f); };
const evs = [];
for (let i = 0; i < n; i++) {
  const agg = m.D.AGG[g.ag[i] - 1] || 'не указано';
  const tp = m.D.TIP[g.tp[i] - 1] || '';
  const cause = m.D.PRI[g.pr[i] - 1] || '';
  const planned = tp === 'Технические плановые' || tp === 'Технологические плановые';
  const rec = { i, agg, tp, cause, planned, ts: g.ts ? g.ts[i] : g.day[i] * DAY, h: g.h[i] };
  evs.push(rec);
  if (!byAgg.has(agg)) byAgg.set(agg, []);
  byAgg.get(agg).push(rec);
}
const days = 638, cal = 24 * days;
const out = [];
for (const [agg, list] of byAgg) {
  let techPl = 0, techUn = 0, ppr = 0, res = 0, tehnolPl = 0, tehnolUn = 0, org = 0, all = 0;
  for (const e of list) {
    all += e.h;
    if (e.tp === 'Технические плановые') techPl += e.h;
    else if (e.tp === 'Технические неплановые') techUn += e.h;
    else if (e.tp === 'Технологические плановые') tehnolPl += e.h;
    else if (e.tp === 'Технологические неплановые') tehnolUn += e.h;
    else org += e.h;
    if (e.cause.startsWith('Планово-предупредительный ремонт')) ppr += e.h;
    if (e.cause.startsWith('Резерв (излишние мощности)')) res += e.h;
  }
  list.sort((a, b) => a.ts - b.ts);
  /* цикл = от конца блока ремонтов (плановые, слитые с допуском 6 ч) до первой внеплановой
     остановки; «отсутствие руды / отсутствие загрузки» отказом не считается (как в оригинале) */
  const MERGE = 0;                       // как в оригинале: MTTF_PLAN_MERGE_SEC = 0
  const blocks = [];
  let cur = null;
  for (const e of list) {
    if (e.tp !== 'Технические плановые') continue;   // isRepairForMTTF: только «Технические плановые»
    const end = e.ts + e.h * 3600;
    if (cur && e.ts <= cur[1] + MERGE) { if (end > cur[1]) cur[1] = end; }
    else { cur = [e.ts, end]; blocks.push(cur); }
  }
  let cycles = 0, failed = 0, sumToFail = 0;
  const P0 = 0, P1 = 637;                // весь период набора
  for (let bi = 0; bi < blocks.length; bi++) {
    const rel = blocks[bi][1];
    const relDay = Math.floor(rel / 86400);
    if (relDay < P0 || relDay > P1) continue;
    const nxt = bi + 1 < blocks.length ? blocks[bi + 1][0] : Infinity;
    cycles++;
    let failAt = null;
    for (const e of list) {
      if (e.ts < rel) continue;
      if (e.ts >= nxt) break;
      if (e.planned) continue;
      if (e.tp !== 'Технические неплановые') continue;
      if (e.cause.startsWith('Отсутствие руды') || e.cause.startsWith('Отсутствие загрузки')) continue;
      if (e.cause.indexOf('перебои по руде') >= 0) continue;
      failAt = e.ts;
      break;
    }
    if (failAt != null) { failed++; sumToFail += (failAt - rel) / DAY; }
  }
  const work = cal - all;
  const nom = cal - ppr - res;
  out.push({
    name: agg,
    cal, all: +all.toFixed(1), techPl: +techPl.toFixed(1), techUn: +techUn.toFixed(1),
    tehnolPl: +tehnolPl.toFixed(1), tehnolUn: +tehnolUn.toFixed(1), org: +org.toFixed(1), ppr: +ppr.toFixed(1),
    ktg: +(((cal - techPl - techUn) / cal) * 100).toFixed(2),
    kg: nom > 0 ? +((work / nom) * 100).toFixed(2) : 0,
    kio: +((work / cal) * 100).toFixed(2),
    cycles, failed, censored: cycles ? Math.round((1 - failed / cycles) * 100) : 0,
    mttf: failed ? +(sumToFail / failed).toFixed(2) : null,
    work: +work.toFixed(1),
  });
}
out.sort((a, b) => a.ktg - b.ktg);
fs.writeFileSync(new URL('../src/data/agg-kpi.json', import.meta.url), JSON.stringify(out));
console.log('aggs', out.length, 'worst', out[0], 'best', out[out.length - 1]);
