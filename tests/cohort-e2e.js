// Giris tarihi kohortu: motor testleri + Dashboard/Analytics tutarliligi +
// donem secici etkilesimi. node cohort-e2e.js [port]
const { chromium } = require('playwright');
const EXTRA = require(__dirname + '/cohort-seed.js');
const port = process.argv[2] || '8899';
let pass=0, fail=0;
const chk=(n,g,w)=>{ const ok=JSON.stringify(g)===JSON.stringify(w); ok?pass++:fail++; console.log('  '+(ok?'✓':'✗')+' '+n+(ok?'':': '+JSON.stringify(g)+'  (beklenen '+JSON.stringify(w)+')')); };
(async()=>{
  const b = await chromium.launch({ executablePath:process.env.CHROME || undefined });
  const ctx = await b.newContext({serviceWorkers:'block', viewport:{width:430,height:932}});
  await ctx.addInitScript(()=>{ const T=new Date('2026-06-15T12:00:00').getTime(); const D=Date; class FD extends D{ constructor(...a){ super(...(a.length?a:[T])); } static now(){ return T; } } window.Date=FD; });
  await ctx.route('**/*', r=> r.request().url().startsWith('http://127.0.0.1') ? r.continue() : r.abort());
  const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.dismiss());
  await p.goto('http://127.0.0.1:'+port+'/option-flow/index.html',{waitUntil:'domcontentloaded'}); await p.waitForTimeout(1200);
  await p.evaluate(()=>selectProfile('mustafa')); await p.waitForTimeout(700);
  await p.evaluate(extra=>{ extra.forEach(t=>{ (tradesData[t.month]=tradesData[t.month]||[]).push(t); }); saveData(); }, EXTRA);

  console.log('\n== 1. Motor (uygulama ici runCohortTests) ==');
  const u = await p.evaluate(()=>runCohortTests());
  u.results.filter(r=>!r.pass).forEach(r=>console.log('    ✗ '+r.name+' got '+JSON.stringify(r.got)));
  chk('runCohortTests', [u.passed, u.failed], [u.passed+u.failed, 0]);

  console.log('\n== 2. Nisan 2026 kohortu (gercek veri + senaryolar) ==');
  const apr = await p.evaluate(()=>{ ofSetPeriod({kind:'month',year:2026,month:4}); switchScreen('dashboard');
    const C = cohortMetrics(getAllTrades(), ofPeriodRange(), {});
    return { ids:C.trades.map(t=>String(t.id)).filter(i=>/^c\d/.test(i)).sort(), closed:C.closedCount, open:C.openCount,
      label:document.querySelector('.of-period-btn span').textContent, hero:document.querySelector('.of-kpi .of-kpi-v').textContent, want:ccMoney(C.realized, true) }; });
  chk('Nisan kohortu: Nisan acilislari (Nisan/Mayis/Haziran kapanan, acik, kismi) — Mart acilip Nisan kapanan (c5) YOK', apr.ids, ['c1','c2','c3','c4','c7']);
  chk('Dashboard etiketi', apr.label, 'April 2026');
  chk('Dashboard Realized P&L = motor', apr.hero, apr.want);
  const mar = await p.evaluate(()=>{ ofSetPeriod({kind:'month',year:2026,month:3}); return cohortMetrics(getAllTrades(), ofPeriodRange(), {}).trades.map(t=>String(t.id)).filter(i=>/^c\d/.test(i)); });
  chk('Mart kohortu: c5 (Mart acilip Nisan kapanan) burada', mar, ['c5']);

  console.log('\n== 3. Dashboard ↔ Analytics ayni donem, ayni sonuc ==');
  for(const sel of [{kind:'month',year:2026,month:4},{kind:'YTD'},{kind:'custom',from:'2026-02-12',to:'2026-04-27'},{kind:'ALL'}]){
    const r = await p.evaluate(sel=>{ ofSetPeriod(sel); switchScreen('statistics');
      const C = cohortMetrics(getAllTrades(), ofPeriodRange(), {}), M = anGetModel(), O = M.overview, ws = calcWinStats(C.trades);
      return { lbl:ofPeriodRange().label, f:[anState.filters.from||null, anState.filters.to||null], rng:[ofPeriodRange().from, ofPeriodRange().to],
        an:[O.n, O.totalPnl === null ? 0 : Math.round(O.totalPnl*100)/100, O.winRate === null ? null : Math.round(O.winRate*1e4)/1e4],
        dash:[C.closedCount, Math.round(ws.totalPnl*100)/100, C.winRate === null ? null : Math.round(C.winRate*1e4)/1e4] }; }, sel);
    chk(r.lbl+': Analytics filtresi = global donem', r.f, r.rng);
    chk(r.lbl+': kapali islem / P&L / win rate esit', r.an, r.dash);
  }

  console.log('\n== 4. Analytics kendi tarihi (override) ve geri donus ==');
  const ov = await p.evaluate(()=>{ ofSetPeriod({kind:'YTD'}); switchScreen('statistics'); anSetFilter('from','2026-03-01');
    const a = [anState.followGlobal, anState.filters.from, !!document.querySelector('.of-override')];
    anFollowGlobal(); return a.concat([anState.followGlobal, anState.filters.from, !!document.querySelector('.of-override')]); });
  chk('override + "Follow global period"', ov, [false, '2026-03-01', true, true, '2026-01-01', false]);

  console.log('\n== 5. Donem secici (UI) ==');
  await p.evaluate(()=>{ switchScreen('dashboard'); });
  await p.click('.of-period-btn'); await p.waitForTimeout(200);
  chk('sayfa acildi, 12 ay hucresi', await p.evaluate(()=>document.querySelectorAll('#ofPeriodSheet .of-mcell').length), 12);
  await p.evaluate(()=>{ [...document.querySelectorAll('#ofPeriodSheet .of-ychip')].find(b=>b.textContent==='2025').click(); });
  await p.waitForTimeout(150);
  await p.evaluate(()=>{ [...document.querySelectorAll('#ofPeriodSheet .of-mcell')][11].click(); });
  await p.waitForTimeout(250);
  chk('2025 → Dec secimi', await p.evaluate(()=>[ofPeriod.kind, ofPeriod.year, ofPeriod.month, !!document.getElementById('ofPeriodSheet'), document.querySelector('.of-period-btn span').textContent]), ['month', 2025, 12, false, 'December 2025']);
  await p.click('.of-period-btn'); await p.fill('#ofPerFrom', '2026-02-12'); await p.fill('#ofPerTo', '2026-03-27');
  await p.evaluate(()=>ofApplyCustom()); await p.waitForTimeout(200);
  chk('ozel aralik', await p.evaluate(()=>[ofPeriod.kind, ofPeriodRange().from, ofPeriodRange().to]), ['custom','2026-02-12','2026-03-27']);
  await p.click('.of-seg-b:has-text("6M")'); await p.waitForTimeout(150);
  chk('hizli donem 6M', await p.evaluate(()=>[ofPeriod.kind, ofPeriodRange().from]), ['6M','2025-12-16']);
  await p.reload({waitUntil:'domcontentloaded'}); await p.waitForTimeout(1200);
  chk('yeniden yuklemede donem korunur', await p.evaluate(()=>ofPeriod.kind), '6M');
  chk('JS hatasi yok', errs, []);
  console.log('\n'+pass+' gecti, '+fail+' kaldi'); await b.close(); process.exit(fail?1:0);
})();
