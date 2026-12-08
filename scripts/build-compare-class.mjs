import fs from "fs";
import zlib from "zlib";
import { buildModel, buildGlue } from "./chain-engine.mjs";
const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL("../data/dataset.json.gz", import.meta.url))));
const m = buildModel(raw.p), g = buildGlue(m);
const months = [];
const mi = new Map();
for (let i=0;i<g.n;i++){ const ym=new Date(m.d0.getTime()+g.day[i]*86400000).toISOString().slice(0,7); if(!mi.has(ym)){mi.set(ym,months.length);months.push(ym);} }
const A = Array.from({length:m.D.AGG.length},(_,k)=>({id:k+1,name:m.D.AGG[k],h:0,uh:0,n:0,causes:new Map(),months:Array(months.length).fill(0)}));
for(let i=0;i<g.n;i++){
  const a=A[g.ag[i]-1]; a.h+=g.h[i];
  if(g.tp[i]===m.tehnpCode){ a.uh+=g.h[i]; a.n++; a.months[mi.get(new Date(m.d0.getTime()+g.day[i]*86400000).toISOString().slice(0,7))]+=g.h[i];
    const c=m.D.PRI[g.pr[i]-1]; a.causes.set(c,(a.causes.get(c)||0)+g.h[i]); }
}
const aggregates=A.map(a=>({id:a.id,name:a.name,h:+a.h.toFixed(1),uh:+a.uh.toFixed(1),n:a.n,avg:a.n?+(a.uh/a.n).toFixed(2):0,
  causes:[...a.causes.entries()].sort((x,y)=>y[1]-x[1]).slice(0,5).map(([name,h])=>({name,h:Math.round(h)})),
  months:a.months.map(x=>+x.toFixed(1))}));
const nodes=new Map(), mly=new Map();
const add=(id,parent,level,name,h,mn)=>{ if(!nodes.has(id)){nodes.set(id,{id,parent,level,name,h:0,n:0});mly.set(id,Array(months.length).fill(0));} const r=nodes.get(id);r.h+=h;r.n++;mly.get(id)[mn]+=h; };
for(let i=0;i<g.n;i++){
  const mn=mi.get(new Date(m.d0.getTime()+g.day[i]*86400000).toISOString().slice(0,7));
  const t='t'+g.tp[i], v=t+'.v'+g.vd[i], p=v+'.p'+g.pr[i], d=p+'.d'+g.dp[i];
  add(t,null,1,m.D.TIP[g.tp[i]-1],g.h[i],mn);
  add(v,t,2,m.D.VID[g.vd[i]-1],g.h[i],mn);
  add(p,v,3,m.D.PRI[g.pr[i]-1],g.h[i],mn);
  add(d,p,4,m.D.DPR[g.dp[i]-1]||"Не указана",g.h[i],mn);
}
const out={months,aggregates,nodes:[...nodes.values()].map(n=>({...n,h:+n.h.toFixed(1)})),monthly:Object.fromEntries([...mly].map(([k,v])=>[k,v.map(x=>+x.toFixed(1))]))};
fs.writeFileSync(new URL("../src/data/compare-class.json", import.meta.url),JSON.stringify(out));
console.log('aggs',aggregates.length,'nodes',out.nodes.length,'bytes',fs.statSync(new URL("../src/data/compare-class.json",import.meta.url)).size);
console.log(aggregates.find(a=>a.name.includes('№5')),aggregates.find(a=>a.name.includes('№8')));
