import fs from "fs";
import zlib from "zlib";
import { buildModel, buildGlue } from "./chain-engine.mjs";
const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL("../data/dataset.json.gz", import.meta.url))));
const m = buildModel(raw.p), g = buildGlue(m);
const months = [], mi = new Map();
for (let i=0;i<g.n;i++){ const ym=new Date(m.d0.getTime()+g.day[i]*86400000).toISOString().slice(0,7); if(!mi.has(ym)){mi.set(ym,months.length);months.push(ym);} }
const rows = months.map(ym=>({ym,ph:0,uh:0,pn:0,un:0,n:0}));
for(let i=0;i<g.n;i++){
  const t=m.D.TIP[g.tp[i]-1]||"";
  if(/^Внутренние подразделения/i.test(t)) continue;
  const r=rows[mi.get(new Date(m.d0.getTime()+g.day[i]*86400000).toISOString().slice(0,7))];
  r.n++;
  if(m.planOf[g.tp[i]]) { r.ph+=g.h[i]; r.pn++; }
  else { r.uh+=g.h[i]; r.un++; }
}
const out={months:rows.map(r=>({ym:r.ym,ph:+r.ph.toFixed(1),uh:+r.uh.toFixed(1),pn:r.pn,un:r.un,n:r.n})),
  totalH:0,plannedH:0,unplannedH:0,plannedN:0,unplannedN:0,totalN:0};
for(const r of out.months){out.totalH+=r.ph+r.uh;out.plannedH+=r.ph;out.unplannedH+=r.uh;out.plannedN+=r.pn;out.unplannedN+=r.un;out.totalN+=r.n;}
for(const k of ["totalH","plannedH","unplannedH"]) out[k]=+out[k].toFixed(1);
fs.writeFileSync(new URL("../src/data/dynamics.json", import.meta.url),JSON.stringify(out));
console.log(out.months[0], out.totalH,out.plannedH,out.unplannedH,out.totalN);
