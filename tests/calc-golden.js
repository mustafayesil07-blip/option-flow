// Finansal regresyon: ayni veri + sabit saat ile eski (8898) ve yeni (8899)
// surumde tum hesap fonksiyonlarinin ciktisini karsilastirir. Tasarim
// degisiklikleri HICBIR rakami degistirmemeli.
const { chromium } = require('playwright');
const EXE=process.env.CHROME || undefined;
const EXTRA = require(__dirname + '/cohort-seed.js');
async function snap(port){
  const b = await chromium.launch({ executablePath:EXE });
  const ctx = await b.newContext({serviceWorkers:'block'});
  await ctx.addInitScript(()=>{ const T=new Date('2026-06-15T12:00:00').getTime(); const D=Date; class FD extends D{ constructor(...a){ super(...(a.length?a:[T])); } static now(){ return T; } } window.Date=FD; });
  await ctx.route('**/*', r=> r.request().url().startsWith('http://127.0.0.1') ? r.continue() : r.abort());
  const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.dismiss());
  await p.goto('http://127.0.0.1:'+port+'/option-flow/index.html',{waitUntil:'domcontentloaded'}); await p.waitForTimeout(1200);
  await p.evaluate(()=>selectProfile('mustafa')); await p.waitForTimeout(900);
  const out = await p.evaluate(extra=>{
    extra.forEach(t=>{ (tradesData[t.month]=tradesData[t.month]||[]).push(t); }); saveData();
    try { runDataMigrations('test'); } catch(e){}
    const R=x=>JSON.parse(JSON.stringify(x===undefined?null:x));
    const all=getAllTrades(); const res={ per:{}, agg:{} };
    all.forEach(t=>{ const k=String(t.id);
      const g=f=>{ try { return R(f()); } catch(e){ return 'ERR '+e.message; } };
      res.per[k]={ pnl:g(()=>calcTradePnl(t)), prem:g(()=>calcTradePremium(t)), coll:g(()=>calcCollateral(t)), roc:g(()=>calcROCInfo(t)),
        maxLoss:g(()=>calcMaxLoss(t)), maxProfit:g(()=>calcMaxProfit(t)), be:g(()=>calcBreakeven(t)), hold:g(()=>calcHoldingDays(t)),
        status:g(()=>calcTradeStatus(t)), tax:g(()=>calcTaxForTrade(t)) }; });
    const g=f=>{ try { return R(f()); } catch(e){ return 'ERR '+e.message; } };
    res.agg.win=g(()=>calcWinStats(all)); res.agg.roc=g(()=>calcAggregateROC(all)); res.agg.realized=g(()=>calcRealizedPnl(all));
    res.agg.risk=g(()=>calcPortfolioRisk(getOpenTrades()));
    res.agg.anModel=g(()=>{ const m=anGetModel(); return m; });
    res.agg.mtd=['2026-03','2026-04','2026-05'].map(ym=>g(()=>mtdReportData({year:+ym.slice(0,4), month:+ym.slice(5), asOf:ym+'-28'})));
    res.agg.cc=g(()=>buildCommandCenterVM(all, {}));
    res.n=all.length;
    return res; }, EXTRA);
  await b.close(); return { out, errs };
}
function diff(a,b,path,acc){
  if(/\.fracYear$/.test(path)) return;   // yeni (yil bazli vergi) alani: eskide yok
  if(acc.length>40) return;
  if(typeof a!==typeof b || Array.isArray(a)!==Array.isArray(b) || (a===null)!==(b===null)){ acc.push(path+': '+JSON.stringify(a)+' -> '+JSON.stringify(b)); return; }
  if(a && typeof a==='object'){ const ks=new Set([...Object.keys(a),...Object.keys(b)]); ks.forEach(k=>diff(a[k],b[k],path+'.'+k,acc)); return; }
  if(a!==b) acc.push(path+': '+JSON.stringify(a)+' -> '+JSON.stringify(b));
}
(async()=>{
  const [o,n]=[await snap(8898), await snap(8899)];
  const acc=[]; diff(o.out,n.out,'',acc);
  console.log('trades', o.out.n, n.out.n, '· errs', JSON.stringify(o.errs), JSON.stringify(n.errs));
  acc.slice(0,40).forEach(x=>console.log('  ✗', x.slice(0,220)));
  console.log(acc.length ? 'CALC GOLDEN: '+acc.length+' fark' : 'CALC GOLDEN: 0 fark');
  process.exit(acc.length?1:0);
})();
