import fs from "fs";
import zlib from "zlib";
import { buildModel, buildGlue } from "./chain-engine.mjs";

const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL("../data/dataset.json.gz", import.meta.url))));
const m = buildModel(raw.p), g = buildGlue(m);

const uniq = (arr) => [...new Set(arr)];
const TIP = m.D.TIP, AGG = m.D.AGG, PRI = m.D.PRI, ZON = m.D.ZON;
const pd = (a) => a.map((x) => x || "не указано");
const types = pd(TIP), aggs = pd(AGG), causes = pd(PRI), zones = pd(ZON);
const ti = new Map(types.map((x, i) => [x, i]));
const ai = new Map(aggs.map((x, i) => [x, i]));
const ci = new Map(causes.map((x, i) => [x, i]));
const zi = new Map(zones.map((x, i) => [x, i]));

const d = [], a = [], c = [], z = [], t = [], h = [];
for (let i = 0; i < g.n; i++) {
  d.push(g.day[i]);
  a.push(ai.get(aggs[g.ag[i] - 1] || "не указано"));
  c.push(ci.get(causes[g.pr[i] - 1] || "не указано"));
  z.push(zi.get(zones[g.zo ? g.zo[i] - 1 : 0] || "не указано"));
  t.push(g.tp[i] - 1);
  h.push(+g.h[i].toFixed(6));
}
const out = { spacedays: 638, types, aggs, causes, zones, d, a, c, z, t, h };
const s = JSON.stringify(out);
fs.writeFileSync(new URL("../src/data/home-events.json", import.meta.url), s);
console.log("events", g.n, "bytes", (s.length / 1048576).toFixed(2), "MB", "zones", zones.length, "causes", causes.length);
