// Vergi: iki vergi yilina yayilan kismi kapanis — her kapanis KENDI yilina yazilir; toplam gercek matrahi (1000 TL) verir.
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
    const m=(t,y)=>calcTaxForTrade(t,y).matrah_try;
    out.matrah={ A:[m(A,'2025'),m(A,'2026')], B:[m(B,'2025'),m(B,'2026')], C:[m(C,'2025'),m(C,'2026')] };
    out.sum={ A:m(A,'2025')+m(A,'2026'), B:m(B,'2025')+m(B,'2026') };
    return out; });
  console.log(JSON.stringify(r)); const ok = JSON.stringify(r.matrah)===JSON.stringify({A:[600,400],B:[600,400],C:[600,600]}) && r.sum.A===1000 && r.sum.B===1000;
  console.log(ok?'  ✓ her kapanis kendi vergi yilina yazilir (2025: 600, 2026: 400; toplam 1000 TL)':'  ✗ beklenmeyen: '+JSON.stringify(r)); await b.close(); process.exit(ok?0:1);
})();
