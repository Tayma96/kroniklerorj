// Gösterge denetimi: ekranda yazan aylık gelir ve görev ödemesi motorun keseye koyduğudur; lonca iyiliği itibarı düşürmez.
// Kullanım: node scripts/_smoke/gosterge-check.cjs
const assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs"),esbuild=require("esbuild"),mobile=path.resolve(__dirname,"../..");
const kod=esbuild.buildSync({stdin:{contents:'export * from "./lib/game"; export { tFor } from "./lib/i18n"; export { generateDynasties } from "./lib/world";',resolveDir:mobile,loader:"ts"},bundle:true,write:false,platform:"node",format:"cjs",logLevel:"silent"}).outputFiles[0].text;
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
  // Taht, valilik ve saray giderleri gelirle aynı enflasyonu izler; keseden çıkan, ekranın okuduğu cagBedeli'dir. Bir akçe eksikse iş olmaz.
  const odenen=(s,yap,bedel,ad)=>{s.turn=5;s.player.money=bedel;assert.equal(yap(copy(s)).player.money,0,ad+" ödenen ≠ yazan");s.player.money=bedel-1;assert.equal(yap(copy(s)).player.money,bedel-1,ad+" eksik keseyle oldu");};
  for(const enf of [1,1.13,1.4]){
    const hukumdar=(ek={})=>kisi({crowned:true,crownSeat:g.regionOf(sehir),crownAuthority:70,reputation:80,...ek},enf),b=x=>g.cagBedeli(hukumdar(),x);
    for(const f of g.CROWN_DECREES){if(f.gold<0)odenen(hukumdar(),s=>g.issueDecree(s,f.id),-b(f.gold),f.id);else{const s=hukumdar({money:0});s.turn=5;assert.equal(g.issueDecree(s,f.id).player.money,b(f.gold),f.id);}}
    const idd=()=>{const s=hukumdar();s.pretender={houseId:g.generateDynasties(s.seed)[0].id,strength:60};return s;};
    odenen(idd(),g.suppressPretender,b(g.PRETENDER_SUPPRESS_COST),"bastırma");odenen(idd(),g.reconcilePretender,b(g.PRETENDER_RECONCILE_COST),"uzlaşma");
    const yer=g.appointableCities(hukumdar())[0];odenen(hukumdar(),s=>g.appointGovernor(s,yer),b(g.APPOINT_FEE),"atama");
    odenen(kisi({courtRank:1,courtFavor:50},enf),g.curryFavor,b(g.COURT_FAVOR_GIFT_COST),"pîşkeş");
    const vali=()=>kisi({governorships:[sehir],govLeg:{[sehir]:60},govTreasury:{[sehir]:500}},enf);
    odenen(vali(),s=>g.shoreUpLegitimacy(s,sehir),b(g.GOV_SHORE_COST),"meşruiyet");
    for(const e of g.GOV_EDICTS)if(e.costMoney)odenen(vali(),s=>g.issueEdict(s,sehir,e.id),b(e.costMoney),e.id);
    for(const w of g.GOV_WORKS)odenen(vali(),s=>g.fundWork(s,sehir,w.id),b(w.costMoney),w.id);
    for(const id of g.DIVAN_IDS){const s=hukumdar();s.divan={id,turn:5};const bedel=g.divanBedeli(s);if(bedel)odenen(s,x=>g.resolveDivan(x,0),bedel,"divan "+id);
      for(const dil of ["tr","en","es","pt","ar","ru"])assert.equal(/%1/.test(g.tFor(dil,`divan.${id}.c0`)),bedel>0,`divan ${id} ${dil}: düğmede bedel`);}
    assert.equal(g.throneRequirements(hukumdar()).find(x=>x.key==="gold").need,b(g.THRONE_COST));
  }
  grup++;
  // Yazan başarı şansı gerçek zarın şansıdır (haraç ve iddiacıyı bastırma): 1500'er deneme, ±4 puan.
  {const t=()=>{const s=kisi({crowned:true,crownSeat:g.regionOf(sehir),crownAuthority:55,money:9999});s.turn=5;return s;},h=t(),hedef=g.campaignTargets(h).find(x=>g.canDemandTribute(h,x.id)).id,i=t();i.pretender={houseId:g.generateDynasties(i.seed)[0].id,strength:90};let a=0,c=0;const N=1500;
    for(let n=0;n<N;n++){const zar=(n*2654435761)>>>0;if(g.demandTribute({...copy(h),rng_state:zar},hedef).success)a++;if(g.suppressPretender({...copy(i),rng_state:zar}).player.crownAuthority>=55)c++;}
    assert(Math.abs(a/N-g.haracSansi(h,hedef))<.04,`haraç ${a/N} / ${g.haracSansi(h,hedef)}`);assert(Math.abs(c/N-g.iddiaciBastirmaSansi(i))<.04,`bastırma ${c/N} / ${g.iddiaciBastirmaSansi(i)}`);}
  grup++;
  // Siparişte iyi mal ×1,2, usta işi ×1,5 öder; yazan ödenir. Her kademede pazar satışından ucuzdur: sipariş çiftlik olmaz.
  for(const [q,k] of [[{},"siradan"],[{iyi:1},"iyi"],[{usta_isi:1},"usta_isi"],[{kusurlu:1},"kusurlu"]]){const p=siparis(1,q),beklenen=g.siparisTeslimi({inventory:{kilic:1},inv_q:{kilic:q}},{good:"kilic",pay:50});assert.equal(beklenen.kademe,k);assert.equal(p.money-1000,beklenen.ucret,k);assert(.85*g.SIPARIS_KALITE[k]<=g.QUALITY_MULT[k]||k==="kusurlu",k+" siparişi pazarı geçiyor");}
  grup++;
  // Mülk tahmini hazinedarın payını sayar (gelire, gidere değil); vâris taçla birlikte hazinedarı da yitirir. Ocak kesesi enflasyonu izler.
  {const m=h=>{const s=kisi({crowned:true,properties:[{type:"bag",loc:sehir,cond:100,level:1}]});s.court=h?{hazinedar:"Ali"}:null;return s;},f=g.propAylikTahmin(m(1),m(1).player.properties[0])-g.propAylikTahmin(m(0),m(0).player.properties[0]),brut=g.propAylikTahmin(m(0),m(0).player.properties[0])+3;assert(Math.abs(f-brut*.08)<=1,"hazinedar payı "+f);assert.equal(g.mirasOnizleme(m(1)).net,g.mirasOnizleme(m(0)).net);
    const kese=enf=>{const s=kisi({faction:"tuccar",faction_standing:{tuccar:99}},enf);s.rng_state=77;return g.useFactionPower(s,"kese").player.money-1000;};assert(kese(1)>=25&&Math.abs(kese(2)-2*kese(1))<=1,"ocak kesesi");}
  grup++;
  console.log(`GÖSTERGE: TEMİZ (${grup} küme)`);
}catch(e){console.error(e);process.exitCode=1;}finally{Math.random=asil;}
