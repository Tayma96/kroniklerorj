// Gösterge denetimi: ekranda yazan aylık gelir ve görev ödemesi motorun keseye koyduğudur; lonca iyiliği itibarı düşürmez.
// Kullanım: node scripts/_smoke/gosterge-check.cjs
const assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs"),esbuild=require("esbuild"),mobile=path.resolve(__dirname,"../..");
const kod=esbuild.buildSync({stdin:{contents:'export * from "./lib/game";',resolveDir:mobile,loader:"ts"},bundle:true,write:false,platform:"node",format:"cjs",logLevel:"silent"}).outputFiles[0].text;
const box={exports:{}};new Function("module","exports","require",kod)(box,box.exports,require);
const g=box.exports,asil=Math.random,copy=structuredClone;let grup=0;
const mulberry=a=>()=>{a|=0;a=(a+0x6d2b79f5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};
const kisi=(ek={},enf=1)=>{const s=g.newGame("Deniz","Ocak","kadın");Object.assign(s.player,{age:40,base_age:40,health:100,hunger:100,money:1000,properties:[],...ek});s.world.inflation=enf;return s;};
const gelen=s=>{const n=g.advance(copy(s),1);return n.player.harvestAccum-(s.player.harvestAccum||0);}; // ay kapanışının keseye koyduğu pasif gelir
try{
  Math.random=mulberry(17);
  // Örgüt görevi: ödeme her zaman yazan aralıkta, itibar yazan kadar; aralığın iki ucu da görülür.
  for(const f of g.FACTIONS)for(const enf of [1,1.4])for(const rutbe of [0,35,130]){
    let s=kisi({faction:f.id,faction_standing:{[f.id]:rutbe},perks:rutbe?["guvenli_kervan","lider"]:[]},enf);const o=g.gorevOdulu(s,f.id),gor=new Set();
    for(let i=0;i<120;i++){s.turn=i;const n=g.doFactionTask(s,f.id),para=n.player.money-s.player.money;gor.add(para);assert(para>=o.min&&para<=o.max,`${f.id}: ${para} ∉ ${o.min}–${o.max}`);assert.equal(n.player.faction_standing[f.id]-rutbe,o.itibar);s={...s,rng_state:n.rng_state};}
    assert(gor.has(o.min)&&gor.has(o.max),f.id+" aralık ucu görülmedi");
  }
  grup++;
  // Valilik payı: vergi oranı, meşruiyet ve enflasyon ekrana da işler. Saray maaşı ve yerleşim vergisi aynı kapıdan okunur.
  const sehir=g.LOCATIONS.find(x=>g.placeKind(x)==="şehir"),paylar=[];
  for(const enf of [1,1.5]){
    for(const vergi of [8,15,28]){const s=kisi({governorships:[sehir],govLeg:{[sehir]:70},govTax:{[sehir]:vergi}},enf);s.turn=5;const yazan=g.ayliktaGelen(s,g.valiPayi(s,sehir));assert.equal(gelen(s),yazan,`valilik %${vergi} enf ${enf}`);if(enf===1)paylar.push(yazan);}
    for(let r=0;r<g.COURT_SALARY.length;r++){const s=kisi({courtRank:r,courtFavor:80},enf);s.turn=5;assert.equal(gelen(s),g.ayliktaGelen(s,g.courtSalary(s.player)),"maaş "+r);}
    const y=kisi({reputation:30},enf);y.turn=5;y.settlements=[{name:"Yeni",founded:0,dev:100,tier:"köy",loc:sehir}];assert.equal(gelen(y),g.ayliktaGelen(y,g.settlementIncome(y)),"yerleşim vergisi");
  }
  assert(paylar[0]<paylar[1]&&paylar[1]<paylar[2],"vergi oranı ekrandaki paya işlemiyor");
  grup++;
  // Ekranlar ham sayıyı değil bu işlevleri basar.
  const oku=f=>fs.readFileSync(path.join(mobile,"app/oyun",f),"utf8");
  assert(!/\+\{f\.task\.reward\}|\+\{courtSalary\(/.test(oku("orgutler.tsx")));assert(!/\+\{(crownTribute|settlementIncome)\(/.test(oku("hanedan.tsx")));assert(/valiPayi\(state, name\)/.test(oku("diyar/[name].tsx")));
  grup++;
  // Lonca iyiliği 100'ü aşmış itibarı düşürmez; sipariş sıradan malı götürür, usta işi ancak tek malsa gider.
  assert.deepEqual([g.loncaItibariEkle(40,3),g.loncaItibariEkle(99,3),g.loncaItibariEkle(130,3)],[43,100,130]);
  const siparis=(inv,q)=>{const s=kisi({profession:"demirci",faction:"demirci",faction_standing:{demirci:130},inventory:{kilic:inv},inv_q:{kilic:q}});s.turn=9;s.workshopOrder={recipeId:"x",good:"kilic",city:s.player.location_name,pay:50,acceptedTurn:8};s.player.last_craft={good:"kilic",turn:9,city:s.player.location_name};return g.deliverWorkshopOrder(s).player;};
  const a=siparis(2,{usta_isi:1});assert.equal(a.inventory.kilic,1);assert.equal(a.inv_q.kilic.usta_isi,1);assert.equal(a.faction_standing.demirci,130);
  assert.equal(siparis(2,{usta_isi:1,iyi:1}).inv_q.kilic.usta_isi,1);assert(!siparis(1,{usta_isi:1}).inv_q?.kilic);
  // Aynı kural hediyede de geçerli; satışta "en iyi" mal kusurlu değil sıradandır ve pazarda yazan kademe satılandır.
  const h=kisi({inventory:{kilic:2},inv_q:{kilic:{usta_isi:1}}}),npc=g.npcsOf(h)[0];assert.equal(g.giftTo(h,npc,"kilic").player.inv_q.kilic.usta_isi,1);
  const envanter=(n,q)=>({inventory:{kilic:n},inv_q:{kilic:q}});
  assert.equal(g.bestQualityTier(envanter(3,{kusurlu:1}),"kilic"),"siradan");assert.equal(g.bestQualityTier(envanter(1,{kusurlu:1}),"kilic"),"kusurlu");assert.equal(g.bestQualityTier(envanter(3,{kusurlu:1,iyi:1}),"kilic"),"iyi");
  grup++;
  console.log(`GÖSTERGE: TEMİZ (${grup} küme)`);
}catch(e){console.error(e);process.exitCode=1;}finally{Math.random=asil;}
