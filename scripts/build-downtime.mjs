import fs from "fs";
import zlib from "zlib";
import { buildModel, buildGlue } from "./chain-engine.mjs";
const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL("../data/dataset.json.gz", import.meta.url))));
const m = buildModel(raw.p), g = buildGlue(m);
const weeks = new Map();
for (let i = 0; i < g.n; i++) {
  if (g.tp[i] !== m.tehnpCode) continue;
  const d = new Date(m.d0.getTime() + g.day[i] * 86400000);
  const day = d.getUTCDay() || 7;
  const mon = new Date(d.getTime() - (day - 1) * 86400000);
  const key = mon.toISOString().slice(0, 10);
  const w = weeks.get(key) || { week: key, h: 0, n: 0, events: [] };
  const grp = m.D.GRP[m.gr[i]] || "";
  w.h += g.h[i]; w.n++;
  w.events.push({ id: i, d: d.toISOString().slice(0, 10), agg: m.D.AGG[g.ag[i] - 1], cause: m.D.PRI[g.pr[i] - 1], h: +g.h[i].toFixed(2), zone: /крупн/i.test(grp) ? "ККД" : /мелк|средн/i.test(grp) ? "КСМД" : "прочее" });
  weeks.set(key, w);
}
const out = [...weeks.values()].sort((a, b) => b.week.localeCompare(a.week)).map((w) => ({
  week: w.week, h: +w.h.toFixed(1), n: w.n,
  events: w.events.sort((a, b) => b.h - a.h).slice(0, 5),
}));
fs.writeFileSync(new URL("../src/data/downtime.json", import.meta.url), JSON.stringify(out));
console.log("weeks", out.length, "first", out[0]);
