(function(){
  const $=s=>document.querySelector(s), val=n=>document.querySelector('input[name='+n+']:checked').value;
  const st=$('#st'), go=$('#go'), src=$('#src'), out=$('#out'), sel=$('#lang'), tabs=$('#tabs');
  let tk=null, plain="", toastT=0;
  const esc=s=>s.replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));
  function toast(m){ const t=$('#toast'); t.textContent=m; t.classList.add('on'); clearTimeout(toastT); toastT=setTimeout(()=>t.classList.remove('on'),1800); }
  const NOTES={
    ja:'일본어는 형태소 분석(kuromoji)으로 한자 읽기와 조사(は→와, へ→에, を→오)를 처리합니다. 한자 읽기는 문맥에 따라 틀릴 수 있습니다.',
    zh:'중국어는 보통화(병음) 기준이며 성조는 표기하지 않습니다. 다음자(多音字)는 자동 판별이라 틀릴 수 있습니다.',
    yue:'광동어는 한자를 월병(Jyutping)으로 읽어 한글로 옮깁니다. 구어체 한자·다음자는 틀릴 수 있고, 성조는 표기하지 않습니다.',
    en:'영어는 CMU 발음 사전 기준(미국 발음)입니다. 사전에 없는 단어는 그대로 둡니다. 노래에서 늘이거나 줄여 부르는 발음은 반영되지 않습니다.',
    ru:'러시아어는 강세 사전(Wiktionary)으로 모음 약화(о→아 등), 유성·무성 동화, 어말 무성화를 반영한 실제 발음 기준입니다. 사전에 없거나 강세가 둘로 갈리는 단어는 철자대로 적습니다.',
    es:'스페인어는 철자 기준 규칙 변환입니다(중남미 발음 기준, c·z=ㅅ). 영어 등 다른 언어 낱말과 다른 문자는 그대로 둡니다.',
    pt:'포르투갈어는 브라질 발음 기준 규칙 변환이며, 영어 등 다른 언어 낱말과 다른 문자는 그대로 둡니다(di·ti는 지·치, 어말 o는 우, 어말 e는 이, 비음은 뒤 자음에 맞춰 ㅁ·ㄴ·ㅇ). 강세는 반영되지 않습니다.',
    it:'이탈리아어는 철자 기준 규칙 변환입니다. 영어 등 다른 언어 낱말과 다른 문자는 그대로 둡니다.',
    de:'독일어는 철자 기준 규칙 변환이며 실제 발음에 맞춥니다(어말 b·d·g 무성화, ch=ㅎ, sch·st·sp=슈, -e·-er·-en 약화, 모음 뒤 h 묵음). 강세 위치는 반영되지 않습니다.',
    fr:'프랑스어는 발음 사전(IPA)을 거쳐 변환합니다. 연음(리에종)·노래할 때의 e 발음은 반영되지 않습니다.'
  };
  const DICT={en:['cmu','dict/cmu.json'],fr:['fr','dict/fr.json'],ru:['ruStress','dict/ruStress.json'],pt:['cmu','dict/cmu.json'],es:['cmu','dict/cmu.json'],it:['cmu','dict/cmu.json']};
  const loaded={};
  function loadJa(){
    if(loaded.ja) return loaded.ja;
    const TOTAL=17791956;   // dict/*.dat.gz 전송 크기 합
    const tick=setInterval(()=>{
      if(sel.value!=='ja') return;
      let got=0; for(const r of performance.getEntriesByType('resource')) if(/\/dict\/[^\/]+\.dat\.gz/.test(r.name)) got+=r.transferSize||r.encodedBodySize||0;
      const pct=Math.min(99,Math.round(got/TOTAL*100));
      st.textContent='일본어 사전을 불러오는 중… '+(got?pct+'% ':'')+'(처음 한 번만, 약 18MB. 다음부터는 저장된 사전을 씁니다)';
    },300);
    return loaded.ja=new Promise((res,rej)=>kuromoji.builder({dicPath:'dict/'}).build((e,t)=>{ clearInterval(tick); if(e){loaded.ja=null;rej(e);} else {tk=t;res();} }));
  }
  function loadDict(lang){
    const d=DICT[lang]; if(!d) return Promise.resolve();
    if(loaded[lang]) return loaded[lang];
    return loaded[lang]=fetch(d[1]).then(r=>{ if(!r.ok) throw new Error(r.status); return r.json(); })
      .then(j=>DokeumLangs.setData(d[0],j)).catch(e=>{loaded[lang]=null;throw e;});
  }
  const ensure=lang=>lang==='ja'?loadJa():loadDict(lang);
  const need=lang=>lang==='ja'||lang in DICT;

  // 언어 알약 탭
  Array.from(sel.options).forEach(o=>{
    const b=document.createElement('button'); b.className='tab'; b.type='button'; b.role='tab'; b.dataset.v=o.value; b.textContent=o.textContent;
    b.onclick=()=>{ if(sel.value===o.value) return; sel.value=o.value; sel.dispatchEvent(new Event('change')); };
    tabs.appendChild(b);
  });
  const markTab=()=>tabs.querySelectorAll('.tab').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.v===sel.value)));

  try{const s=JSON.parse(localStorage.getItem('yomi.opts')||'{}');
    if(s.lang&&sel.querySelector('option[value='+s.lang+']')) sel.value=s.lang;
    for(const n of ['lay','lng']) if(s[n]){const e=document.querySelector('input[name='+n+'][value='+s[n]+']'); if(e) e.checked=true;}}catch(e){}
  const saveOpts=()=>{ try{localStorage.setItem('yomi.opts',JSON.stringify({lang:sel.value,lay:val('lay'),lng:val('lng')}));}catch(e){} };

  async function sync(){
    const lang=sel.value;
    markTab();
    $('#longg').style.display = lang==='ja' ? '' : 'none';
    $('#udicw').style.display = lang==='ja' ? '' : 'none';
    $('#note').textContent=NOTES[lang]||''; saveOpts();
    if(need(lang)){
      go.disabled=true; st.textContent=(lang==='ja'?'일본어 사전을 불러오는 중… (처음 한 번만, 약 18MB)':'사전을 불러오는 중…');
      try{ await ensure(lang); if(sel.value===lang) st.textContent=''; }
      catch(e){ st.textContent='사전을 불러오지 못했습니다 ('+((e&&e.message)||e)+'). 새로고침해 주세요.'; }
      go.disabled=false;
    } else { st.textContent=''; go.disabled=false; }
  }
  sel.addEventListener('change',async()=>{ await sync(); run(true); });
  document.querySelectorAll('input[type=radio]').forEach(e=>e.addEventListener('change',()=>{saveOpts(); run(true);}));
  sync();

  // 일본어 사용자 사전: 한자=읽기, 브라우저에만 저장
  const udic=$('#udic');
  function applyUdic(){
    const d={}; let n=0;
    for(const l of udic.value.split(String.fromCharCode(10))){ const m=/^\s*([^=\s][^=]*?)\s*=\s*(\S+)\s*$/.exec(l); if(m){ d[m[1]]=m[2]; n++; } }
    DokeumCore.setUserDict(d); $('#udn').textContent=n?'('+n+'개 적용 중)':'';
    try{localStorage.setItem('yomi.udic',udic.value);}catch(e){}
  }
  try{udic.value=localStorage.getItem('yomi.udic')||'';}catch(e){}
  applyUdic(); if(udic.value.trim()) $('#udicw').open=true;
  udic.addEventListener('input',()=>{ applyUdic(); run(true); });
  function run(quiet){
    const text=DokeumCore.sanitize(src.value).replace(/\r/g,'');
    if(!text.trim()){ plain=''; out.innerHTML=''; if(!quiet) toast('원문이 비어 있습니다.'); return; }
    const lang=sel.value, lay=val('lay'), lng=val('lng');
    if(lang==='ja' && !tk){ if(!quiet) toast('일본어 사전을 아직 불러오는 중입니다.'); return; }
    if(lang in DICT && !loaded[lang]) return;
    const lines=[], html=[];
    for(const line of text.split('\n')){
      if(!line.trim()){ lines.push(''); html.push(''); continue; }
      let y;
      if(lang==='ja') y=DokeumCore.japaneseLine(tk.tokenize(line), lng);
      else if(lang==='zh') y=DokeumCore.chineseLine(pinyinPro.pinyin(line,{toneType:'none',type:'all',v:true}));
      else if(lang==='yue') y=DokeumLangs.yueLine(ToJyutping.getJyutpingList(line));
      else y=DokeumLangs.convertLine(lang,line);
      if(lay==='only'){ lines.push(y); html.push(esc(y)); }
      else { lines.push(line,y,''); html.push('<span class="o">'+esc(line)+'</span>',esc(y),''); }
    }
    plain=lines.join('\n').replace(/\n+$/,'')+'\n';
    out.innerHTML=html.join('\n');
  }
  go.addEventListener('click',()=>run(false));
  let deb=0; src.addEventListener('input',()=>{ clearTimeout(deb); deb=setTimeout(()=>run(true),350); });
  document.addEventListener('keydown',e=>{ if(e.ctrlKey&&e.key==='Enter') run(false); });
  $('#copy').onclick=async()=>{ if(!plain) return toast('복사할 결과가 없습니다.'); try{await navigator.clipboard.writeText(plain.trimEnd());toast('결과를 복사했습니다.');}catch(e){toast('복사하지 못했습니다. 직접 선택해서 복사해 주세요.');} };
  $('#save').onclick=()=>{ if(!plain) return toast('저장할 결과가 없습니다.'); const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob(['﻿'+plain],{type:'text/plain;charset=utf-8'})); a.download='독음.txt'; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),1000); toast('저장했습니다.'); };
  $('#open').onclick=()=>$('#file').click();
  $('#file').onchange=async e=>{ const f=e.target.files[0]; if(!f) return; const buf=await f.arrayBuffer(); let t;
    try{ t=new TextDecoder('utf-8',{fatal:true}).decode(buf);}catch(_){ try{t=new TextDecoder('euc-kr').decode(buf);}catch(__){t='';} }
    src.value=t.replace(/^﻿/,''); e.target.value=''; run(true); };
  $('#clr').onclick=()=>{src.value='';out.innerHTML='';plain='';src.focus();};
  $('#theme').onclick=()=>{ const d=document.documentElement; const n=d.dataset.theme==='dark'?'light':'dark'; d.dataset.theme=n; try{localStorage.setItem('yomi.theme',n);}catch(e){} };
})();
