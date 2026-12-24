// Çocukluk denetimi: 7–12 yaşındaki oyuncuya (ve çocuk vârise) yetişkin metni/olayı düşmez; bekleyen iz ve tohum silinmez.
// Kullanım: node scripts/_smoke/cocukluk-check.cjs
const assert=require("node:assert/strict"),path=require("node:path"),esbuild=require("esbuild"),copy=structuredClone;
const kod=esbuild.buildSync({stdin:{contents:'export * as g from "./lib/game";export * as e from "./lib/events";export * as ms from "./lib/month-scene";export {renderEvt,tFor} from "./lib/i18n";',resolveDir:path.resolve(__dirname,"../.."),loader:"ts"},bundle:true,platform:"node",format:"cjs",write:false,logLevel:"error"}).outputFiles[0].text;
const box={exports:{}};new Function("module","exports","require",kod)(box,box.exports,require);
const {g,e,ms,renderEvt,tFor}=box.exports,asil=Math.random;let grup=0;
const mulberry=a=>()=>{a|=0;a=(a+0x6d2b79f5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};
const yasinda=(yas,ek={})=>{const s=g.newGame("Deniz","Ocak","kadın");Object.assign(s.player,{age:yas,base_age:yas,health:100,hunger:100,...ek});return s;};
try{
  Math.random=mulberry(41);
  // Yankı: kendi izi 13'ten, ata izi 12'den önce dönmez; beklerken silinmez, sonra döner.
  const iz=(n,ek={})=>({n,k:"dil:cocukluk_kus:0",t:-20,et:"durust",...ek}),yanki=(yas,x)=>{const s=yasinda(yas);s.turn=0;s.hafiza=[x];for(let i=0;i<60;i++)g.yankiTick(s);return s;};
  for(const [yas,x,doner] of [[7,iz(1),0],[12,iz(1),0],[13,iz(1),1],[11,iz(2,{ata:"Ata"}),0],[12,iz(2,{ata:"Ata"}),1]]){const s=yanki(yas,x);assert.equal(s.hafiza.length,1);assert.equal(!!s.hafiza[0].ref,!!doner,yas+" yaş");assert.equal(s.history.some(v=>v.type==="yanki"),!!doner);}
  grup++;
  // "Çocukken… Yıllar sonra" tohumu: 18'den önce vadesi dolsa da biçilmez, kaybolmaz; 18'de gelir.
  for(const kaynak of ["kese_goren","durust_cocuk"]){
    const ek=yas=>{const s=yasinda(yas);s.seeds=[{id:"t",kaynak,ekim:-200,hmin:24,hmax:120,agirlik:"kucuk",nesil:false,etki:{reputation:1}}];return g.advance(s,1);};
    const genc=ek(10);assert(genc.seeds.some(t=>t.kaynak===kaynak));assert(!genc.history.some(v=>v.k==="seed."+kaynak));assert(ek(18).history.some(v=>v.k==="seed."+kaynak));
  }
  grup++;
  // Atadan kalan büyük tohum (ip ya da ip olmadan) çocuk vârisi beklemeye alır; 13'ünde "atandan kalan hesap" satırıyla döner.
  for(const ip of [undefined,{ima:"ip.seed.savundugun_cocuk.ima",vade:[240,300]}]){
    const kos=yas=>{let s=yasinda(yas,{generation:2});s.seeds=[{id:"a",kaynak:"savundugun_cocuk",ekim:-400,hmin:240,hmax:360,agirlik:"buyuk",nesil:true,etki:{reputation:8},...(ip?{ip}:{})}];for(let i=0;i<12;i++)s=g.advance(s,1);return s;};
    const c=kos(9);assert(c.seeds.some(t=>t.id==="a"));assert(!c.history.some(v=>/savundugun_cocuk/.test(v.k||"")));assert(!g.acikHesaplar(c).some(x=>x.k==="ah.ip"));
    const b=kos(14),i=b.history.findIndex(v=>/^seed\.savundugun_cocuk/.test(v.k||""));assert(i>0,"13 sonrası dönmedi");assert.equal(b.history[i-1].k,"seed.atadan");assert(b.player.reputation>0);
  }
  grup++;
  // Fırsat: kasabanın yetişkin işi çocuğa sunulmaz; her ay en az bir çocuk işi vardır.
  for(let t=0;t<400;t++){const s=yasinda(7+t%6);s.turn=t;const l=g.opportunitiesFor(s).map(o=>o.key);assert(l.length);for(const k of ["yetime_kanat","haber_gotur","hesap_tut"])assert(!l.includes(k),k);}
  for(let t=0;t<40;t++){const c=yasinda(12),b=yasinda(20);c.turn=b.turn=t;const tam=Object.fromEntries([1,2].flatMap(k=>Array.from({length:60},(_,i)=>g.opportunitiesFor({...b,player:{...b.player,generation:k},turn:i})).flat()).map(o=>[o.key,o.reward]));/* iki kuşağın destesi birlikte bütün işleri kapsar */for(const o of g.opportunitiesFor(c))assert.equal(o.reward,Math.round(tam[o.key]*g.COCUK_GUNDELIK));}
  grup++;
  // Kan davası 16'dan önce başlamaz; çocuk vârise kalan dava silinmez, büyüyene dek işlemez.
  const dava=(yas,feud)=>{let s=yasinda(yas);for(let i=0;i<4;i++)s=g.advance(s,1);const h=s.rivals[0];s.rivals.forEach(x=>{x.tutum=-90;});s.feud=feud?{houseId:h.id,nameIdx:h.nameIdx,stage:3,heat:70}:undefined;for(let i=0;i<30&&!s.player.dead;i++){s.rivals.forEach(x=>{x.tutum=-90;});s.player.hunger=100;s=g.advance(s,1);}return s;};
  assert(!dava(8,false).feud);const kalan=dava(8,true);assert.equal(kalan.feud.heat,70);assert(!kalan.history.some(v=>/^evj\.feud/.test(v.k||"")));
  let basladi=0;for(let i=0;i<6;i++)if(dava(20,false).history.some(v=>/^evj\.feud\.start/.test(v.k||"")))basladi++;assert(basladi>0);
  grup++;
  // Kart grubu: benzer kartlardan (kuş, kese) bir çocuklukta en çok biri; aynı kart 6 aydan önce yinelenmez; 13'ten sonra kural işlemez.
  const GRUPLAR=[["cocuk_kus","cocukluk_kus","cocuk_kus_kuscu"],["kese","cocuk_kese","cocukluk_kese"]];
  for(let h=0;h<12;h++){Math.random=mulberry(900+h);let s=ms.ilkAySahnesi(g.newGame("Can","Ocak",h%2?"erkek":"kadın"));const gor={};let ay=0;
    while(s.player.age<13&&!s.player.dead&&ay++<90){for(let i=0,m;i<4&&(m=ms.pendingMonthScene(s));i++){let x=s;
        if(m.dilemma){const id=m.dilemma.id;if(!/^fest_/.test(id)&&gor[id]!=null)assert(s.turn-gor[id]>=6,id+" "+(s.turn-gor[id])+" ay sonra yinelendi");gor[id]=s.turn;x=ms.chooseMonthDilemma(s,m.id,Math.floor(Math.random()*m.dilemma.choices.length));}
        else if(m.opp){x=ms.progressMonthOpportunity(s,m.id,"play");x=ms.progressMonthOpportunity(x,m.id,"result",true);x=ms.resolveMonthOpportunity(x,m.id);}
        else if(m.mek)x=ms.chooseMonthMektep(s,m.id,0);
        if(x===s)break;s=x;}
      if(s.micro)s=g.resolveMicro(s,0);s.player.hunger=100;s=ms.advanceWithMonthScene(s,1);}
    for(const l of GRUPLAR)assert(l.filter(id=>gor[id]!=null).length<=1,l+" → "+l.filter(id=>gor[id]!=null));}
  const buyuk=yasinda(20);buyuk.hafiza=[iz(1,{k:"dil:cocukluk_kese:0"})];let keseGeldi=false;for(let i=0;i<4000&&!keseGeldi;i++)keseGeldi=e.pickDilemma(buyuk)?.id==="kese";assert(keseGeldi);
  const torunVaris=yasinda(8);torunVaris.hafiza=[iz(1,{k:"dil:cocuk_kus:0",ata:"Ata"})];let kusGeldi=false;for(let i=0;i<4000&&!kusGeldi;i++)kusGeldi=/kus/.test(e.pickDilemma(torunVaris)?.id||"");assert(kusGeldi,"atanın kartı çocuk vârisin destesini kapatmaz");
  grup++;
  // "Kimse görmedi" diyen kartın kötü seçimi tanık yazmaz; iyi seçimin anısı kalır.
  for(const [id,yas] of [["cocukluk_kese",9],["bulunan_kese",25]]){const d=e.DILEMMAS.find(x=>x.id===id);let iyiAni=0;
    d.choices.forEach((c,i)=>{for(let t=0;t<8;t++){const s=yasinda(yas);s.turn=t;const r=g.applyDilemma(s,c.delta,c.result,id+":"+i),ani=r.history.filter(v=>/^ikilem\.kisi/.test(v.k||""));if(c.delta.honor<0)assert.equal(ani.length,0);else iyiAni+=ani.length;}});assert(iyiAni>0);}
  grup++;
  // "Bu huyunu biliyorlar" satırı yalnız aynı yöndeki izler zıtlarından fazlaysa düşer.
  const huy=(durust,hile)=>{let n=0;for(let t=0;t<30;t++){const s=yasinda(20);s.turn=20;s.hafiza=[...Array(durust).fill("durust"),...Array(hile).fill("hile")].map((et,i)=>iz(i+1,{et,ref:1}));s.hafiza_seq=20;if(g.applyDilemma(s,{honor:5},"","cocuk_yalan:0").history.some(v=>v.k==="yanki.tutarli.durust"))n++;}return n;};
  assert(huy(3,0)>0);assert(huy(3,2)>0);assert.equal(huy(2,2),0);assert.equal(huy(2,5),0);assert.equal(huy(1,0),0);
  grup++;
  // Cevapsız usta kapısı kimseyi aç bırakmaz: ay geçer, iki ay sonra ırgatlık başlar, kapı açık kalır; düzen kapalı ve eski kayıtta da.
  for(let i=0;i<9;i++){Math.random=mulberry(9000+i*7919);let s=ms.onUcundenBasla(g.newGame("Gec","Deneme",i%2?"kadın":"erkek")),n=0;assert(g.ustaKapisiAcik(s));if(i%3===1)s=g.duzenAyarla(s,{kapali:true});
    if(i%3===2){delete s.player.usta_kapisi.ac;s=g.migrate(copy(s));}
    while(!s.player.dead&&s.player.age<16&&n++<40){const m=ms.pendingMonthScene(s);if(m&&m.mek?.id!=="usta")s={...s,monthScene:{...m,done:true}};s={...s,npcTeklif:undefined,hesap:undefined,micro:null};const t=s.turn;s=ms.advanceWithMonthScene(s,1);assert.equal(s.turn,t+1,"kapı ayı kilitledi");if(n===3){assert(g.irgatMi(s));assert(g.ustaKapisiAcik(s));}}
    assert(!s.history.some(v=>v.k==="evj.dieStarve"),"cevapsız kapıda açlık");}
  grup++;
  console.log("ÇOCUKLUK: TEMİZ · "+grup+" küme");
}finally{Math.random=asil;}
