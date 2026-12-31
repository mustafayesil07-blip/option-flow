const { chromium } = require('playwright');
let pass=0, fail=0; const chk=(n,g,w)=>{ const ok=JSON.stringify(g)===JSON.stringify(w); ok?pass++:fail++; console.log('  '+(ok?'✓':'✗')+' '+n+(ok?'':': '+JSON.stringify(g)+'  (beklenen '+JSON.stringify(w)+')')); };
(async()=>{ const b=await chromium.launch({executablePath:process.env.CHROME || undefined}); const ctx=await b.newContext({serviceWorkers:'block',viewport:{width:430,height:932}});
 await ctx.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1')?r.continue():r.abort()); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>{ errs.push('DIALOG '+d.message().slice(0,80)); d.dismiss(); });
 await p.goto('http://127.0.0.1:'+(process.argv[2]||'8899')+'/option-flow/index.html',{waitUntil:'domcontentloaded'}); await p.waitForTimeout(900); await p.evaluate(()=>selectProfile('mustafa')); await p.waitForTimeout(500);
 const TEXT=`SPX CBOE 19.17 21:51:18 $0
(SPXW) DEC 31 '26 7250 Put \\$1,917
Bought 1 \\$1.61
19.17 Limit, Day
SPX CBOE 4.45 21:51:18 \\$0
(SPXW) DEC 31 '26 7220 Put \\$445
Bought 1 \\$1.61
4.45 Limit, Day
SPX CBOE 9.86 21:51:18 \\$0
(SPXW) DEC 31 '26 7235 Put \\$1,972
Sold 2 \\$2.51
9.86 Limit, Day`.replace(/\\\$/g,'$');
 const r=await p.evaluate(TEXT=>{ const o={}; showScreenshotImport(); _shotHandleText(TEXT);
  o.n=_shotTrades.length; const t=_shotTrades[0]; o.parsed=t?{ type:t.type, strike:t.strike, q:t.q, debit:t.openPremium, comm:t.openCommission, legs:t.legs.length, closeMatch:!!t.closeMatch }:null;
  const sel=document.getElementById('sh_ty_0'); o.selType=sel?sel.value:null; o.selHasFly=sel?[...sel.options].some(x=>x.value==='PBF'):null; o.fmtArrow=(document.querySelector('#shot-modal').innerText.match(/7220.7235.7250P/)||[])[0]||null;
  document.getElementById('sh_use_0').checked=true; _shotCommit();
  const rec=_storedTradesFlat(tradesData).find(x=>x.type==='PBF'); o.saved=rec?{ type:rec.type, strike:rec.strike, q:rec.q, prem:rec.openPremium, strikes:rec.strikes, owner:rec.subOwner, coll:rec.teminat }:null;
  // trade form: tur listesinde + etiket
  showAddTrade(); const lst=[...document.querySelectorAll('#nt_ty_label, .of-sheet')].length; o.formOk=true;
  document.querySelectorAll('.overlay, [style*="position:fixed"]').forEach(x=>{ if(x.id!=='shot-modal') x.remove(); });
  // kart
  const cv=_stcDraw(rec,{}, 2); o.card=cv.width>0; o.cardPng=cv.toDataURL('image/png');
  // pozisyon detayi roll yok
  switchScreen('positions'); openPositionDetail(rec.id); const pd=document.querySelector('.pd-root'); o.pdBtns=pd?[...pd.querySelectorAll('.pd-btn')].map(b=>b.textContent.trim()):null;
  return o; }, TEXT);
 
 console.log(JSON.stringify(r));
 chk('OCR metni -> 1 butterfly, 3 bacak', [r.n, r.parsed.type, r.parsed.strike, r.parsed.q, r.parsed.debit, r.parsed.legs, r.parsed.comm], [1,'PBF','7220/7235/7250',1,390,3,5.73]);
 chk('inceleme: tip PBF secili, liste butterfly iceriyor, strike ozeti gorunur', [r.selType, r.selHasFly, r.fmtArrow], ['PBF', true, '7220/7235/7250P']);
 chk('kayit: tip, strike, adet, borc, teminat 0', [r.saved.type, r.saved.strike, r.saved.q, r.saved.prem, r.saved.coll], ['PBF','7220/7235/7250',1,390,0]);
 chk('pozisyon detayinda Roll yok', r.pdBtns.some(x=>/Roll/.test(x)), false);
 chk('JS hatasi / uyari yok', errs, []);
 await b.close(); console.log(pass+' gecti '+fail+' kaldi'); })();
