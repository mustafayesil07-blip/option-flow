const { chromium } = require('playwright');
let pass=0, fail=0; const chk=(n,g,w)=>{ const ok=JSON.stringify(g)===JSON.stringify(w); ok?pass++:fail++; console.log('  '+(ok?'✓':'✗')+' '+n+(ok?'':': '+JSON.stringify(g)+'  (beklenen '+JSON.stringify(w)+')')); };
(async()=>{ const b=await chromium.launch({executablePath:process.env.CHROME || undefined}); const ctx=await b.newContext({serviceWorkers:'block',viewport:{width:430,height:932}});
 await ctx.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1')?r.continue():r.abort()); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); const dl=[]; p.on('dialog',d=>{ dl.push(d.message().slice(0,70)); d.dismiss(); });
 await p.goto('http://127.0.0.1:'+(process.argv[2]||'8899')+'/option-flow/index.html',{waitUntil:'domcontentloaded'}); await p.waitForTimeout(900); await p.evaluate(()=>selectProfile('mustafa')); await p.waitForTimeout(500);
 const open=`SPX CBOE 19.17 21:51:18 $0
(SPXW) DEC 31 '26 7250 Put $1,917
Bought 1 $1.61
SPX CBOE 4.45 21:51:18 $0
(SPXW) DEC 31 '26 7220 Put $445
Bought 1 $1.61
SPX CBOE 9.86 21:51:18 $0
(SPXW) DEC 31 '26 7235 Put $1,972
Sold 2 $2.51`;
 const close=`SPX CBOE 25.00 15:10:00 $0
(SPXW) DEC 31 '26 7250 Put $1,500
Sold 1 $1.05
SPX CBOE 7.00 15:10:00 $0
(SPXW) DEC 31 '26 7220 Put $700
Sold 1 $1.05
SPX CBOE 7.00 15:10:00 $0
(SPXW) DEC 31 '26 7235 Put $1,400
Bought 2 $2.05`;
 const r=await p.evaluate(([open,close])=>{ const o={};
  showScreenshotImport(); _shotHandleText(open); document.getElementById('sh_use_0').checked=true; _shotCommit();
  showScreenshotImport(); _shotHandleText(close.replace(/Dec 31/g,'DEC 31'));
  const t=_shotTrades[0]; o.close={ n:_shotTrades.length, hasMatch:!!t.closeMatch, positions:t.closeMatch?t.closeMatch.positions.length:0, prem:t.closeMatch?t.closeMatch.closePremium:null };
  const cd=document.getElementById('sh_cd_0'); if(cd && !cd.value) cd.value='2026-12-31'; const ok=document.getElementById('sh_ok_0'); if(ok) ok.checked=true; document.getElementById('sh_use_0').checked=true; _shotCommit();
  const rec=_storedTradesFlat(tradesData).find(x=>x.type==='PBF'); o.after=rec?{ closed:rec.closed, pnl:calcTradePnl(rec), closePrem:rec.closePremium, status:calcTradeStatus(rec) }:null;
  // manuel form
  showAddTrade(); const sh=document.body.lastElementChild; sh.querySelector('#nt_ty').value='CBF'; sh.querySelector('#nt_t').value='SPX'; sh.querySelector('#nt_s').value='5000/5050/5100'; sh.querySelector('#nt_p').value='650'; sh.querySelector('#nt_e').value='2027-01-15'; sh.querySelector('#nt_q').value='1';
  o.formFields=!!sh.querySelector('#nt_s'); return o; }, [open,close]);
 console.log(JSON.stringify(r));
 chk('kapanis ekran goruntusu: butterfly kapanisi olarak taninir (1 pozisyon, kapanis primi 800)', [r.close.n, r.close.hasMatch, r.close.positions, r.close.prem], [1,true,1,800]);
 chk('kayit sonrasi: kapandi, P&L = 800 - 390 - komisyonlar', [r.after.status, r.after.closePrem, r.after.pnl], ['closed', 800, Math.round((800-390-5.73-4.15)*100)/100]);
 chk('uyari/hata yok', [dl, errs], [[], []]);
 await b.close(); console.log(pass+' gecti '+fail+' kaldi'); })();
