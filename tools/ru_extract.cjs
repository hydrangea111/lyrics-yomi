// kaikki Russian JSONL → 강세 사전 (로컬 처리용; 결과 json만 사이트에 올림)
const fs=require('fs'), rl=require('readline');
const V='аеёиоуыэюя';
const map=new Map(), amb=new Set();
const add=(form)=>{
  if(!form||form.includes(' ')||!form.includes('́'))return;
  const f=form.toLowerCase();
  const i=f.indexOf('́'); if(i<1||f.indexOf('́',i+1)>=0)return;   // 강세가 둘이면 제외
  let n=0; for(let k=0;k<i-1;k++) if(V.includes(f[k])) n++;
  if(!V.includes(f[i-1]))return;
  const key=f.replace(/́/g,'');
  if(!/^[а-яё]+$/.test(key)||key.includes('ё'))return;
  let nv=0; for(const c of key) if(V.includes(c)) nv++;
  if(nv<2)return;
  if(map.has(key)){ if(map.get(key)!==n) amb.add(key); } else map.set(key,n);
};
const r=rl.createInterface({input:fs.createReadStream(process.argv[2],{encoding:'utf8'}),crlfDelay:Infinity});
let lines=0;
r.on('line',l=>{
  lines++;
  let o; try{o=JSON.parse(l)}catch(e){return}
  add(o.word);
  for(const f of o.forms||[]) add(f.form);
  for(const h of o.head_templates||[]) { const e=h.expansion; if(e) { const m=e.split(' ')[0]; add(m); } }
  for(const s of o.sounds||[]) if(s.zh_pron) add(s.zh_pron);
});
r.on('close',()=>{
  const o={}; let c=0;
  for(const [k,v] of map) if(!amb.has(k)){ o[k]=v; c++; }
  fs.writeFileSync(process.argv[3],JSON.stringify(o));
  console.log('lines',lines,'words',c,'ambiguous',amb.size);
});
