// Faz D: cevrimdisi acilis — service worker kurulur, sonra ag kapatilip sayfa yeniden acilir.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const port = process.argv[2] || '8899';
const nm = p => path.join(path.dirname(require.resolve('chart.js', { paths:[__dirname, process.cwd()] })), p);
let pass=0, fail=0; const chk=(n,g,w)=>{ const ok=JSON.stringify(g)===JSON.stringify(w); ok?pass++:fail++; console.log('  '+(ok?'✓':'✗')+' '+n+(ok?'':': '+JSON.stringify(g)+'  (beklenen '+JSON.stringify(w)+')')); };
(async()=>{
  const b = await chromium.launch({ executablePath:process.env.CHROME || undefined });
  const ctx = await b.newContext({ viewport:{width:430,height:900} });
  let offline=false;
  await ctx.route('**/*', r=>{ const u=r.request().url();
    if(u.startsWith('http://127.0.0.1')) return r.continue();
    if(offline) return r.abort('internetdisconnected');
    if(/Chart\.js\/4\.4\.0\/chart\.umd\.min\.js/.test(u)) return r.fulfill({ status:200, headers:{'access-control-allow-origin':'*','content-type':'text/javascript'}, body:fs.readFileSync(nm('chart.umd.js')) });
    const m=u.match(/gstatic\.com\/firebasejs\/10\.12\.0\/([\w-]+\.js)/);
    if(m){ const f=path.join(path.dirname(require.resolve('chart.js',{paths:[__dirname,process.cwd()]})),'..','..','firebase',m[1]); if(fs.existsSync(f)) return r.fulfill({ status:200, headers:{'access-control-allow-origin':'*','content-type':'text/javascript'}, body:fs.readFileSync(f) }); }
    return r.abort(); });
  const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.dismiss());
  const URL='http://127.0.0.1:'+port+'/option-flow/index.html';
  await p.goto(URL,{waitUntil:'load'}); await p.waitForTimeout(3500); await p.reload({waitUntil:'load'}); await p.waitForTimeout(3000);
  chk('service worker denetimde', await p.evaluate(()=>!!navigator.serviceWorker.controller), true);
  await p.evaluate(()=>selectProfile('mustafa')); await p.waitForTimeout(600);
  offline=true; await ctx.setOffline(true);
  await p.goto(URL,{waitUntil:'load', timeout:20000}); await p.waitForTimeout(1500);
  await p.evaluate(()=>selectProfile('mustafa')); await p.waitForTimeout(1200);
  const r = await p.evaluate(()=>({ title:document.title, dash:document.querySelectorAll('.of-kpi').length, chart:typeof (window.Chart||{}).register }));
  chk('cevrimdisi acilir, Dashboard KPI kartlari cizilir', [r.title, r.dash > 0], ['OptionFlow — Trading Journal', true]);
  chk('gezinme calisir', await p.evaluate(()=>{ switchScreen('statistics'); return document.getElementById('screen-statistics').classList.contains('active') && document.querySelector('.an-body').innerText.length > 30; }), true);
  console.log('\n'+pass+' gecti, '+fail+' kaldi'); await b.close(); process.exit(fail?1:0);
})();
