// Spec 15 kohort senaryolari (SEED'e eklenir). Saat: 2026-06-15.
const B = { q:1, teminat:10000, expiry:'2026-07-17', subOwner:'Mustafa' };
const T=(id,tk,type,strike,o,c,pnl,prem,m,x)=>Object.assign({},B,{id,ticker:tk,type,strike,opened:o,closed:c,pnl,premium:prem,openPremium:prem,price:prem/100,closePremium:c?Math.max(0,prem-(pnl||0)):null,month:m},x||{});
module.exports = [
  T('c1','AAA','CSP','100','2026-04-03','2026-04-20',150,200,'Nisan'),                  // Nisan ac/kapa
  T('c2','BBB','CSP','90','2026-04-08','2026-05-12',-80,180,'Nisan'),                   // Nisan ac, Mayis kapa
  T('c3','CCC','PCS','50/45','2026-04-10','2026-06-05',110,160,'Nisan',{teminat:500}),  // Nisan ac, Haziran kapa
  T('c4','DDD','CSP','70','2026-04-22',null,null,250,'Nisan'),                           // Nisan ac, acik
  T('c5','EEE','CSP','60','2026-03-25','2026-04-15',90,140,'Mart'),                      // Mart ac, Nisan kapa
  T('c6','FFF','CC','40','2026-05-04','2026-05-28',60,90,'Mayis'),                       // Mayis ac/kapa
  T('c7','GGG','CSP','80','2026-04-14','2026-05-20',210,300,'Nisan',{q:3, partialCloses:[{date:'2026-04-30',qty:1,closePremium:30,closeCommission:0},{date:'2026-05-20',qty:2,closePremium:60,closeCommission:0}]}),
  T('c8','HHH','PCS','30/25','2026-05-18',null,null,120,'Mayis',{teminat:500}),
  T('c9','III','CCS','200/205','2026-06-02',null,null,140,'Haziran',{teminat:500}),
];
