import fs from "fs";
import zlib from "zlib";
import { buildModel, buildGlue } from "./chain-engine.mjs";
const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL("../data/dataset.json.gz", import.meta.url))));
const m = buildModel(raw.p), g = buildGlue(m);
const fields = [["dp","Детальная причина"],["sp","Системная причина"],["ma","Машина"],["me","Механизм"],["eq","Единица оборудования"],["sv","Служба"]];
const totalH = 86025.3;
const kpi = fields.map(([f,label]) => {
  let c=0, hh=0;
  for (let i=0;i<g.n;i++) if (g[f] && g[f][i]) { c++; hh+=g.h[i]; }
  return { key:f, label, events:+(100*c/g.n).toFixed(1), hours:+(100*hh/totalH).toFixed(1), gaps:g.n-c };
});
const months = new Map();
for (let i=0;i<g.n;i++) {
  const d = new Date(m.d0.getTime()+g.day[i]*86400000).toISOString().slice(0,7);
  if (!months.has(d)) months.set(d, { ym:d, n:0, h:0, f:Object.fromEntries(fields.map(([f])=>[f,0])) });
  const r = months.get(d); r.n++; r.h+=g.h[i];
  for (const [f] of fields) if (g[f] && g[f][i]) r.f[f]++;
}
const mrows = [...months.values()].sort((a,b)=>a.ym.localeCompare(b.ym)).map(r => ({
  ym:r.ym, pct:Object.fromEntries(fields.map(([f])=>[f,+(100*r.f[f]/r.n).toFixed(1)]))
}));
const un = new Map();
for (let i=0;i<g.n;i++) {
  const noD = !(g.dp && g.dp[i]), noS = !(g.sp && g.sp[i]);
  if (!noD && !noS) continue;
  const key = (m.D.PRI[g.pr[i]-1]||"—") + "|" + (m.D.AGG[g.ag[i]-1]||"—");
  const r = un.get(key) || { cause:m.D.PRI[g.pr[i]-1]||"—", agg:m.D.AGG[g.ag[i]-1]||"—", h:0, n:0, noD:0, noS:0 };
  r.h+=g.h[i]; r.n++; if (noD) r.noD++; if (noS) r.noS++;
  un.set(key,r);
}
const top = [...un.values()].sort((a,b)=>b.h-a.h).slice(0,15).map(r=>({...r,h:+r.h.toFixed(1)}));
const own = { own:0, other:0, none:0 };
for (let i=0;i<g.n;i++) { const k=g.ow?g.ow[i]:0; if(k===1)own.own+=g.h[i]; else if(k===2)own.other+=g.h[i]; else own.none+=g.h[i]; }
const out = { kpi, months:mrows, top, owner:{own:+own.own.toFixed(1),other:+own.other.toFixed(1),none:+own.none.toFixed(1)}, totalEvents:g.n };
fs.writeFileSync(new URL("../src/data/quality.json", import.meta.url), JSON.stringify(out));
console.log(kpi); console.log('months',mrows.length,'top',top.length,'owner',out.owner);
