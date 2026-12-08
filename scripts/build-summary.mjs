import fs from "fs";
import zlib from "zlib";
import { buildModel, buildGlue } from "./chain-engine.mjs";

const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL("../data/dataset.json.gz", import.meta.url))));
const m = buildModel(raw.p), g = buildGlue(m);
const PLAN_ZONE = "Плановые остановки";
const PLAN_ZONE_RX = /^\s*плановы[йе]\s+(ремонты?|простои|простой)\s*$/i;
const zoneName = (z) => (!z ? "не указано" : PLAN_ZONE_RX.test(z) ? PLAN_ZONE : z);

const days = new Set();
const months = new Map(), agg = new Map(), zones = new Map(), types = new Map(), causes = new Map();
let total = 0, planned = 0, unplanned = 0, n = 0;
for (let i = 0; i < g.n; i++) {
  const tp = m.D.TIP[g.tp[i] - 1] || "";
  if (/^Внутренние подразделения/i.test(tp)) continue;   // собственный простой: внутренние учтены в КИО
  const h = g.h[i];
  total += h; n++;
  if (m.planOf[g.tp[i]]) planned += h; else unplanned += h;
  const ym = new Date(m.d0.getTime() + g.day[i] * 86400000).toISOString().slice(0, 7);
  days.add(g.day[i]);
  const mo = months.get(ym) || { ym, planned: 0, unplanned: 0 };
  if (m.planOf[g.tp[i]]) mo.planned += h; else mo.unplanned += h;
  months.set(ym, mo);
  const a = m.D.AGG[g.ag[i] - 1] || "—";
  agg.set(a, (agg.get(a) || 0) + h);
  const z = zoneName(g.zo ? (m.D.ZON[g.zo[i] - 1] || "") : "");
  zones.set(z, (zones.get(z) || 0) + h);
  types.set(tp, (types.get(tp) || 0) + h);
  const c = m.D.PRI[g.pr[i] - 1] || "не указано";
  causes.set(c, (causes.get(c) || 0) + h);
}
const top = (map, k = 12) => [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, k)
  .map(([name, hours]) => ({ name, hours: +hours.toFixed(1) }));
const r1 = (v) => +v.toFixed(1);
const out = {
  total: r1(total), planned: r1(planned), unplanned: r1(unplanned),
  days: days.size, events: n, perDay: +(total / days.size).toFixed(1),
  months: [...months.values()].sort((a, b) => a.ym.localeCompare(b.ym)).map((x) => ({ ym: x.ym, planned: r1(x.planned), unplanned: r1(x.unplanned) })),
  topAgg: top(agg), zones: top(zones), types: top(types), topCauses: top(causes),
};
fs.writeFileSync(new URL("../src/data/summary.json", import.meta.url), JSON.stringify(out));
console.log(JSON.stringify({ total: out.total, planned: out.planned, unplanned: out.unplanned, days: out.days, n, zones: out.zones.slice(0, 3), topAgg: out.topAgg.slice(0, 3), types: out.types, causes: out.topCauses.slice(0, 2) }, null, 1));
