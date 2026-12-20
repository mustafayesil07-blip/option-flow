const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch({ executablePath:process.env.CHROME || undefined });
  const ctx = await b.newContext({serviceWorkers:'block'});
  await ctx.route('**/*', r=> r.request().url().startsWith('http://127.0.0.1') ? r.continue() : r.abort());
  const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://127.0.0.1:'+(process.argv[2]||'8899')+'/option-flow/index.html',{waitUntil:'domcontentloaded'}); await p.waitForTimeout(1200);
  await p.evaluate(()=>selectProfile('mustafa')); await p.waitForTimeout(600);
  const r = await p.evaluate(()=>{ const o={}; const sum=x=>{ if(!x) return 'null'; if(typeof x==='object'){ const f=x.failed!=null?x.failed:(x.fail!=null?x.fail:(Array.isArray(x.failures)?x.failures.length:null)); const ps=x.passed!=null?x.passed:(x.pass!=null?x.pass:null); return (ps!=null?ps+' passed':'')+(f!=null?' / '+f+' failed':' '+JSON.stringify(x).slice(0,80)); } return String(x); };
    ['runCalculationTests','runCommandCenterTests','runAnalyticsTests','runMtdReportTests','runCohortTests'].forEach(fn=>{ try { o[fn]=sum(window[fn]()); } catch(e){ o[fn]='ERR '+e.message; } }); return o; });
  console.log(JSON.stringify(r,null,1)); console.log('errs', JSON.stringify(errs)); await b.close();
})();
