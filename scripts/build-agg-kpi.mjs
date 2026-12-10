import fs from 'fs';
import zlib from 'zlib';
import { buildModel, buildGlue } from './chain-engine.mjs';

const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../data/dataset.json.gz', import.meta.url))));
const m = buildModel(raw.p);
const g = buildGlue(m);

const hours = new Map();
for (let i = 0; i < g.n; i++) {
  const agg = m.D.AGG[g.ag[i] - 1] || 'не указано';
  if (!hours.has(agg)) hours.set(agg, []);
  hours.get(agg).push({
    tp: m.D.TIP[g.tp[i] - 1] || '',
    cause: m.D.PRI[g.pr[i] - 1] || '',
    h: g.h[i],
  });
}

/* --- MTTF по НЕсклеенной модели (в оригинале mttfCalc берёт MODELS.row || M) --- */
const NOLOAD = /отсутстви[ея]\s+(руды|загрузки)|перебои\s+по\s+руде/i;
const rawByAgg = new Map();
if (m.ts) {
  for (let i = 0; i < m.n; i++) {
    const agg = m.D.AGG[m.ag[i] - 1] || 'не указано';
    if (!rawByAgg.has(agg)) rawByAgg.set(agg, []);
    rawByAgg.get(agg).push(i);
  }
}
function mttfFor(agg) {
  const l = rawByAgg.get(agg);
  if (!m.ts || !l || !l.length) return { cycles: 0, failed: 0, mttf: null, freeShare: null };
  const sorted = l.slice().sort((x, y) => m.ts[x] - m.ts[y] || x - y);
  const blocks = [];
  let cur = null;
  for (const r of sorted) {
    if (m.tp[r] !== m.tehplCode) continue;
    const b0 = m.ts[r], b1 = m.te[r];
    if (cur && b0 <= cur[1]) { if (b1 > cur[1]) cur[1] = b1; }
    else { cur = [b0, b1]; blocks.push(cur); }
  }
  let cycles = 0, failed = 0, ttf = 0;
  for (let bi = 0; bi < blocks.length; bi++) {
    const rel = blocks[bi][1];
    const relDay = Math.floor(rel / 86400);
    if (relDay < m.dayMin || relDay > m.dayMax) continue;
    const nxt = bi + 1 < blocks.length ? blocks[bi + 1][0] : Infinity;
    cycles++;
    let failAt = null;
    for (const r of sorted) {
      if (m.ts[r] < rel) continue;
      if (m.ts[r] >= nxt) break;
      if (m.planOf[m.tp[r]]) continue;
      if (/^отсутствие загрузки/i.test(m.D.TIP[m.tp[r] - 1] || '')) continue;
      if (NOLOAD.test(m.D.PRI[m.pr[r] - 1] || '')) continue;
      failAt = m.ts[r];
      break;
    }
    if (failAt != null) { failed++; ttf += (failAt - rel) / 86400; }
  }
  return { cycles, failed, mttf: failed ? ttf / failed : null, freeShare: cycles ? ((cycles - failed) / cycles) * 100 : null };
}

const days = 638, cal = 24 * days;
const out = [];
for (const [agg, list] of hours) {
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
  const work = cal - all;
  const nom = cal - ppr - res;
  const mf = mttfFor(agg);
  out.push({
    name: agg, cal,
    all: +all.toFixed(1), techPl: +techPl.toFixed(1), techUn: +techUn.toFixed(1),
    tehnolPl: +tehnolPl.toFixed(1), tehnolUn: +tehnolUn.toFixed(1), org: +org.toFixed(1), ppr: +ppr.toFixed(1),
    ktg: +(((cal - techPl - techUn) / cal) * 100).toFixed(2),
    kg: nom > 0 ? +((work / nom) * 100).toFixed(2) : 0,
    kio: +((work / cal) * 100).toFixed(2),
    cycles: mf.cycles, failed: mf.failed,
    censored: mf.freeShare == null ? 0 : Math.round(mf.freeShare),
    mttf: mf.mttf == null ? null : +mf.mttf.toFixed(2),
    work: +work.toFixed(1),
  });
}
out.sort((a, b) => a.ktg - b.ktg);
fs.writeFileSync(new URL('../src/data/agg-kpi.json', import.meta.url), JSON.stringify(out));
const w = out[0];
console.log('aggs', out.length, 'worst', w.name, 'ktg', w.ktg, 'kg', w.kg, 'cycles', w.cycles, 'failed', w.failed, 'free', w.censored, 'mttf', w.mttf);
