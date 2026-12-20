// node sheet.js out.png maxH img1 img2 ... -> yan yana birlestirilmis goruntu
const { chromium } = require('playwright');
const fs=require('fs'), path=require('path');
const [out, maxH, ...imgs] = process.argv.slice(2);
(async()=>{
  const b = await chromium.launch({ executablePath:process.env.CHROME || undefined });
  const p = await b.newPage({ viewport:{ width: 440*imgs.length, height: +maxH } });
  const html = '<body style="margin:0;background:#777;display:flex;gap:10px;align-items:flex-start">' +
    imgs.map(f=>'<div style="width:430px;height:'+maxH+'px;overflow:hidden"><img style="width:430px" src="data:image/png;base64,'+fs.readFileSync(f).toString('base64')+'"></div>').join('') + '</body>';
  await p.setContent(html); await p.waitForTimeout(300);
  await p.screenshot({ path: out }); await b.close();
})();
