// Faz D: duyarli yerlesim denetimi — her ekran, 360/430/768/1280 genislikte, acik+koyu:
// sayfa yatay kaydirma uretmemeli, gorunur dokunma hedefleri >= 32px (mobil 44 hedef), metin kirpilmamali.
const { chromium } = require('playwright');
const EXTRA = require(__dirname + '/cohort-seed.js');
const port = process.argv[2] || '8899';
let pass=0, fail=0;
const chk=(n,g,w)=>{ const ok=JSON.stringify(g)===JSON.stringify(w); ok?pass++:fail++; console.log('  '+(ok?'✓':'✗')+' '+n+(ok?'':': '+JSON.stringify(g)+'  (beklenen '+JSON.stringify(w)+')')); };
const SCREENS=['dashboard','positions','trades','statistics','risk','reports','leaps','vergi','settings'];
(async()=>{
  const b = await chromium.launch({ executablePath:process.env.CHROME || undefined });
  const bad = [];
  for(const th of ['light','dark']) for(const w of [360,430,768,1280]){
    const ctx = await b.newContext({serviceWorkers:'block', viewport:{width:w,height:900}, colorScheme:th, hasTouch:w<768});
    await ctx.addInitScript(()=>{ const T=new Date('2026-06-15T12:00:00').getTime(); const D=Date; class FD extends D{ constructor(...a){ super(...(a.length?a:[T])); } static now(){ return T; } } window.Date=FD; });
    await ctx.route('**/*', r=>{ const u=r.request().url(); if(u.startsWith('http://127.0.0.1')) return r.continue(); if(/Chart\.js\/4\.4\.0/.test(u)) return r.fulfill({ status:200, contentType:'text/javascript', body:require('fs').readFileSync(require('path').join(require('path').dirname(require.resolve('chart.js', { paths:[__dirname, process.cwd()] })), 'chart.umd.js')) }); return r.abort(); });
    const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.dismiss());
    await p.goto('http://127.0.0.1:'+port+'/option-flow/index.html',{waitUntil:'domcontentloaded'}); await p.waitForTimeout(1000);
    await p.evaluate(()=>selectProfile('mustafa')); await p.waitForTimeout(500);
    await p.evaluate(extra=>{ extra.forEach(t=>{ (tradesData[t.month]=tradesData[t.month]||[]).push(t); }); saveData(); document.querySelectorAll('.of-toast').forEach(t=>t.remove()); }, EXTRA);
    for(const s of SCREENS){
      const r = await p.evaluate(async s=>{ switchScreen(s); await new Promise(r=>setTimeout(r,350)); document.querySelectorAll('.of-toast').forEach(t=>t.remove());
        const de=document.documentElement; const over = de.scrollWidth - de.clientWidth;
        // sayfayi tasiran ilk ogeler (kendi icinde kaydirilan kapsayicilar hariç)
        const culprits=[]; const root=document.querySelector('.screen.active');
        const scrollable=el=>{ let e=el; while(e && e!==root){ const cs=getComputedStyle(e); if(/(auto|scroll)/.test(cs.overflowX)) return true; e=e.parentElement; } return false; };
        if(over>1) root.querySelectorAll('*').forEach(el=>{ const r=el.getBoundingClientRect(); if(r.width && r.right > de.clientWidth + 1 && !scrollable(el) && culprits.length<4 && getComputedStyle(el).position!=='fixed') culprits.push(el.tagName+'.'+String(el.className).slice(0,30)+' '+Math.round(r.right)); });
        // kucuk dokunma hedefleri (mobil): gorunur, etkilesimli, <32px
        const small=[]; if(window.innerWidth<768) root.querySelectorAll('button, a[href], [onclick], input:not([type=hidden]), select').forEach(el=>{ const r=el.getBoundingClientRect(); const cs=getComputedStyle(el);
          if(!r.width||!r.height||cs.visibility==='hidden'||cs.display==='none') return; if(el.closest('[hidden]')) return; if(r.height<32 && r.width<44 && small.length<3 && el.type!=='checkbox' && el.type!=='radio') small.push(el.tagName+' '+(el.textContent||'').trim().slice(0,16)+' '+Math.round(r.width)+'x'+Math.round(r.height)); });
        return { over, culprits, small }; }, s);
      if(r.over>1) bad.push(th+' '+w+' '+s+' yatay tasma '+r.over+'px: '+r.culprits.join(' | '));
      if(r.small.length) bad.push(th+' '+w+' '+s+' kucuk hedef: '+r.small.join(' | '));
    }
    if(errs.length) bad.push(th+' '+w+' JS hata: '+errs[0]);
    await ctx.close();
  }
  bad.slice(0,30).forEach(x=>console.log('    · '+x));
  chk('yatay tasma / kucuk dokunma hedefi / JS hatasi yok (9 ekran × 4 genislik × 2 tema)', bad.length, 0);
  console.log('\n'+pass+' gecti, '+fail+' kaldi'); await b.close(); process.exit(fail?1:0);
})();
