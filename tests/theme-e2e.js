const { chromium } = require('playwright');
const EXTRA = require(__dirname + '/cohort-seed.js');
const port = process.argv[2] || '8899';
let pass=0, fail=0;
const chk=(n,g,w)=>{ const ok=JSON.stringify(g)===JSON.stringify(w); ok?pass++:fail++; console.log('  '+(ok?'✓':'✗')+' '+n+(ok?'':': '+JSON.stringify(g)+'  (beklenen '+JSON.stringify(w)+')')); };
const SCREENS = ['dashboard','positions','trades','statistics','risk','reports','leaps','vergi','settings'];
// Gorunur metin ogelerinde kontrast < 3:1 olanlar (gercek arka plan zinciri ile)
const AUDIT = (sel)=>{
  const parse=c=>{ const m=c.match(/rgba?\(([^)]+)\)/); if(!m) return null; const p=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1}; };
  const lum=c=>{ const f=v=>{ v/=255; return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4); }; return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b); };
  const blend=(top,bot)=>({ r:top.r*top.a+bot.r*(1-top.a), g:top.g*top.a+bot.g*(1-top.a), b:top.b*top.a+bot.b*(1-top.a), a:1 });
  const bgOf=el=>{ const stack=[]; let e=el; while(e && e.nodeType===1){ const cs=getComputedStyle(e); const c=parse(cs.backgroundColor); if(c && c.a>0) stack.push(c); if(cs.backgroundImage && cs.backgroundImage!=='none' && !stack.length) return null; e=e.parentElement; }
    let base=parse(getComputedStyle(document.body).backgroundColor)||{r:255,g:255,b:255,a:1}; if(base.a<1) base={...base,a:1};
    for(let i=stack.length-1;i>=0;i--) base=blend(stack[i],base); return base; };
  const bad=[]; let n=0;
  const root=document.querySelector(sel||'.screen.active'); if(!root) return { n:0, bad:['ROOT YOK '+sel] };
  root.querySelectorAll('*').forEach(el=>{
    if(!el.childNodes.length || ![...el.childNodes].some(c=>c.nodeType===3 && c.nodeValue.trim())) return; if(/^[›‹•·▾▸×—–●○-]$/.test(el.textContent.trim())) return;
    const r=el.getBoundingClientRect(); if(!r.width||!r.height) return;
    const cs=getComputedStyle(el); if(cs.visibility==='hidden' || +cs.opacity===0) return;
    let op=1, e=el; while(e && e.nodeType===1){ op*=+getComputedStyle(e).opacity; e=e.parentElement; }
    if(op<0.6) return;   // bilincli soluk (disabled vb.)
    const fg=parse(cs.color), bg=bgOf(el); if(!fg||!bg) return;
    const f=fg.a<1?blend(fg,bg):fg; const L1=lum(f), L2=lum(bg); const cr=(Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05);
    n++; if(cr<3) bad.push(cr.toFixed(2)+' '+el.tagName+' "'+el.textContent.trim().slice(0,30)+'" '+cs.color+' on rgb('+[bg.r,bg.g,bg.b].map(Math.round)+')');
  });
  return { n, bad };
};
(async()=>{
  const b = await chromium.launch({ executablePath:process.env.CHROME || undefined });
  const mk = async (scheme, pref)=>{ const ctx = await b.newContext({serviceWorkers:'block', viewport:{width:430,height:932}, colorScheme:scheme});
    await ctx.addInitScript(pref=>{ const T=new Date('2026-06-15T12:00:00').getTime(); const D=Date; class FD extends D{ constructor(...a){ super(...(a.length?a:[T])); } static now(){ return T; } } window.Date=FD;
      try { if(pref) localStorage.setItem('optflow_theme_pref', pref); } catch(e){} }, pref);
    await ctx.route('**/*', r=> r.request().url().startsWith('http://127.0.0.1') ? r.continue() : r.abort());
    const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.dismiss());
    await p.goto('http://127.0.0.1:'+port+'/option-flow/index.html',{waitUntil:'domcontentloaded'}); await p.waitForTimeout(1200);
    await p.evaluate(()=>selectProfile('mustafa')); await p.waitForTimeout(700);
    await p.evaluate(extra=>{ if(!_storedTradesFlat(tradesData).some(t=>t.id==='c1')){ extra.forEach(t=>{ (tradesData[t.month]=tradesData[t.month]||[]).push(t); }); saveData(); } }, EXTRA);
    return { ctx, p, errs }; };
  const st = p=>p.evaluate(()=>({ attr:document.documentElement.getAttribute('data-theme'), bg:getComputedStyle(document.body).backgroundColor,
    meta:document.querySelector('meta[name="theme-color"]').content, pref:ofThemePref(), dark:ofIsDark() }));

  if(process.argv[3] !== 'audit-only'){
  console.log('\n== 1. Sistem tercihi (varsayilan) ==');
  let { ctx, p, errs } = await mk('dark', null);
  chk('OS koyu -> koyu, data-theme yok', await st(p), { attr:null, bg:'rgb(10, 11, 10)', meta:'#0A0B0A', pref:'system', dark:true });
  await ctx.close();
  ({ ctx, p, errs } = await mk('light', null));
  chk('OS acik -> acik', await st(p), { attr:null, bg:'rgb(245, 245, 247)', meta:'#F5F5F7', pref:'system', dark:false });

  console.log('\n== 2. Elle secim, kalicilik, grafikler ==');
  const ch0 = await p.evaluate(()=>Chart.defaults.color);
  await p.evaluate(()=>setThemePref('dark'));
  chk('Koyu secildi', await st(p), { attr:'dark', bg:'rgb(10, 11, 10)', meta:'#0A0B0A', pref:'dark', dark:true });
  chk('grafik varsayilan rengi degisti', [ch0, await p.evaluate(()=>Chart.defaults.color)], ['#6E6E73', '#8E9491']);
  chk('kenar cubugu/More dugmesi isaretli', await p.evaluate(()=>[...document.querySelectorAll('[data-theme-opt="dark"]')].every(b=>b.classList.contains('on'))), true);
  await p.reload({waitUntil:'domcontentloaded'}); await p.waitForTimeout(900);
  chk('yeniden yukleme sonrasi koyu kalir (OS acik olsa da)', (await st(p)).attr, 'dark');
  await p.evaluate(()=>setThemePref('light'));
  await ctx.close();
  ({ ctx, p, errs } = await mk('dark', 'light'));
  chk('Acik secimi OS koyuyu ezer', await st(p), { attr:'light', bg:'rgb(245, 245, 247)', meta:'#F5F5F7', pref:'light', dark:false });
  await p.evaluate(()=>setThemePref('system'));
  chk('Sisteme don -> OS koyu', await st(p), { attr:null, bg:'rgb(10, 11, 10)', meta:'#0A0B0A', pref:'system', dark:true });
  chk('JS hatasi yok', errs, []);
  await ctx.close();
  }

  console.log('\n== 3. Kontrast denetimi (her ekran, < 3:1) ==');
  for(const scheme of ['light','dark']){
    const { ctx, p } = await mk(scheme, scheme);
    let tot=0, badAll=[];
    for(const s of SCREENS){ await p.evaluate(s=>switchScreen(s), s); await p.waitForTimeout(350); const r=await p.evaluate(AUDIT); tot+=r.n; r.bad.forEach(x=>badAll.push(s+': '+x)); }
    console.log('   '+scheme+': '+tot+' metin ogesi, '+badAll.length+' dusuk kontrast');
    badAll.slice(0,25).forEach(x=>console.log('     · '+x));
    if(process.argv[3] !== 'audit-only') chk(scheme+': dusuk kontrastli metin yok', badAll.length, 0);
    await ctx.close();
  }
  console.log('\n== 4. Kontrast: pencereler (koyu + acik) ==');
  const OV = [
    ['More', ()=>ofOpenMore(), '#ofMore'],
    ['Yeni islem', ()=>{ ofCloseMore(); showAddTrade(); document.body.lastElementChild.id='_addT'; }, '#_addT'],
    ['Islem detayi', ()=>{ document.querySelectorAll('.overlay').forEach(o=>o.remove()); const t=_storedTradesFlat(tradesData).find(x=>x.id==='c4'); openTradeDetail(t.id, t.month); }, '.overlay .modal-sheet'],
    ['X raporu', ()=>{ document.querySelectorAll('.overlay').forEach(o=>o.remove()); showXReport(); }, '#xr-modal'],
    ['Ekran goruntusu', ()=>{ document.getElementById('xr-modal').remove(); showScreenshotImport(); }, '#shot-modal'],
    ['Aile', ()=>{ const m=document.getElementById('shot-modal'); if(m) m.remove(); showAileDashboard(); }, '#aile-modal'],
    ['Takvim', ()=>{ document.getElementById('aile-modal').style.display='none'; showExpiryCalendar(); }, '.overlay .modal-sheet'],
    ['Profil', ()=>{ document.querySelectorAll('.overlay').forEach(o=>o.remove()); showProfileScreen(); }, '#profile-screen'],
    ['Tanilama', ()=>{ document.getElementById('profile-screen').style.display='none'; showDiagnostics(); }, '#_diagOverlay'],
    ['Pozisyon detayi', ()=>{ const d=document.getElementById('_diagOverlay'); if(d) d.remove(); const t=_storedTradesFlat(tradesData).find(x=>x.id==='c4'); openPositionDetail(t.id); }, '.pd-root'],
  ];
  for(const scheme of ['dark','light']){
    const { ctx, p } = await mk(scheme, scheme);
    let badAll=[], tot=0;
    for(const [n, fn, sel] of OV){ try { await p.evaluate(fn); } catch(e){ badAll.push(n+' ERR '+e.message.slice(0,80)); continue; } await p.waitForTimeout(450);
      const r = await p.evaluate(AUDIT, sel); tot+=r.n; r.bad.forEach(x=>badAll.push(n+': '+x)); }
    console.log('   '+scheme+': '+tot+' metin ogesi, '+badAll.length+' dusuk kontrast');
    badAll.slice(0,30).forEach(x=>console.log('     · '+x));
    if(process.argv[3] !== 'audit-only') chk(scheme+' pencereler: dusuk kontrastli metin yok', badAll.length, 0);
    await ctx.close();
  }
  console.log('\n'+pass+' gecti, '+fail+' kaldi'); await b.close(); process.exit(fail?1:0);
})();
