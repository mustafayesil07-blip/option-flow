const { chromium } = require('playwright');
let pass=0, fail=0;
const chk=(n,g,w)=>{ const ok=JSON.stringify(g)===JSON.stringify(w); ok?pass++:fail++; console.log('  '+(ok?'✓':'✗')+' '+n+(ok?'':': '+JSON.stringify(g)+'  (beklenen '+JSON.stringify(w)+')')); };
(async()=>{
  const b = await chromium.launch({ executablePath:process.env.CHROME || undefined });
  const p = await (await b.newContext({serviceWorkers:'block'})).newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>{ console.log('   dialog:', d.message().slice(0,120)); d.dismiss(); });
  await p.route('**/*', r=> r.request().url().startsWith('http://127.0.0.1') ? r.continue() : r.abort());
  await p.goto('http://127.0.0.1:8899/option-flow/index.html',{waitUntil:'domcontentloaded'}); await p.waitForTimeout(1200);
  const run = async (active, owner)=>{
    await p.evaluate(()=>{ ['opt_v22','ayse_opt_v22','sevi_opt_v22','ikbal_opt_v22'].forEach(k=>localStorage.setItem(k,'{}')); });
    await p.evaluate(a=>selectProfile(a), active); await p.waitForTimeout(600);
    return p.evaluate(owner=>{
      showScreenshotImport();
      _shotTrades=[{ ticker:'AAPL', type:'CSP', strike:'200', strikes:null, expiry:'2026-12-18', opened:'2026-11-25', q:4, openPremium:400, teminat:80000, legs:[] }];
      _shotRenderReview([]);
      ['mustafa','ayse','sevi','ikbal'].forEach(pid=>{ const e=document.getElementById('sh_sp_0_'+pid); if(e) e.value='1'; });
      const cb=document.getElementById('sh_use_0'); if(cb) cb.checked=true;
      if(owner) _shotSetOwner(owner);
      _shotCommit();
      const out={};
      ['mustafa','ayse','sevi','ikbal'].forEach(pid=>{ const k=pid==='mustafa'?'opt_v22':pid+'_opt_v22'; const d=JSON.parse(localStorage.getItem(k)||'{}');
        out[pid]=Object.values(d).flat().filter(t=>t.ticker==='AAPL').map(t=>t.subOwner).join(','); });
      return out; }, owner);
  };
  console.log('\n== Mustafa profilinden, sahip Mustafa ==');
  chk('4 profilin hepsinde Mustafa', await run('mustafa', 'Mustafa'), {mustafa:'Mustafa',ayse:'Mustafa',sevi:'Mustafa',ikbal:'Mustafa'});
  console.log('\n== Ayse profilinden, sahip Mustafa secildi ==');
  chk('4 profilin hepsinde Mustafa', await run('ayse', 'Mustafa'), {mustafa:'Mustafa',ayse:'Mustafa',sevi:'Mustafa',ikbal:'Mustafa'});
  console.log('\n== Mustafa profilinden, sahip Eda secildi ==');
  chk('4 profilin hepsinde Eda', await run('mustafa', 'Eda'), {mustafa:'Eda',ayse:'Eda',sevi:'Eda',ikbal:'Eda'});
  chk('JS hatasi yok', errs, []);
  console.log('\n'+pass+' gecti, '+fail+' kaldi'); await b.close(); process.exit(fail?1:0);
})();
