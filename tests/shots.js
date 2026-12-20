// Tum ekranlarin goruntusu (mobil + masaustu, acik/koyu). Kullanim:
// node shots.js <port> <cikti-oneki> [theme]
const { chromium } = require('playwright');
const EXTRA = require(__dirname + '/cohort-seed.js');
const [port, prefix, theme] = [process.argv[2], process.argv[3], process.argv[4] || 'light'];
const SCREENS = ['dashboard','positions','trades','statistics','risk','reports','leaps','vergi','settings'];
(async()=>{
  const b = await chromium.launch({ executablePath:process.env.CHROME || undefined });
  for(const [name, vp] of [['m',{width:430,height:932}],['d',{width:1440,height:1000}]]){
    const ctx = await b.newContext({serviceWorkers:'block', viewport:vp, colorScheme: theme==='dark'?'dark':'light'});
    await ctx.addInitScript(th=>{ const T=new Date('2026-06-15T12:00:00').getTime(); const D=Date; class FD extends D{ constructor(...a){ super(...(a.length?a:[T])); } static now(){ return T; } } window.Date=FD;
      try { localStorage.setItem('optflow_theme_pref', th); } catch(e){} }, theme);
    await ctx.route('**/*', r=>{ const u=r.request().url(); if(u.startsWith('http://127.0.0.1')) return r.continue(); if(/Chart\.js\/4\.4\.0\/chart\.umd\.min\.js/.test(u)) return r.fulfill({ status:200, contentType:'text/javascript', body:require('fs').readFileSync(require('path').join(require('path').dirname(require.resolve('chart.js', { paths:[__dirname, '/home/user/option-flow'] })), 'chart.umd.js')) }); return r.abort(); });
    const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.dismiss());
    await p.goto('http://127.0.0.1:'+port+'/option-flow/index.html',{waitUntil:'domcontentloaded'}); await p.waitForTimeout(1200);
    await p.evaluate(()=>selectProfile('mustafa')); await p.waitForTimeout(800);
    await p.evaluate(extra=>{ if(!_storedTradesFlat(tradesData).some(t=>t.id==='c1')){ extra.forEach(t=>{ (tradesData[t.month]=tradesData[t.month]||[]).push(t); }); saveData(); } }, EXTRA);
    for(const s of SCREENS){
      await p.evaluate(s=>switchScreen(s), s); await p.waitForTimeout(500);
      await p.screenshot({ path: `${process.env.OUT || require('os').tmpdir()}/${prefix}-${name}-${s}.png`, fullPage: name==='m' });
    }
    if(errs.length) console.log(name, 'errs', JSON.stringify(errs.slice(0,5)));
    await ctx.close();
  }
  await b.close(); console.log('ok');
})();
