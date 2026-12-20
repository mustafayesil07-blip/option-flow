// Eski (8898) ve yeni (8899) surumde, ayni veri + sabit saatle X kartini cizer;
// varsayilan mod (liste = metrikler, tek gorsel) PIKSEL olarak ayni olmali.
const { chromium } = require('playwright');
const crypto=require('crypto');
const EXE=process.env.CHROME || undefined;
const seedTrades = require(__dirname + '/xr-seed.js');
const combos = [
  ['2026-09-01','2026-09-30','closed','opened',null,true],
  ['2026-09-01','2026-09-30','all','either',null,true],
  ['2026-09-01','2026-11-24','closed','closed',null,false],
  ['2026-08-01','2026-11-24','open','opened',null,true],
  ['2026-09-01','2026-09-30','all','opened',['CSP','PCS'],true],
  ['2026-10-01','2026-10-31','closed','opened',null,true],
];
async function shots(port){
  const b = await chromium.launch({ executablePath:EXE });
  const ctx = await b.newContext({serviceWorkers:'block', viewport:{width:430,height:1000}});
  await ctx.addInitScript(()=>{ const T=new Date('2026-11-24T12:00:00').getTime(); const D=Date; class FD extends D{ constructor(...a){ super(...(a.length?a:[T])); } static now(){ return T; } } window.Date=FD; });
  await ctx.route('**/*', r=> r.request().url().startsWith('http://127.0.0.1') ? r.continue() : r.abort());
  const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.dismiss());
  await p.goto('http://127.0.0.1:'+port+'/option-flow/index.html',{waitUntil:'domcontentloaded'}); await p.waitForTimeout(1200);
  await p.evaluate(()=>selectProfile('mustafa')); await p.waitForTimeout(800);
  await p.evaluate(list=>{ Object.keys(tradesData).forEach(m=>tradesData[m]=[]); list.forEach(t=>{ (tradesData[t.month]=tradesData[t.month]||[]).push(t); }); leapsData=[]; saveData(); }, seedTrades);
  const out=[];
  for(const c of combos){
    out.push(await p.evaluate(([f,t,st,b,ty,cap])=>{ _xrFrom=f; _xrTo=t; _xrStatus=st; _xrBasis=b; _xrTypes=ty; _xrShowCapital=cap;
      const cv=_drawXCard(_xrData(),2); return { url:cv.toDataURL('image/png'), h:cv.height, tweet:buildXTweet() }; }, c));
  }
  await b.close(); return { out, errs };
}
(async()=>{
  const [o,n]=[await shots(8898), await shots(8899)];
  let diff=0;
  o.out.forEach((x,i)=>{ const y=n.out[i]; const h1=crypto.createHash('md5').update(x.url).digest('hex'), h2=crypto.createHash('md5').update(y.url).digest('hex');
    const same=h1===h2 && x.tweet===y.tweet; if(!same) diff++;
    console.log((same?'  ✓':'  ✗')+' combo '+i+' h='+x.h+'/'+y.h+(x.tweet===y.tweet?'':' TWEET DIFF'));
    if(!same && process.env.DUMP){ require('fs').writeFileSync(process.env.DUMP+'/g'+i+'-old.png', Buffer.from(x.url.split(',')[1],'base64')); require('fs').writeFileSync(process.env.DUMP+'/g'+i+'-new.png', Buffer.from(y.url.split(',')[1],'base64')); }
  });
  console.log('errs', JSON.stringify(o.errs), JSON.stringify(n.errs));
  console.log(diff ? diff+' FARK' : 'GOLDEN: 0 fark'); process.exit(diff?1:0);
})();
