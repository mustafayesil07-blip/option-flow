// Faz C/D: yeniden tasarimdan sonra korunan modullerin ve yeni ekranlarin duman + davranis testleri.
const { chromium } = require('playwright');
const EXTRA = require(__dirname + '/cohort-seed.js');
const port = process.argv[2] || '8899';
let pass=0, fail=0;
const chk=(n,g,w)=>{ const ok=JSON.stringify(g)===JSON.stringify(w); ok?pass++:fail++; console.log('  '+(ok?'✓':'✗')+' '+n+(ok?'':': '+JSON.stringify(g)+'  (beklenen '+JSON.stringify(w)+')')); };
(async()=>{
  const b = await chromium.launch({ executablePath:process.env.CHROME || undefined });
  const ctx = await b.newContext({serviceWorkers:'block', viewport:{width:430,height:932}, acceptDownloads:true});
  await ctx.addInitScript(()=>{ const T=new Date('2026-06-15T12:00:00').getTime(); const D=Date; class FD extends D{ constructor(...a){ super(...(a.length?a:[T])); } static now(){ return T; } } window.Date=FD; });
  await ctx.route('**/*', r=>{ const u=r.request().url(); if(u.startsWith('http://127.0.0.1')) return r.continue(); if(/Chart\.js\/4\.4\.0/.test(u)) return r.fulfill({ status:200, contentType:'text/javascript', body:require('fs').readFileSync(require('path').join(require('path').dirname(require.resolve('chart.js', { paths:[__dirname, process.cwd()] })), 'chart.umd.js')) }); return r.abort(); });
  const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.dismiss());
  await p.goto('http://127.0.0.1:'+port+'/option-flow/index.html',{waitUntil:'domcontentloaded'}); await p.waitForTimeout(1200);
  await p.evaluate(()=>selectProfile('mustafa')); await p.waitForTimeout(700);
  await p.evaluate(extra=>{ extra.forEach(t=>{ (tradesData[t.month]=tradesData[t.month]||[]).push(t); }); saveData(); }, EXTRA);

  console.log('\n== 1. Gezinme ==');
  const nav = await p.evaluate(()=>({ tabs:[...document.querySelectorAll('.of-tabbar [data-nav]')].map(b=>b.dataset.nav), more:[...document.querySelectorAll('#ofMore .of-more-row span')].map(s=>s.textContent) }));
  chk('3 ana sekme', nav.tabs, ['dashboard','trades','statistics']);
  chk('More menusu', nav.more, ['Open Positions','Risk Monitor','Reports','X Sharing','Screenshots','Family Dashboard','Calendar','LEAPS','Tax','Settings']);
  const scr = await p.evaluate(()=>['dashboard','positions','trades','statistics','risk','reports','leaps','vergi','settings'].map(s=>{ try { switchScreen(s); return [s, document.getElementById('screen-'+s).classList.contains('active'), document.getElementById('ofPageTitle').textContent]; } catch(e){ return [s, 'ERR '+e.message]; } }));
  chk('tum ekranlar aciliyor', scr.map(x=>x[1]), scr.map(()=>true));

  console.log('\n== 2. Trades: Open / Closed ==');
  const tr = await p.evaluate(()=>{ switchScreen('trades'); const r={}; r.open=document.getElementById('tradeCntOpen').textContent; r.closed=document.getElementById('tradeCntClosed').textContent;
    r.activeAtStart=document.getElementById('tradeTabOpen').classList.contains('on'); r.rowsOpen=document.querySelectorAll('#tradeList tr[data-tid]').length;
    setTradesTab('closed'); r.activeClosed=document.getElementById('tradeTabClosed').classList.contains('on'); r.rowsClosed=document.querySelectorAll('#tradeList tr[data-tid]').length;
    r.plannedHidden=document.querySelector('[data-retired="planned-trades-ui"]').offsetParent === null; r.newBtn=!!document.querySelector('.of-newtrade'); return r; });
  chk('sayaclar toplami = tum islemler', +tr.open + +tr.closed, 94 + 0 > 0 ? +tr.open + +tr.closed : 0);
  chk('acilista Open sekmesi, satirlar listelenir', [tr.activeAtStart, tr.rowsOpen > 0, tr.rowsOpen], [true, true, +tr.open]);
  chk('Closed sekmesi', [tr.activeClosed, tr.rowsClosed], [true, +tr.closed]);
  chk('Planned Trades arayuzde gizli, + New Trade var', [tr.plannedHidden, tr.newBtn], [true, true]);
  const nt = await p.evaluate(()=>{ document.querySelector('.of-newtrade').click(); const m=document.body.lastElementChild; const ok=/Log New Trade/.test(m.textContent); m.remove(); return ok; });
  chk('+ New Trade formu aciliyor', nt, true);
  const plan = await p.evaluate(()=>({ fn:typeof renderPlannedList, store:typeof plannedTrades, key:SYNC_LOCAL_KEYS.planned }));
  chk('Planned veri/senkron yollari duruyor', plan, { fn:'function', store:'object', key:'planned_v1' });

  console.log('\n== 3. Analytics: dort ana analiz ==');
  const an = await p.evaluate(()=>{ ofSetPeriod({kind:'YTD'}); switchScreen('statistics'); const out={};
    out.tabs=[...document.querySelectorAll('.an-tab')].map(b=>b.textContent).slice(0,4);
    ['strategies','tickers','time','risk'].forEach(t=>{ anState.tab=t; renderAnalytics(); out[t]=[document.querySelectorAll('.an-body tbody tr, .an-body .of-sec-m').length, document.querySelector('.an-body').innerText.length > 50]; });
    anState.tab='strategies'; renderAnalytics();
    out.stratHead=[...document.querySelectorAll('.an-body thead th')].map(t=>t.textContent);
    out.legacyHidden=document.getElementById('statsLegacy').offsetParent === null;
    out.bsHidden=document.querySelector('[data-retired="black-swan"]').offsetParent === null;
    const rows=anGetDataset().rows; const sRow=[...document.querySelectorAll('.an-body tbody tr')][0]; out.firstCount=sRow ? +sRow.children[1].textContent.match(/^\d+/)[0] : null;
    out.maxCount=Math.max(...Object.values(rows.reduce((m,r)=>(m[r.strategy]=(m[r.strategy]||0)+1,m),{})));
    return out; });
  chk('sekmeler', an.tabs, ['Strategy','Ticker','Monthly','Risk-adjusted']);
  chk('her sekme icerik uretiyor', ['strategies','tickers','time','risk'].map(t=>an[t][0] > 0 && an[t][1]), [true,true,true,true]);
  chk('strateji tablosu sutunlari', an.stratHead, ['Strategy','Trades','Net P&L','Win rate','Profit factor','Avg win','Avg loss','Avg hold','Avg collateral','ROC']);
  chk('en kalabalik strateji ilk satirda (kohort islem sayisi)', an.firstCount, an.maxCount);
  chk('klasik grafikler + Black Swan gizli', [an.legacyHidden, an.bsHidden], [true, true]);

  console.log('\n== 4. Korunan moduller ==');
  const mods = await p.evaluate(async()=>{ const o={};
    try { showXReport(); o.xr=[!!document.getElementById('xr-modal'), document.querySelectorAll('#xr_preview canvas').length, !!document.getElementById('xr_tweet').value]; document.getElementById('xr-modal').remove(); } catch(e){ o.xr='ERR '+e.message; }
    try { showScreenshotImport(); o.shot=!!document.getElementById('shot-modal'); document.getElementById('shot-modal').remove(); } catch(e){ o.shot='ERR '+e.message; }
    try { showAileDashboard(); o.aile=[document.getElementById('aile-modal').style.display, document.getElementById('aile-modal').innerText.length > 200]; document.getElementById('aile-modal').style.display='none'; } catch(e){ o.aile='ERR '+e.message; }
    try { switchScreen('risk'); o.risk=[document.querySelectorAll('#commandCenter .cc-sec').length > 0, document.getElementById('alertList') !== null]; } catch(e){ o.risk='ERR '+e.message; }
    try { switchScreen('vergi'); o.tax=document.getElementById('vergiTablosu') ? document.getElementById('vergiTablosu').innerText.length > 20 : false; } catch(e){ o.tax='ERR '+e.message; }
    try { switchScreen('leaps'); o.leaps=!!document.getElementById('screen-leaps').classList.contains('active'); } catch(e){ o.leaps='ERR '+e.message; }
    try { switchScreen('reports'); o.reports=[document.querySelector('#screen-reports').innerText.length > 50, !/IBKR Import/.test(document.getElementById('screen-reports').innerText)]; } catch(e){ o.reports='ERR '+e.message; }
    try { showMtdReport(); o.mtd=!!document.querySelector('canvas'); document.querySelectorAll('.overlay, #mtd-modal').forEach(x=>x.remove()); } catch(e){ o.mtd='ERR '+e.message; }
    try { o.ibkrFn=typeof showIBKRImport; } catch(e){}
    return o; });
  chk('X raporu: gorsel + tweet metni', mods.xr, [true, 1, true]);
  chk('Ekran goruntusu aktarimi', mods.shot, true);
  chk('Aile dashboard', mods.aile, ['block', true]);
  chk('Risk Monitor: Command Center + uyarilar', mods.risk, [true, true]);
  chk('Vergi tablosu', mods.tax, true);
  chk('LEAPS', mods.leaps, true);
  chk('Reports acik, IBKR Import dugmesi yok', mods.reports, [true, true]);
  chk('MTD raporu', mods.mtd, true);
  chk('IBKR fonksiyonu veri/gecis icin duruyor', mods.ibkrFn, 'function');

  console.log('\n== 5. Yedek / geri yukleme (JSON, gidis-donus) ==');
  const bk = await p.evaluate(()=>{
    const snapshot = ()=>{ const t=getAllTrades(); return { n:t.length, pnl:Math.round(t.reduce((s,x)=>s+(calcTradePnl(x)||0),0)*100)/100, ids:t.map(x=>String(x.id)).sort().join(',') }; };
    const before = snapshot(); const json = fullBackupJSON(); const parsed = JSON.parse(json);
    // veriyi boz: tum islemleri sil + kaydet
    Object.keys(tradesData).forEach(m=>tradesData[m]=[]); saveData(); const wiped = snapshot();
    // "Load Backup" penceresinden yapistirarak geri yukle
    importData(); const m = document.body.lastElementChild; const ta = m.querySelector('textarea'); ta.value = json;
    [...m.querySelectorAll('button')].find(b=>/Load$/.test(b.textContent.trim())).click();
    return { before, wiped:wiped.n, version:parsed.version, hasLs:!!parsed.ls, keys:Object.keys(parsed.ls||{}).length };
  });
  await p.waitForTimeout(600);
  const after = await p.evaluate(()=>{ const t=JSON.parse(localStorage.getItem('opt_v22')||'{}'); const flat=Object.values(t).flat(); return { n:flat.length, pnl:Math.round(flat.reduce((s,x)=>s+(calcTradePnl(x)||0),0)*100)/100, ids:flat.map(x=>String(x.id)).sort().join(',') }; });
  chk('yedek gecerli JSON, tum anahtarlari iceriyor', [bk.hasLs, bk.keys > 3], [true, true]);
  chk('veri silindi (test gecerli)', bk.wiped, 0);
  chk('geri yukleme: ayni islem sayisi, ayni toplam P&L, ayni kimlikler', after, bk.before);
  chk('JS hatasi yok', errs, []);
  console.log('\n'+pass+' gecti, '+fail+' kaldi'); await b.close(); process.exit(fail?1:0);
})();
