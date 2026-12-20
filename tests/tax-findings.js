// Vergi bulgusu: iki vergi yilina yayilan kismi kapanis. Mevcut davranisi GOSTERIR (hata teshisi icin); vergi yontemi degistirilmedi.
// Beklenen (dogru) toplam: 1000 TL; mevcut: A (acik, kismi) iki yilda da 1000, B (kapali) yalniz 2026'da 1000.
const { chromium } = require('playwright');
(async()=>{
  const b = await chromium.launch({ executablePath:process.env.CHROME || undefined });
  const ctx = await b.newContext({serviceWorkers:'block'}); await ctx.route('**/*', r=> r.request().url().startsWith('http://127.0.0.1') ? r.continue() : r.abort());
  const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.dismiss());
  await p.goto('http://127.0.0.1:'+(process.argv[2]||'8899')+'/option-flow/index.html',{waitUntil:'domcontentloaded'}); await p.waitForTimeout(1000);
  await p.evaluate(()=>selectProfile('mustafa')); await p.waitForTimeout(600);
  const r = await p.evaluate(()=>{
    kurlarData['2025-12-01']=10; kurlarData['2025-12-10']=10; kurlarData['2026-01-10']=10;   // kur=10 sabit: sayilar okunur
    const base={ ticker:'TAX', type:'CSP', strike:'10', q:2, teminat:2000, expiry:'2026-02-20', opened:'2025-12-01', premium:200, openPremium:200, openCommission:0, subOwner:'Mustafa', month:'Aralik' };
    const mk=(id,x)=>Object.assign({},base,{id},x);
    // A: iki yila yayilan KISMI kapanis, hala acik (q=2; 1 kontrat 2025'te, 1 kontrat 2026'da kapandi)
    // B: ayni, ama son kapanisla TAMAMEN kapandi (closed=2026-01-10)
    const A=mk('A',{ partialCloses:[{date:'2025-12-10',qty:1,closePremium:40,closeCommission:0},{date:'2026-01-10',qty:1,closePremium:60,closeCommission:0}] });
    const B=mk('B',{ closed:'2026-01-10', closePremium:100, pnl:100, partialCloses:[{date:'2025-12-10',qty:1,closePremium:40,closeCommission:0},{date:'2026-01-10',qty:1,closePremium:60,closeCommission:0}] });
    const C=mk('C',{ q:1, premium:100, openPremium:100, closed:'2025-12-10', closePremium:40, pnl:60 });   // tek kapanis, 2025
    const out={};
    [A,B,C].forEach(t=>{ out[t.id]={ tax:calcTaxForTrade(t), pnl:calcTradePnl(t) }; });
    // Vergi ekraninin yil secimi (satir 16690-16702 mantigi)
    const inYear=(t,y)=> (t.closed && t.pnl!=null && String(t.closed).substring(0,4)===y) || (!t.closed && t.partialCloses && t.partialCloses.length>0 && t.partialCloses.some(pc=>pc.date && String(pc.date).substring(0,4)===y));
    out.years={ A:['2025','2026'].filter(y=>inYear(A,y)), B:['2025','2026'].filter(y=>inYear(B,y)), C:['2025','2026'].filter(y=>inYear(C,y)) };
    return out; });
  console.log(JSON.stringify(r,null,1)); await b.close();
})();
