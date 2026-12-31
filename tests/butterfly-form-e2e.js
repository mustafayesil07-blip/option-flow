const { chromium } = require('playwright');
let pass=0, fail=0; const chk=(n,g,w)=>{ const ok=JSON.stringify(g)===JSON.stringify(w); ok?pass++:fail++; console.log('  '+(ok?'✓':'✗')+' '+n+(ok?'':': '+JSON.stringify(g)+'  (beklenen '+JSON.stringify(w)+')')); };
(async()=>{ const b=await chromium.launch({executablePath:process.env.CHROME || undefined}); const ctx=await b.newContext({serviceWorkers:'block',viewport:{width:430,height:932}});
 await ctx.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1')?r.continue():r.abort()); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); const dl=[]; p.on('dialog',d=>{ dl.push(d.message().slice(0,80)); d.dismiss(); });
 await p.goto('http://127.0.0.1:'+(process.argv[2]||'8899')+'/option-flow/index.html',{waitUntil:'domcontentloaded'}); await p.waitForTimeout(900); await p.evaluate(()=>selectProfile('mustafa')); await p.waitForTimeout(500);
 const r=await p.evaluate(()=>{ const o={}; showAddTrade(); const sh=document.body.lastElementChild;
  const set=(id,v)=>{ const e=sh.querySelector(id); e.value=v; e.dispatchEvent(new Event('input')); e.dispatchEvent(new Event('change')); };
  sh.querySelector('#nt_ty_label').click(); const item=[...document.querySelectorAll('div')].find(d=>/Put Butterfly/.test(d.textContent) && d.children.length===0 && d.onclick); o.hasItem=!!item; if(item) item.onclick({stopPropagation(){}});
  o.lbl=sh.querySelector('#nt_s_lbl').textContent; o.ph=sh.querySelector('#nt_s').placeholder; o.collLbl=sh.querySelector('#nt_c_lbl').textContent;
  set('#nt_t','SPX'); set('#nt_s','7220/7235'); set('#nt_p','390'); set('#nt_o','2026-12-31'); set('#nt_e','2026-12-31'); set('#nt_q','1');
  sh.querySelector('#ntSave').onclick(); o.afterBad=_storedTradesFlat(tradesData).filter(x=>x.type==='PBF').length;      // 2 strike -> reddedilmeli
  set('#nt_s','7250/7220/7235'); sh.querySelector('#ntSave').onclick();                                                  // siralama karisik olsa da kabul
  const rec=_storedTradesFlat(tradesData).find(x=>x.type==='PBF'); o.rec=rec?{ strike:rec.strike, fmt:fmtStrikes(rec), maxP:calcMaxProfit(rec).value, maxL:calcMaxLoss(rec).value, be:calcBreakeven(rec), coll:calcCollateral(rec).value }:null; return o; });
 console.log(JSON.stringify(r));
 chk('formda Butterfly secilebiliyor, etiket ve ornek degisiyor', [r.hasItem, r.lbl, r.ph], [true,'Strikes (alt/gövde/üst)','7220/7235/7250']);
 chk('2 strike ile kayit reddedilir (uyari), kayit olusmaz', [r.afterBad, dl.length>0 && /3 strike/.test(dl[0])], [0,true]);
 chk('3 strike (karisik sira) kaydedilir; max kar 1110, max zarar 390, teminat 0, basabas', [r.rec.fmt, r.rec.maxP, r.rec.maxL, r.rec.coll, r.rec.be], ['7220/7235/7250P',1110,390,0,[7223.9,7246.1]]);
 chk('JS hatasi yok', errs, []);
 await b.close(); console.log(pass+' gecti '+fail+' kaldi'); })();
