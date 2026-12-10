import fs from 'fs';
import zlib from 'zlib';
import { buildModel, buildGlue } from './chain-engine.mjs';
const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../data/dataset.json.gz', import.meta.url))));
const m = buildModel(raw.p), g = buildGlue(m);
const seen = new Map();
const sys = new Set();
for (let i = 0; i < g.n; i++) {
  const k = (m.D.AGG[g.ag[i] - 1] || '') + '|' + (m.D.PRI[g.pr[i] - 1] || '');
  seen.set(k, (seen.get(k) || 0) + 1);
  if (g.sp && g.sp[i]) sys.add(k);
}
let one = 0;
for (const n of seen.values()) if (n === 1) one++;
const out = { total: seen.size, systemic: sys.size, oneOff: one };
fs.writeFileSync(new URL('../src/data/sys-counts.json', import.meta.url), JSON.stringify(out));
console.log(out);
