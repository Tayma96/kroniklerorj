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
  // Fırsat: kasabanın yetişkin işi çocuğa sunulmaz; her ay en az bir çocuk işi vardır.
  for(let t=0;t<400;t++){const s=yasinda(7+t%6);s.turn=t;const l=g.opportunitiesFor(s).map(o=>o.key);assert(l.length);for(const k of ["yetime_kanat","haber_gotur","hesap_tut"])assert(!l.includes(k),k);}
  grup++;
  // Kan davası 16'dan önce başlamaz; çocuk vârise kalan dava silinmez, büyüyene dek işlemez.
  const dava=(yas,feud)=>{let s=yasinda(yas);for(let i=0;i<4;i++)s=g.advance(s,1);const h=s.rivals[0];s.rivals.forEach(x=>{x.tutum=-90;});s.feud=feud?{houseId:h.id,nameIdx:h.nameIdx,stage:3,heat:70}:undefined;for(let i=0;i<30&&!s.player.dead;i++){s.rivals.forEach(x=>{x.tutum=-90;});s.player.hunger=100;s=g.advance(s,1);}return s;};
  assert(!dava(8,false).feud);const kalan=dava(8,true);assert.equal(kalan.feud.heat,70);assert(!kalan.history.some(v=>/^evj\.feud/.test(v.k||"")));
  let basladi=0;for(let i=0;i<6;i++)if(dava(20,false).history.some(v=>/^evj\.feud\.start/.test(v.k||"")))basladi++;assert(basladi>0);
  grup++;
  // GRUP
  console.log("ÇOCUKLUK: TEMİZ · "+grup+" küme");
}finally{Math.random=asil;}
