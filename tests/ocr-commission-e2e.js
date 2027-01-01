// Ekran goruntusu: komisyon adede esit oldugunda ($1.00 / 1 kontrat, IBKR asgari) atlanmamali.
const { chromium } = require('playwright');
const port = process.argv[2] || '8899';
(async()=>{ const b=await chromium.launch({ executablePath:process.env.CHROME || undefined }); const ctx=await b.newContext({serviceWorkers:'block'});
 await ctx.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1')?r.continue():r.abort()); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://127.0.0.1:'+port+'/option-flow/index.html',{waitUntil:'domcontentloaded'}); await p.waitForTimeout(900); await p.evaluate(()=>selectProfile('mustafa')); await p.waitForTimeout(400);
 const r=await p.evaluate(()=>{ const mk=(side,k,q,amt,c)=>`SPY BATS 1.00\n(SPY) OCT 16 '26 ${k} Put $${amt}\n${side} ${q} ${c}\n`; const cm=t=>parseScreenshotLegs(t).legs.map(l=>[l.qty,l.comm]);
  return { a:cm(mk('Sold',1,1,'100','$1.00')), b:cm(mk('Sold',2,2,'200','$2.00')), c:cm(mk('Bought',3,3,'300','$3.00')), d:cm(mk('Sold',1,1,'100','$1')), e:cm(mk('Sold',5,5,'500','$1.51')), f:cm(mk('Sold',1,1,'100','$1.05')) }; });
 const exp={ a:[[1,1]], b:[[2,2]], c:[[3,3]], d:[[1,0]], e:[[5,1.51]], f:[[1,1.05]] };
 let fail=0; Object.keys(exp).forEach(k=>{ const ok=JSON.stringify(r[k])===JSON.stringify(exp[k]); if(!ok) fail++; console.log('  '+(ok?'✓':'✗')+' '+k+' '+JSON.stringify(r[k])); });
 if(errs.length){ fail++; console.log('  ✗ hata', errs[0]); }
 console.log((6-fail)+' gecti '+fail+' kaldi'); await b.close(); process.exit(fail?1:0); })();
