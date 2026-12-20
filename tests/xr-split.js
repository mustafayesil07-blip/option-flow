const { chromium } = require('playwright');
const fs=require('fs'); const SP=process.env.OUT || require('os').tmpdir();
const seed = require(__dirname + '/xr-seed.js');
let pass=0, fail=0;
const chk=(n,g,w)=>{ const ok=JSON.stringify(g)===JSON.stringify(w); ok?pass++:fail++; console.log('  '+(ok?'✓':'✗')+' '+n+(ok?'':': '+JSON.stringify(g)+'  (beklenen '+JSON.stringify(w)+')')); };
(async()=>{
  const b = await chromium.launch({ executablePath:process.env.CHROME || undefined });
  const ctx = await b.newContext({serviceWorkers:'block', viewport:{width:430,height:1400}, acceptDownloads:true});
  await ctx.addInitScript(()=>{ const T=new Date('2026-11-24T12:00:00').getTime(); const D=Date; class FD extends D{ constructor(...a){ super(...(a.length?a:[T])); } static now(){ return T; } } window.Date=FD; });
  await ctx.route('**/*', r=> r.request().url().startsWith('http://127.0.0.1') ? r.continue() : r.abort());
  const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.dismiss());
  await p.goto('http://127.0.0.1:8899/option-flow/index.html',{waitUntil:'domcontentloaded'}); await p.waitForTimeout(1200);
  await p.evaluate(()=>selectProfile('mustafa')); await p.waitForTimeout(800);
  await p.evaluate(list=>{ Object.keys(tradesData).forEach(m=>tradesData[m]=[]); list.forEach(t=>{ (tradesData[t.month]=tradesData[t.month]||[]).push(t); }); leapsData=[]; saveData(); }, seed);
  await p.evaluate(()=>showXReport()); await p.waitForTimeout(300);
  // Metrikler: 1 Eylul -> bugun, kapanisa gore, kapali
  await p.evaluate(()=>{ document.getElementById('xr_from').value='2026-09-01'; document.getElementById('xr_to').value='2026-11-24'; _xrSetStatus('closed'); _xrSetBasis('closed'); });
  const st = ()=>p.evaluate(()=>{ const D=_xrData(), L=_xrListData();
    return { m:D.rows.map(r=>r.ticker).sort(), mp:D.totPnl, l:L.rows.map(r=>r.ticker).sort(), n:document.querySelectorAll('#xr_preview canvas').length,
      sum:document.getElementById('xr_l_summary').textContent, custom:document.getElementById('xr_l_custom').style.display }; });

  console.log('\n== 1. Liste = metrikler (varsayilan) ==');
  let r=await st();
  chk('metrik islemleri: 1 Eyl-bugun arasi kapananlar', [r.m, r.mp], [['AAPL','AMD','AMZN','GOOG','IWM','NVDA','QQQ','TSLA'], 690]);
  chk('liste ayni', r.l, r.m);
  chk('tek gorsel, ozel panel kapali', [r.n, r.custom], [1,'none']);

  console.log('\n== 2. Liste: tum acik islemler ==');
  await p.evaluate(()=>_xrSetListMode('open')); r=await st();
  chk('liste yalnizca acik (tum tarihler: Agustos acilisli MSFT dahil)', r.l, ['META','MSFT','PLTR','SPY']);
  chk('metrikler degismedi', [r.m.length, r.mp], [8, 690]);
  chk('ozet', /4 positions · 0 closed · 4 open · all dates/.test(r.sum), true);
  chk('Acik dugmesi vurgulu', await p.evaluate(()=>document.getElementById('xr_lm_open').style.borderColor), 'var(--accent)');

  await p.evaluate(()=>_xrSetListMode('custom'));
  chk('Acik -> Ozel: panel acilir, degerler korunur', await p.evaluate(()=>[document.getElementById('xr_l_custom').style.display, _xrListStatus, document.getElementById('xr_lm_custom').style.borderColor]), ['block','open','var(--accent)']);
  console.log('\n== 3. Liste: ozel tarih (Eylul, acilisa gore, tumu) ==');
  await p.evaluate(()=>{ _xrSetListMode('custom'); document.getElementById('xr_l_from').value='2026-09-01'; document.getElementById('xr_l_to').value='2026-09-30'; _xrSetListBasis('opened'); _xrSetListStatus('all'); });
  r=await st();
  chk('Eylulde acilan 6 islem (acik META dahil)', r.l, ['AMD','AMZN','GOOG','META','NVDA','TSLA']);
  chk('ozel panel acik', r.custom, 'block');
  await p.evaluate(()=>_xrListClearDates()); r=await st();
  chk('tarih temizle -> tum islemler', r.l.length, 12);

  console.log('\n== 4. Gorsel duzenleri ==');
  await p.evaluate(()=>{ _xrSetListMode('open'); });
  const lay = v=>p.evaluate(v=>{ _xrSetLayout(v); return { n:document.querySelectorAll('#xr_preview canvas').length, hs:[...document.querySelectorAll('#xr_preview canvas')].map(c=>c.height),
     parts:_xrCanvases(1).map(x=>x.part), dl:document.getElementById('xr_dl_btn').textContent }; }, v);
  const c1=await lay('combined'), m1=await lay('metrics'), t1=await lay('trades'), s1=await lay('separate');
  chk('birlesik: 1 gorsel', [c1.n, c1.parts], [1,['combined']]);
  chk('yalnizca metrikler: 1 gorsel, birlesikten kisa', [m1.n, m1.parts, m1.hs[0] < c1.hs[0]], [1,['metrics'],true]);
  chk('yalnizca islemler: 1 gorsel, birlesikten kisa', [t1.n, t1.parts, t1.hs[0] < c1.hs[0]], [1,['trades'],true]);
  chk('2 ayri gorsel: metrik + islem', [s1.n, s1.parts, s1.dl], [2,['metrics','trades'],'Download 2 PNGs']);
  chk('ayri gorseller tek tek ayni yukseklikte', s1.hs, [m1.hs[0], t1.hs[0]]);

  console.log('\n== 5. Indirme: 2 ayri dosya ==');
  const names=[]; p.on('download', d=>names.push(d.suggestedFilename()));
  await p.evaluate(()=>downloadXPNG()); await p.waitForTimeout(1500);
  chk('dosya adlari', names.sort(), ['x-recap-2026-09-01_2026-11-24-metrics.png','x-recap-2026-09-01_2026-11-24-trades.png']);

  // ekran goruntuleri
  const save = async (v, f)=>{ await p.evaluate(v=>_xrSetLayout(v), v); const urls = await p.evaluate(()=>_xrCanvases(1).map(x=>x.cv.toDataURL('image/png')));
    urls.forEach((u,i)=>fs.writeFileSync(SP+'/'+f+(urls.length>1?'-'+(i+1):'')+'.png', Buffer.from(u.split(',')[1],'base64'))); };
  await save('separate','xs'); await save('combined','xc');
  await p.evaluate(()=>{ _xrSetLayout('combined'); document.getElementById('xr-modal').scrollTop=0; });
  await p.screenshot({ path: SP+'/xui.png', fullPage:false });
  await p.evaluate(()=>{ document.getElementById('xr-modal').scrollTop=900; }); await p.screenshot({ path: SP+'/xui2.png' });
  chk('JS hatasi yok', errs, []);
  console.log('\n'+pass+' gecti, '+fail+' kaldi'); await b.close(); process.exit(fail?1:0);
})();
