import fs from "fs";
import zlib from "zlib";
import { computeChains, getModels } from "./chain-engine.mjs";

const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL("../data/dataset.json.gz", import.meta.url))));
const d = computeChains(raw.p, raw.of, raw.lv, raw.kkd);
const { row } = getModels();
const n = row.n;
const cats = {}, stages = {}, roots = {};
let total = 0, pprH = 0, pprN = 0;
for (let i = 0; i < n; i++) {
  const h = row.h[i];
  const cat = d.cat[i] || "?";
  if (!cats[cat]) cats[cat] = { h: 0, n: 0 };
  cats[cat].h += h; cats[cat].n++;
  const st = d.rootStage[i] || "?";
  if (!stages[st]) stages[st] = { h: 0, n: 0 };
  stages[st].h += h; stages[st].n++;
  const rk = d.rootLabel[i] || "—";
  if (!roots[rk]) roots[rk] = { h: 0, n: 0, stage: st };
  roots[rk].h += h; roots[rk].n++;
  if (d.plan[i]) { pprH += h; pprN++; }
  total += h;
}
const topRoots = Object.entries(roots).sort((a, b) => b[1].h - a[1].h).slice(0, 25)
  .map(([label, v]) => ({ label, h: Math.round(v.h), n: v.n, stage: v.stage }));
const out = {
  total: Math.round(total * 10) / 10,
  cats: Object.entries(cats).map(([k, v]) => ({ key: k, h: Math.round(v.h * 10) / 10, n: v.n })),
  stages: Object.entries(stages).map(([k, v]) => ({ key: k, h: Math.round(v.h * 10) / 10, n: v.n })),
  topRoots,
  ppr: { h: Math.round(pprH * 10) / 10, n: pprN },
  stageNames: Object.fromEntries(Object.entries((await import("./chain-engine.mjs")).getChainMeta().STAGE)),
};
fs.writeFileSync(new URL("../src/data/chains.json", import.meta.url), JSON.stringify(out));
console.log("chains:", out.total, "cats", out.cats.length, "top", topRoots.length, "ppr", out.ppr);
