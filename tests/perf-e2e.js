// Faz D: performans — buyuk veri setinde yeni ekranlarin render suresi.
const { chromium } = require('playwright');
const port = process.argv[2] || '8899';
(async()=>{
  const b = await chromium.launch({ executablePath:process.env.CHROME || undefined });
  const ctx = await b.newContext({serviceWorkers:'block', viewport:{width:430,height:900}});
  await ctx.route('**/*', r=>{ const u=r.request().url(); if(u.startsWith('http://127.0.0.1')) return r.continue(); if(/Chart\.js\/4\.4\.0/.test(u)) return r.fulfill({ status:200, contentType:'text/javascript', body:require('fs').readFileSync(require('path').join(require('path').dirname(require.resolve('chart.js', { paths:[__dirname, process.cwd()] })), 'chart.umd.js')) }); return r.abort(); });
  const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.dismiss());
  await p.goto('http://127.0.0.1:'+port+'/option-flow/index.html',{waitUntil:'domcontentloaded'}); await p.waitForTimeout(1000);
  await p.evaluate(()=>selectProfile('mustafa')); await p.waitForTimeout(500);
  const r = await p.evaluate(()=>{
    const MS=['Ocak','Subat','Mart','Nisan','Mayis','Haziran','Temmuz','Agustos','Eylul','Ekim','Kasim','Aralik'], tk=['AAPL','MSFT','NVDA','TSLA','AMD','SOFI','META','AMZN','GOOG','PLTR'], ty=['CSP','PCS','CC','CCS','IC','PMCC'];
    Object.keys(tradesData).forEach(m=>tradesData[m]=[]);
    for(let i=0;i<2000;i++){ const y=2022+(i%5), m=(i*7)%12, d=1+(i%27), o=y+'-'+String(m+1).padStart(2,'0')+'-'+String(d).padStart(2,'0');
      const closed = i%9===0 ? null : y+'-'+String(m+1).padStart(2,'0')+'-28', pnl = closed ? ((i%3)?55:-90) : null;
      (tradesData[MS[m]]=tradesData[MS[m]]||[]).push({ id:'p'+i, ticker:tk[i%10], type:ty[i%6], strike:'50', q:1, teminat:5000, expiry:y+'-12-28', opened:o, closed, pnl, premium:120, openPremium:120, closePremium:closed?120-pnl:null, subOwner:'Mustafa', month:MS[m] }); }
    const t=(f)=>{ const s=performance.now(); f(); return Math.round(performance.now()-s); };
    const out={ trades:getAllTrades().length };
    out.cohort=t(()=>cohortMetrics(getAllTrades(), cohortRange({kind:'ALL'}), {}));
    out.dashboard=t(()=>{ ofSetPeriod({kind:'ALL'}); });
    out.analytics=t(()=>{ switchScreen('statistics'); anState.tab='strategies'; renderAnalytics(); anState.tab='time'; renderAnalytics(); anState.tab='risk'; renderAnalytics(); });
    out.trades_screen=t(()=>{ switchScreen('trades'); setTradesTab('closed'); });
    return out; });
  console.log(JSON.stringify(r));
  const ok = r.dashboard < 1500 && r.analytics < 3000 && r.cohort < 600 && !errs.length;
  console.log(ok ? '  ✓ 2.000 islemle render sureleri esik icinde (dashboard<1.5s, analytics<3s, kohort<0.6s)' : '  ✗ yavas ya da hata: '+JSON.stringify(errs.slice(0,2)));
  await b.close(); process.exit(ok?0:1);
})();
