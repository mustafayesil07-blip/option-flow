const base = { q:1, teminat:20000, expiry:'2026-12-18', openPremium:300, premium:300, subOwner:'Mustafa' };
const T=(id,tk,type,strike,o,c,pnl,m,x)=>Object.assign({},base,{id,ticker:tk,type,strike,opened:o,closed:c,pnl,closePremium:c?100:null,month:m},x||{});
module.exports = [
  T('a1','AAPL','CSP','200','2026-08-20','2026-09-10',120,'Agustos'),
  T('a2','MSFT','PCS','400/395','2026-08-25',null,null,'Agustos',{teminat:500}),
  T('s1','TSLA','CSP','220','2026-09-02','2026-09-20',210,'Eylul'),
  T('s2','NVDA','PCS','110/105','2026-09-05','2026-10-03',95,'Eylul',{teminat:500}),
  T('s3','AMD','CCS','170/175','2026-09-08','2026-09-28',-60,'Eylul',{teminat:500}),
  T('s4','META','CSP','550','2026-09-12',null,null,'Eylul',{delta:-0.22,ivr:41}),
  T('s5','AMZN','IC','180/185/210/215','2026-09-15','2026-10-15',140,'Eylul',{teminat:500}),
  T('s6','GOOG','CC','170','2026-09-18','2026-10-01',80,'Eylul'),
  T('o1','SPY','PCS','560/555','2026-10-02',null,null,'Ekim',{teminat:500}),
  T('o2','QQQ','CSP','470','2026-10-06','2026-10-30',150,'Ekim'),
  T('o3','IWM','CDS','220/225','2026-10-10','2026-11-05',-45,'Ekim'),
  T('n1','PLTR','CSP','40','2026-11-03',null,null,'Kasim'),
];
