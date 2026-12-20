// Overlay/modal goruntuleri. node overlays.js <port> <prefix> <theme>
const { chromium } = require('playwright');
const EXTRA = require(__dirname + '/cohort-seed.js');
const [port, prefix, theme] = [process.argv[2], process.argv[3], process.argv[4] || 'dark'];
const STEPS = [
  ['more', ()=>{ switchScreen('dashboard'); ofOpenMore(); }],
  ['addtrade', ()=>{ ofCloseMore(); showAddTrade(); }],
  ['detail', ()=>{ document.querySelectorAll('.overlay').forEach(o=>o.remove()); const t=_storedTradesFlat(tradesData).find(x=>x.id==='c4'); openTradeDetail(t.id, t.month); }],
  ['xreport', ()=>{ document.querySelectorAll('.overlay').forEach(o=>o.remove()); showXReport(); }],
  ['shots', ()=>{ const m=document.getElementById('xr-modal'); if(m) m.remove(); showScreenshotImport(); }],
  ['family', ()=>{ const m=document.getElementById('shot-modal'); if(m) m.remove(); document.querySelectorAll('.overlay').forEach(o=>o.remove()); showAileDashboard(); }],
  ['calendar', ()=>{ document.getElementById('aile-modal').style.display='none'; showExpiryCalendar(); }],
  ['profile', ()=>{ document.querySelectorAll('.overlay').forEach(o=>o.remove()); showProfileScreen(); }],
  ['settings', ()=>{ document.getElementById('profile-screen').style.display='none'; switchScreen('settings'); }],
  ['positions', ()=>{ switchScreen('positions'); }],
  ['pdetail', ()=>{ const t=_storedTradesFlat(tradesData).find(x=>x.id==='c4'); openPositionDetail(t.id); }],
];
(async()=>{
  const b = await chromium.launch({ executablePath:process.env.CHROME || undefined });
  const ctx = await b.newContext({serviceWorkers:'block', viewport:{width:430,height:932}, colorScheme: theme==='dark'?'dark':'light'});
  await ctx.addInitScript(th=>{ const T=new Date('2026-06-15T12:00:00').getTime(); const D=Date; class FD extends D{ constructor(...a){ super(...(a.length?a:[T])); } static now(){ return T; } } window.Date=FD;
    try { localStorage.setItem('optflow_theme_pref', th); } catch(e){} }, theme);
  await ctx.route('**/*', r=>{ const u=r.request().url(); if(u.startsWith('http://127.0.0.1')) return r.continue(); if(/Chart\.js\/4\.4\.0\/chart\.umd\.min\.js/.test(u)) return r.fulfill({ status:200, contentType:'text/javascript', body:require('fs').readFileSync(require('path').join(require('path').dirname(require.resolve('chart.js', { paths:[__dirname, '/home/user/option-flow'] })), 'chart.umd.js')) }); return r.abort(); });
  const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.dismiss());
  await p.goto('http://127.0.0.1:'+port+'/option-flow/index.html',{waitUntil:'domcontentloaded'}); await p.waitForTimeout(1200);
  await p.evaluate(()=>selectProfile('mustafa')); await p.waitForTimeout(800);
  await p.evaluate(extra=>{ if(!_storedTradesFlat(tradesData).some(t=>t.id==='c1')){ extra.forEach(t=>{ (tradesData[t.month]=tradesData[t.month]||[]).push(t); }); saveData(); } document.querySelectorAll('.of-toast').forEach(t=>t.remove()); }, EXTRA);
  for(const [n, fn] of STEPS){
    try { await p.evaluate(fn); } catch(e){ console.log(n, 'ERR', e.message.slice(0,150)); }
    await p.waitForTimeout(600);
    await p.evaluate(()=>document.querySelectorAll('.of-toast').forEach(t=>t.remove()));
    await p.screenshot({ path: `${process.env.OUT || require('os').tmpdir()}/${prefix}-ov-${n}.png` });
  }
  console.log('errs', JSON.stringify(errs.slice(0,5)));
  await b.close();
})();
