import fs from 'fs';
import zlib from 'zlib';
import { buildModel, buildGlue } from './chain-engine.mjs';

const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../data/dataset.json.gz', import.meta.url))));
const m = buildModel(raw.p), g = buildGlue(m);

const pd = (a) => a.map((x) => x || 'не указано');
const types = pd(m.D.TIP), aggs = pd(m.D.AGG), causes = pd(m.D.PRI), zones = pd(m.D.ZON);
const macs = pd(m.D.MAC), mecs = pd(m.D.MEC), slus = pd(m.D.SLU), sprs = pd(m.D.SPR);
const idx = (arr) => new Map(arr.map((x, i) => [x, i]));
const ai = idx(aggs), ci = idx(causes), zi = idx(zones), mi = idx(macs), mei = idx(mecs), si = idx(slus), spi = idx(sprs);
const pick = (map, arr, v) => { const k = map.get(arr[v ? v - 1 : 0] || 'не указано'); return k === undefined ? -1 : k; };

const d = [], a = [], c = [], z = [], t = [], h = [], mc = [], mh = [], sl = [], sh = [], sp = [];
for (let i = 0; i < g.n; i++) {
  d.push(g.day[i]);
  a.push(ai.get(aggs[g.ag[i] - 1] || 'не указано'));
  c.push(ci.get(causes[g.pr[i] - 1] || 'не указано'));
  z.push(zi.get(zones[g.zo ? g.zo[i] - 1 : 0] || 'не указано'));
  t.push(g.tp[i] - 1);
  h.push(+g.h[i].toFixed(6));
  mc.push(pick(mi, macs, g.ma ? g.ma[i] : 0));
  mh.push(pick(mei, mecs, g.me ? g.me[i] : 0));
  sl.push(pick(si, slus, g.sv ? g.sv[i] : 0));
  sh.push(g.sh ? g.sh[i] : 0);
  sp.push(pick(spi, sprs, g.sp ? g.sp[i] : 0));
}
const out = { types, aggs, causes, zones, macs, mecs, slus, sprs, d, a, c, z, t, h, mc, mh, sl, sh, sp };
const s = JSON.stringify(out);
fs.writeFileSync(new URL('../src/data/home-events.json', import.meta.url), s);
console.log('events', g.n, 'bytes', (s.length / 1048576).toFixed(2), 'MB', 'mac', macs.length, 'mec', mecs.length, 'slu', slus.length);
