const fs=require("fs"),vm=require("vm"); for(const name of ["i18n","engine","ships","fleets","squadrons","reference","roster-share","roster-report"])vm.runInThisContext(fs.readFileSync("docs/"+name+".js","utf8"),{filename:name});
I18n.select("en");
const assert=require("node:assert/strict");
const test=require("node:test");
const find=(a,id,m)=>Fleet.fleets[a].find(f=>f.id===id&&(!m||m===f.mode));
function build(a,items,budget=750){
 const raw=Roster.create(a,"Battlefleet · тест",budget);
 for(const spec of items){
  const [id,mode,opts={}]=typeof spec==="string"?[spec]:spec;
  const f=find(a,id,mode);assert.ok(f,[a,id,mode].join("/"));
  const item=Roster.add(raw,f.section,f);
  for(const [name,n] of Object.entries(opts)){
   const choice=item.choices.find(v=>v[0]===name);
   assert.ok(choice,name);choice[1]=n;
  }
 }
 return Roster.decode(raw);
}
const warnings=r=>Roster.problems(r).join("\n");
const quota=(r,code="C")=>Fleet.quotas(r).find(v=>v.code===code);
test("BBGM 45 · native cruisers unlock one shared slot",()=>{
 const native=[["Lunar","native",{"Fleet Admiral (Ld 8)":1}],"Dictator","Gothic"];
 for(const id of ["Vengeance","Armageddon"]){
  const r=build("gothic",[...native,id],1000);
  assert.equal(r.total,id==="Vengeance"?860:875);
  assert.equal(warnings(r),"");
  assert.equal(quota(r).free,0);
 }
 const illegal=build("gothic",[...native,"Vengeance","Armageddon"],1250);
 assert.match(warnings(illegal),/p\. 45/);
 assert.match(warnings(illegal),/Grand Cruisers/);
 assert.equal(quota(illegal).support,3);
});
test("BBGM 45 · no transitive, foreign or mismatched reserves",()=>{
 for(const id of ["Strike","Barge","Hunter","Repulsive","Furious","Governor","Goliath"])assert.ok(!find("gothic",id,"reserve"),id);
 assert.equal(find("armageddon","Strike").mode,"native");
 assert.ok(!find("armageddon","Invincible"));
 assert.equal(find("obscurus","Repulsive").mode,"borrow");
 assert.equal(find("obscurus","Repulsive").options.some(o=>o.name==="Additional shield"),false);
 const r=build("gothic",["Cobra","Sword","Sword","Apocalypse","Vengeance","Firedagger"]);
 assert.deepEqual(Fleet.quotas(r).map(q=>[q.code,q.support,q.n]),[["B",0,1],["C",0,1],["E",3,1]]);
 assert.ok(!find("crusade","Lunar"));
 assert.ok(!Fleet.fleets.knights.some(Fleet.isReserve));
 assert.ok(!Fleet.fleets.nemesis.some(Fleet.isReserve));
});
test("BBGM 122–129 · specific fleets, not a universal pool",()=>{
 for(const id of ["Furious","Governor","Goliath"]){
   for(const a of ["bastion","obscurus"])assert.equal(find(a,id).mode,"reserve");
   for(const a of ["calixis","armageddon","mechanicus","dominion"])assert.ok(!find(a,id));
 }
 assert.equal(find("black","Furious").mode,"reserve");
 for(const a of ["gothic","bastion","obscurus","calixis"])assert.equal(find(a,"Invincible").mode,"native");
 const g=build("gothic",["Lunar","Lunar","Lunar","Invincible"],1000);
 assert.equal(quota(g,"B").n,0);
 assert.doesNotMatch(warnings(g),/Battleships|p\. 45/);
 assert.equal(find("crusade","Vanguard").mode,"native");
 for(const id of ["Dethroner","Desecrator"])assert.equal(find("black",id).mode,"native");
 assert.match(warnings(build("bastion",["Serpent","Serpent"])),/Long Serpent/);
 assert.equal(build("bastion",[["Governor",null,{"Vengeance prow":1}]]).total,250);
 assert.equal(build("bastion",[["Governor",null,{"Furious prow":1}]]).total,305);
});
test("BBGM 104, 118, 121, 130 · support rules and exceptions",()=>{
 assert.doesNotMatch(warnings(build("bastion",["Avenger","Avenger","Lunar","Lunar"])),/Grand Cruisers/);
 assert.match(warnings(build("calixis",["Avenger","Avenger","Lunar","Lunar"])),/Grand Cruisers/);
 assert.match(warnings(build("gothic",["Eclipse","Lunar","Mars"])),/Grand Cruisers/);
 assert.equal(quota(build("obscurus",["Lunar","Lunar","Lunar","Hades","Dominator"])).spent,6);
 const r=build("calixis",["Lunar","Lunar","Strike","Cobra","Cobra","Hunter"]);
 assert.equal(warnings(r),"");assert.equal(quota(r).spent,2);assert.equal(quota(r,"E").spent,2);
 assert.match(warnings(build("calixis",["Lunar","Lunar","Strike","Dominator"])),/p\. 45/);
});
test("BBGM 133, 134, 154, 161, 162 · Mechanicus and Space Marine rules",()=>{
 assert.doesNotMatch(warnings(build("mechanicus",["mLunar","mLunar","mLunar","Mars"])),/p\. 45|Battlecruisers/);
 assert.match(warnings(build("mechanicus",["mLunar","mLunar","mLunar","Mars","Strike"])),/Navy capital ships/);
 assert.match(warnings(build("mechanicus",["Ark"])),/Veneratus/);
 assert.ok(!find("gothic","Ark"));
 const v=build("dominion",[["Mars","venerable"],"Strike","Strike",["Mars","reserve"]],999);
 assert.equal(v.total,865);
 assert.equal(quota(v).support,3);assert.equal(quota(v).spent,3);
 assert.match(warnings(v),/Venerable/);
 assert.ok(!v.entries[0].form.options.some(o=>o.name==="Targeting Matrix"));
});
test("BBGM 216–228 · Chaos auxiliary hulls and caps",()=>{
 for(const id of ["Hecate","Hellfire","Pagan","Heretic","Schismatic","Unbeliever","Apostate"]){
  assert.equal(find("black",id).mode,"reserve");assert.ok(!find("legion",id));
 }
 assert.doesNotMatch(warnings(build("black",["Heretic","Pagan"])),/Heretic|Pagan/);
 assert.match(warnings(build("black",Array(4).fill("Apostate"))),/Apostate/);
 assert.match(warnings(build("black",[["Devastation","native",{"Warmaster (Ld 8)":1,Khorne:1}]])),/Khorne/);
 assert.equal(build("legion",[["Carnage",null,{Daemonship:1}]]).total,200);
});
test("BBGM 244, 251 · Eldar Hero must lead mixed fleet",()=>{
 const mixed=["Shadow","Shadow","Shadow","Wraithship"];
 assert.match(warnings(build("corsairs",mixed)),/Hero required/);
 const r=build("corsairs",[["Shadow",null,{"Eldar Hero":1,"+1 re-roll":1}],"Shadow","Shadow",["Wraithship",null,{"Weapons battery":1,Torpedoes:1}]],1000);
 assert.equal(warnings(r),"");assert.equal(r.total,990);
});
test("skirmish points, command thresholds, options and escorts",()=>{
 assert.equal(warnings(build("gothic",["Lunar","Lunar","Tyrant","Tyrant"])),"");
 assert.match(warnings(build("gothic",["Lunar","Lunar","Tyrant","Tyrant"],751)),/Commander/);
 assert.match(warnings(build("gothic",["Cobra"])),/Squadron/);
 assert.equal(warnings(build("gothic",["Cobra","Sword"])),"");
 assert.equal(build("gothic",[["Lunar",null,{"Nova Cannon":1,"Power Ram":1}]]).total,205);
 assert.equal(build("vanguard",[["Kraken",null,{Torpedoes:1}]]).total,30);
 assert.equal(build("hive",[["Kraken",null,{Torpedoes:1}]]).total,40);
 assert.match(warnings(build("hive",["Hive"])),/Prow/);
 assert.match(warnings(build("protection",["Orca"])),/hooks/);
 assert.equal(warnings(build("harvest",["Scythe","Reaper","Cairn"],1250)),"");
});
test("all fleets · every purchasable profile, option, round trip and report",()=>{
 assert.equal(ARMIES.size,25);
 let ships=0,options=0;
 for(const [a,forms] of Object.entries(Fleet.fleets)){
  const raw=Roster.create(a,"Тест 🌍",5000);
  assert.ok(fs.statSync("docs/assets/"+a+".webp").size>500);
  const names=new Set();
  for(const f of forms){
   const key=f.section+" / "+f.name;
   assert.ok(!names.has(key),key);names.add(key);
   assert.equal(new Set(f.options.map(o=>o.name)).size,f.options.length,key);
   assert.equal(PROFILES[f.page].length,6,f.name);
   assert.ok(WEAPONS[f.page]?.length,f.name);
   const item=Roster.add(raw,f.section,f);
   for(const choice of item.choices){
    const was=choice[1];choice[1]=1;
    const r=Roster.decode({...raw,entries:[item]});
    assert.ok(Number.isInteger(r.total)&&r.total>0,key);
    const e=r.entries[0];
    assert.ok(!Reference.detail(e,String).includes("NaN"),key);
    choice[1]=was;options++;
   }
   ships++;
  }
  const r=Roster.decode(raw), copy=RosterShare.decode(RosterShare.encode(raw,r));
  for(const item of copy.entries)item.id=Roster.uuid();
  assert.equal(Roster.decode(copy).total,r.total);
  assert.equal(Roster.decode(JSON.parse(JSON.stringify(raw))).total,r.total);
  const prefs=RosterReport.defaults, blocks=RosterReport.build(raw,r,prefs);
  assert.ok(RosterReport.html(blocks,prefs).includes("Тест"));
 }
 console.log({ships,options});
});
test("BBGM 29, 110, 111, 143 · replacement combinations and prices",()=>{
 const ram=build("gothic",[["Lunar",null,{"Nova Cannon":1,"Power Ram":1}]]);
 assert.match(warnings(ram),/Power Ram/);
 const nova=build("gothic",[["Lunar",null,{"Nova Cannon":1,"Special torpedoes":1}]]);
 assert.match(warnings(nova),/torpedo tubes required/);
 assert.equal(Reference.arms(nova.entries[0])[0][0],"Prow Nova Cannon");
 const mech=build("mechanicus",[["mEndeavour",null,{"Dorsal lance":1}]]);
 assert.ok(!Reference.arms(mech.entries[0]).some(row=>row[0].includes("Torpedoes")));
});
test("BBGM 190–191 · rival legions and CSM restrictions",()=>{
 const rivals=build("legion",[["Slaughter",null,{"World Eaters":1,"CSM Warmaster":1,"Khorne":1}],["Slaughter",null,{"Emperor’s Children":1,"Slaanesh":1}]]);
 assert.match(warnings(rivals),/rivalry/);
 const wrong=build("legion",[["Murder",null,{"Death Guard":1,"CSM Warmaster":1,"Khorne":1}]]);
 assert.match(warnings(wrong),/Nurgle/);
 const chosen=build("legion",[["Murder",null,{"Death Guard":1,"CSM Warmaster":1,"Nurgle":1}]]);
 assert.equal(warnings(chosen),"");
 assert.equal(Reference.stats(chosen.entries[0])[0],"Cruiser/9");
});
test("BBGM 185, 308, 310 · hired ships do not unlock more reserve slots",()=>{
 const rt=build("gothic",["Lunar","Lunar","Lunar","Exploration","Armageddon"]);
 assert.equal(quota(rt).spent,6);assert.equal(quota(rt).support,3);
 const merc=build("gothic",[["Bastion","demi"],"Lunar"],450);
 assert.match(warnings(merc),/50%/);assert.equal(quota(merc).support,1);
 const kroot=build("commerce",[["Kroot","merc",{"+2 HP":2,"+15cm range":1}]]);
 assert.equal(kroot.total,210);assert.equal(Reference.stats(kroot.entries[0])[0],"Special/14");
});

// Regression cases from the BBGM skirmish audit. Both numbered and automatic
// squadrons are legal inputs and exercise different constraints.
const ship=(id,opts={},mode=null)=>[id,mode,opts];
const squad=(n,id,opts={},mode=null)=>Array.from({length:n},()=>ship(id,opts,mode));
const numbered=(n,id,s)=>squad(n,id,{Squadron:s});
test("BBGM 39, 119, 133, 190–191 · optional capital squadrons",()=>{
 assert.equal(warnings(build("gothic",[ship("Lunar",{Squadron:2}),ship("Dauntless",{Squadron:2})])),"");
 assert.match(warnings(build("gothic",[ship("Lunar",{Squadron:1})])),/2–4/);
 assert.match(warnings(build("gothic",numbered(5,"Lunar",1))),/2–4/);
 assert.match(warnings(build("bastion",[ship("Vengeance",{Squadron:2}),ship("Emperor",{Squadron:2})])),/separate battleships/);
 assert.match(warnings(build("armageddon",[ship("Lunar",{Squadron:4}),ship("Strike",{Squadron:4})])),/Space Marines/);
 assert.match(warnings(build("gothic",[ship("Lunar",{Squadron:2}),ship("mLunar",{Squadron:2})])),/Mechanicus ships/);
 assert.match(warnings(build("black",[ship("Carnage",{Squadron:5,"Warmaster (Ld 8)":1,Nurgle:1}),ship("Murder",{Squadron:5,"Chaos Lord":1,Tzeentch:1})])),/incompatible Marks.*\n.*one Warmaster/);
 assert.ok(!find("hive","Tyranid").options.some(o=>o.name==="Squadron"));
});
test("BBGM 109, 113–114, 142–144, 179 · early Dominator and armoured prows",()=>{
 const r=build("gothic",[ship("Dominator",{"Hammer of Justice":1}),"Dominator"]);
 assert.deepEqual(r.entries.map(e=>e.total),[185,190]);
 assert.deepEqual(Reference.arms(r.entries[0]).slice(1).map(w=>w.slice(1,3)),[["45cm","6"],["45cm","6"]]);
 assert.equal(Reference.arms(r.entries[1])[1][1],"30cm");
 for(const [a,ids] of [["armageddon",["Defiant","Endeavour","Endurance"]],["mechanicus",["mDefiant","mEndeavour","mEndurance"]],["traders",["tEndeavour"]]]){
  for(const id of ids){
   const e=build(a,[ship(id,{"Armoured prow":1})]).entries[0];
   assert.equal(e.total,e.form.cost);
   assert.equal(Reference.stats(e)[2],"45°");assert.match(Reference.stats(e)[4],/6\+ front/);
  }
 }
 assert.ok(!find("pirates","Endeavour").options.some(o=>o.name==="Armoured prow"));
});
test("BBGM 117, 184 · only designated Widowmakers, Fast Clipper",()=>{
 const r=build("gothic",[ship("Cobra",{Squadron:1,Widowmakers:1}),...numbered(2,"Cobra",1),...numbered(2,"Cobra",2)]);
 assert.equal(warnings(r),"");
 assert.deepEqual(r.entries.map(e=>Reference.arms(e).length),[1,1,1,2,2]);
 assert.match(r.reminders.join(" "),/Enemy contacts/);
 const fast=build("traders",["Exploration",ship("Cargo",{"Fast Clipper":1}),"Cargo"]);
 assert.equal(fast.total,225);assert.equal(Reference.stats(fast.entries[1])[1],"30cm");
 assert.deepEqual(Reference.arms(fast.entries[1]),[]);
 assert.equal(Reference.arms(fast.entries[2]).length,1);
});
test("BBGM 165, 168, 179, 185 · combined squadrons and leadership",()=>{
 const detach=[ship("Lunar",{"Fleet Admiral (Ld 8)":1}),"Lunar","Lunar",ship("Exploration",{"Combined Squadron":2}),...numbered(2,"Recommissioned",2)];
 const ok=build("gothic",detach,1000);
 assert.equal(warnings(ok),"");assert.match(Roster.composition(ok.entries.at(-1),ok),/Combined Squadron 2/);
 assert.match(ok.reminders.join(" "),/Veteran Rogue Trader/);
 assert.match(warnings(build("gothic",[...detach,ship("Sword",{Squadron:2})])),/RT detachment/);
 const het=[ship("Blackship",{"Hereticus Inquisitor":1,Scribe:1,"Combined Squadron":1},"het"),...squad(2,"Sword",{Squadron:1},"het")];
 assert.equal(warnings(build("gothic",het)),"");
 assert.match(warnings(build("gothic",[...het,...detach])),/Only one Combined Squadron/);
 assert.match(warnings(build("gothic",het.slice(0,1))),/2–6 escorts/);
 assert.match(build("gothic",het).reminders.join(" "),/Scribe/);
});
test("BBGM 169 · Melta purchase checks Prioress and current torpedo profile",()=>{
 const pri=ship("Lunar",{"Hereticus Inquisitor":1,"Sororitas Prioress":1,"Melta Torpedoes":1});
 const r=build("gothic",[pri,ship("Gothic",{"Melta Torpedoes":1})]);
 assert.equal(warnings(r),"");assert.equal(r.total,465);
 const disabled=build("gothic",[ship("Lunar",{"Melta Torpedoes":1})]);
 assert.equal(disabled.total,180);assert.match(warnings(disabled),/Melta/);
 const changed=build("gothic",[pri,ship("Lunar",{"Melta Torpedoes":1,"Nova Cannon":1})]);
 assert.equal(changed.entries[1].total,200);assert.match(warnings(changed),/Melta/);
});
test("BBGM 178, 185–186 · RT sources, one squad per cruiser, shared skill",()=>{
 const base=["Exploration","Transport","Transport"];
 const human=[ship("Exploration",{"Veteran Rogue Trader":1}),...squad(5,"Exploration"),"Transport","Transport"];
 assert.match(warnings(build("traders",[...human,"Gothic","Carnage"],1600)),/one common human/);
 assert.equal(warnings(build("traders",[...human,"Gothic","Lunar"],1600)),"");
 const pair=numbered(2,"Recommissioned",1),two=[...pair,...numbered(2,"Recommissioned",2)];
 assert.match(warnings(build("gothic",["Lunar","Lunar","Lunar","Exploration",...two])),/one escort squadron per detachment/);
 assert.match(warnings(build("traders",[...base,...two])),/RT escort squadrons/);
 assert.equal(warnings(build("traders",[...base,"Exploration",...two])),"");
 const skill=squad(2,"Recommissioned",{Squadron:1,"Random Navy Crew Skill":1});
 const r=build("traders",[...base,...skill]);
 assert.equal(r.total,275);assert.equal(warnings(r),"");
 assert.equal(build("traders",[...base,"Exploration",...skill,...squad(2,"Recommissioned",{Squadron:2,"Random Navy Crew Skill":1})]).total,530);
 assert.equal(warnings(build("traders",[...base,...pair,...squad(2,"Cargo",{Squadron:2,"Transport role":1})])),"");
});
test("BBGM 183, 188 · Pirate Squadron numbers, final profiles and mixed races",()=>{
 const both=["Lunar","Lunar"];
 assert.match(warnings(build("pirates",[...both,...numbered(6,"Sword",1)])),/one separate squadron/);
 assert.equal(warnings(build("pirates",[...both,...numbered(3,"Sword",1),...numbered(3,"Sword",2)])),"");
 assert.equal(warnings(build("pirates",[...both,...squad(6,"Sword")])),"");
 assert.match(warnings(build("pirates",["Lunar","Recommissioned","Recommissioned","Recommissioned"])),/Ordnance & lances/);
 assert.match(warnings(build("pirates",["Lunar","Q","Recommissioned","Sword"])),/Ordnance & lances/);
 const eldar=["Lunar",...numbered(3,"Sword",1),...squad(2,"Nightshade",{Squadron:2},"xeno")];
 assert.equal(warnings(build("pirates",[...eldar,ship("Xenos",{Squadron:2})])),"");
 assert.match(warnings(build("pirates",[...eldar,ship("Sword",{Squadron:2})])),/incompatible escorts/);
});
test("BBGM 188 · Pirate Captains occupy highest eligible costs, ties allowed",()=>{
 const base=[ship("Tyrant",{"Pirate Captain":1,"Main Pirate Captain":1}),...squad(13,"Sword")];
 const captain=id=>ship(id,{"Pirate Captain":1});
 assert.match(warnings(build("pirates",[...base,"Lunar",captain("Dauntless")],1250)),/most expensive/);
 assert.equal(warnings(build("pirates",[...base,captain("Lunar"),"Dauntless"],1250)),"");
 assert.equal(warnings(build("pirates",[...base,captain("Lunar"),"Lunar"],1250)),"");
});
test("BBGM 190–191, 217, 223, 228 · Legion inheritance and carriers",()=>{
 const lead=ship("Carnage",{"CSM Warmaster":1,"Death Guard":1,Nurgle:1,"Terminator Boarding Party":1});
 assert.match(warnings(build("legion",[lead,ship("Murder",{Tzeentch:1})])),/Death Guard.*Nurgle/);
 assert.equal(warnings(build("legion",[lead,ship("Murder",{Nurgle:1})])),"");
 assert.equal(warnings(build("legion",[lead,ship("Murder",{"Chaos Lord":1,Tzeentch:1})])),"");
 assert.match(warnings(build("legion",[lead,ship("Murder",{"Chaos Lord":1,Tzeentch:1,"Thousand Sons":1})])),/rivalry/);
 assert.match(warnings(build("nemesis",["Pagan"])),/Carriers/);
 assert.equal(warnings(build("nemesis",["Pagan","Carnage"])),"");
 assert.match(warnings(build("nemesis",["Pagan","Hecate","Murder"])),/Carriers/);
});
test("BBGM 256–257 · Succubus equipment is optional, Corsair chooses one",()=>{
 const escorts=squad(3,"Corsair",{"Weapons battery":1});
 const base=build("dark",["Succubus",...escorts]);
 assert.equal(warnings(base),"");assert.equal(base.total,280);
 assert.equal(build("dark",[ship("Succubus",{Impaler:1}),...escorts]).total,295);
 assert.match(warnings(build("dark",["Corsair","Corsair"])),/Prow/);
});
test("BBGM 266–287 · Hulk prices and exclusions, Tiddlas, Evil Sunz",()=>{
 const h=opts=>ship("Hulk",{Warlord:1,...opts});
 const upgraded=build("waaagh",[h({"Mad Meks":1})]);
 assert.equal(upgraded.total,690);
 for(const a of ["clanz","waaagh"]){
  const valid=build(a,[h({"Torpedo Bommerz":1,"Boarding Torpedoes":1})]);
  assert.equal(valid.total,a==="waaagh"?815:775);
  assert.match(JSON.stringify(Reference.arms(valid.entries[0])),/Boarding Torpedoes/);
  const prices=id=>find(a,id).options.filter(o=>o.group==="Gubbins").map(o=>o.cost);
  assert.deepEqual(prices("Hulk"),prices("Kill").map(p=>p*2));
 }
 assert.match(warnings(build("clanz",[h({"Soopa Boostas":1})])),/Soopa Boostas/);
 const first=[ship("Brute",{Squadron:1,Warlord:1}),...numbered(2,"Brute",1)];
 assert.match(warnings(build("clanz",[...first,...numbered(3,"Brute",1)],500)),/Tiddla/);
 const ok=build("clanz",[...first,...numbered(3,"Brute",2)],500);
 assert.equal(warnings(ok),"");assert.match(ok.reminders[0],/Young Gunz.*Mob Rule/);
 const group=[ship("Kill",{Warlord:1,"Evil Sunz":1}),...squad(3,"Brute")];
 const speed=build("clanz",[...group,...squad(3,"Brute",{Skwadron:2})]);
 assert.equal(speed.total,325);
 assert.equal(Reference.stats(speed.entries[1])[1],"30cm");
 assert.equal(Reference.stats(speed.entries.at(-1))[1],"25cm");
});
test("BBGM 292–314 · hook allocation is per carrier, with persistent manual choices",()=>{
 assert.match(warnings(build("commerce",["Explorer","Orca","Dhow"])),/Gravitic hooks/);
 assert.equal(warnings(build("commerce",["Explorer","Orca","Orca"])),"");
 const ok=build("commerce",["Explorer","Merchant","Orca","Dhow"]);
 assert.equal(warnings(ok),"");assert.notEqual(ok.entries[2].carrier,ok.entries[3].carrier);
 const pinned=[ship("Explorer",{Carrier:9}),ship("Merchant",{Carrier:4}),ship("Orca",{Carrier:9}),ship("Dhow",{Carrier:4})];
 assert.equal(warnings(build("commerce",pinned)),"");
 assert.match(warnings(build("commerce",pinned.slice(1))),/missing Carrier #9/);
 assert.match(warnings(build("commerce",[...pinned,ship("Orca",{Carrier:4})])),/mixed Dhows/);
 assert.match(warnings(build("commerce",[ship("Emissary",{Support:1}),"Warden","Dhow"])),/hooks/);
 const shared=build("commerce",[ship("Emissary",{Assault:1}),"Merchant","Warden","Dhow","Dhow","Orca","Orca"]);
 assert.equal(warnings(shared),"");
 assert.equal(shared.entries[3].parentName,"Merchant");
 assert.match(warnings(build("commerce",["Merchant","Orca","Orca","Orca"])),/hooks/);
});
test("New options survive JSON, compact links and print export",()=>{
 for(const [a,ships] of [
  ["commerce",[ship("Explorer",{Carrier:8}),ship("Orca",{Carrier:8})]],
  ["gothic",[ship("Blackship",{"Hereticus Inquisitor":1,Scribe:1,"Combined Squadron":5},"het"),...squad(2,"Sword",{Squadron:5},"het")]],
  ["traders",["Exploration",...squad(2,"Cargo",{Squadron:8,"Random Navy Crew Skill":1,"Fast Clipper":1})]]
 ]){
  const raw=Roster.create(a);
  for(const s of ships){
   const [id,mode,opts={}]=typeof s==="string"?[s]:s;
   const f=find(a,id,mode),item=Roster.add(raw,f.section,f);
   for(const [k,n] of Object.entries(opts))item.choices.find(c=>c[0]===k)[1]=n;
  }
  const r=Roster.decode(raw),restored=RosterShare.decode(RosterShare.encode(raw,r));
  restored.entries.forEach(e=>e.id=Roster.uuid());
  const report=(raw,r)=>RosterReport.html(RosterReport.build(raw,r,RosterReport.defaults),RosterReport.defaults);
  for(const v of [restored,JSON.parse(JSON.stringify(raw))]){
   const rr=Roster.decode(v);
   assert.equal(rr.total,r.total);assert.equal(warnings(rr),warnings(r));assert.equal(report(v,rr),report(raw,r));
   assert.match(report(v,rr),/Carrier #8|Combined Squadron 5|Fast Clipper/);
  }
 }
});

test("Agreed points limit controls thresholds even when the roster is under or over budget",()=>{
 const small=["Lunar"];
 assert.equal(warnings(build("gothic",small,750)),"");
 assert.match(warnings(build("gothic",small,751)),/Commander required/);
 const over=build("gothic",["Lunar","Lunar","Dictator","Dictator"],750);
 assert.match(warnings(over),/exceeds/);
 assert.doesNotMatch(warnings(over),/Commander/);
 assert.doesNotMatch(warnings(build("mechanicus",["mGothic"],999)),/Commander/);
 assert.match(warnings(build("mechanicus",["mGothic"],1000)),/Commander/);
 assert.match(warnings(build("clanz",[ship("Kill",{Warlord:1}),...squad(3,"Brute")],501)),/Commander required · 1 \/ 2/);
 assert.doesNotMatch(warnings(build("commerce",["Merchant"],750)),/Explorer/);
 assert.match(warnings(build("commerce",["Merchant"],751)),/Explorer/);
 assert.doesNotMatch(warnings(build("gothic",[ship("Bastion",{},"demi")],460)),/50%/);
 assert.match(warnings(build("gothic",[ship("Bastion",{},"demi")],459)),/50%/);
});

test("Calixis uses shared slots, excluded fleets cannot hire Bastion, Mechanicus checks Navy sources",()=>{
 const mixed=[ship("Lunar",{"Fleet Admiral (Ld 8)":1}),"Lunar","Lunar","Lunar","Strike","Dominator"];
 const short=build("calixis",mixed,1500);
 assert.equal(quota(short).spent,5);
 assert.match(warnings(short),/native hulls required 5, available 4/);
 assert.equal(warnings(build("calixis",[...mixed,"Lunar"],1500)),"");
 for(const a of ["knights","nemesis","dark"])assert.ok(!find(a,"Bastion"),a);
 assert.ok(find("gothic","Bastion","demi"));
 const native=["mGothic","mGothic","mGothic"];
 const rejected=build("mechanicus",[...native,"Dominator","Falchion","Falchion"],999);
 assert.equal(rejected.total,905);
 assert.match(warnings(rejected),/Imperial Navy list/);
 assert.equal(warnings(build("mechanicus",[...native,"Dominator","Sword","Sword"],999)),"");
 assert.equal(warnings(build("mechanicus",[...native,"Mars","Falchion","Falchion"],999)),"");
 assert.equal(warnings(build("mechanicus",[...native,"Strike","Hunter","Hunter"],999)),"");
});

test("Grey Knights lance is +20 and Ordo Xenos has a fleet-wide Blackship cap",()=>{
 const gk=build("knights",[ship("gStrike",{Lance:1}),"gStrike","Slayer"],750);
 assert.equal(gk.total,525);assert.equal(warnings(gk),"");
 const lead=id=>ship(id,{"Inquisitor (Ld 9)":1});
 const zero=[lead("Dictator")],one=[lead("Blackship")],two=[...one,"Blackship"];
 for(const budget of [500,999,1000]){
  assert.equal(warnings(build("xenos",zero,budget)),"");
  assert.equal(warnings(build("xenos",one,budget)),"");
  assert.match(warnings(build("xenos",two,budget)),/Blackships · 2 \/ 1/);
 }
 for(const budget of [1001,1999,2000,5000]){
  assert.match(warnings(build("xenos",zero,budget)),/Blackship required/);
  assert.equal(warnings(build("xenos",one,budget)),"");
  assert.equal(warnings(build("xenos",two,budget)),"");
  assert.match(warnings(build("xenos",[...two,"Blackship"],budget)),/Blackships · 3 \/ 2/);
  const radical=ship("Blackship",{"Inquisitor (Ld 9)":1,Radical:1});
  assert.equal(warnings(build("xenos",[radical],budget)),"");
  assert.match(warnings(build("xenos",[radical,"Blackship"],budget)),/Blackships · 2 \/ 1/);
  const combined=[ship("Blackship",{"Inquisitor (Ld 9)":1,"Combined Squadron":1}),...numbered(2,"Cobra",1)];
  assert.equal(warnings(build("xenos",combined,budget)),"");
  assert.match(warnings(build("xenos",[...combined,"Blackship"],budget)),/Blackships · 2 \/ 1/);
 }
 assert.equal(warnings(build("gothic",[ship("Lunar",{"Fleet Admiral (Ld 8)":1})],1500)),"");
});

test("A single Cargo Vessel supplies transport capacity without forming an escort squadron",()=>{
 const cargo=build("traders",["Exploration","Cargo"]);
 assert.equal(cargo.total,205);assert.equal(warnings(cargo),"");assert.equal(cargo.squadrons.rtCount,0);
 assert.match(warnings(build("traders",["Exploration"])),/Transport capacity/);
 assert.match(warnings(build("traders",["Exploration",ship("Cargo",{Squadron:1})])),/Squadron 1/);
 assert.equal(warnings(build("traders",["Exploration","Cargo",...numbered(2,"Recommissioned",1)])),"");
 assert.equal(warnings(build("traders",["Exploration",ship("Cargo",{Squadron:1}),ship("Recommissioned",{Squadron:1})])),"");
});

test("Chaos light cruisers use started 1,500s, Blackstones use complete 1,250s",()=>{
 const core=[ship("Carnage",{"Warmaster (Ld 8)":1}),...squad(5,"Murder")];
 for(const id of ["Pagan","Heretic","Schismatic","Unbeliever"]){
  const pair=[...core,id,id];
  assert.equal(warnings(build("black",[...core,id],1499)),"",id);
  assert.ok(warnings(build("black",pair,1500)).includes(find("black",id).name+" · 2 / 1"),id);
  assert.equal(warnings(build("black",pair,1501)),"",id);
  assert.match(warnings(build("black",["Carnage",id],1501)),/native hulls required/);
 }
 for(const a of ["black","legion"]){
  const lead=ship("Carnage",a==="black"?{"Warmaster (Ld 8)":1}:{"CSM Warmaster":1});
  for(const [budget,count] of [[1249,0],[1250,1],[2499,1],[2500,2],[3750,3]]){
   const ships=[lead,...squad(count,"Fortress")];
   assert.equal(warnings(build(a,ships,budget)),"");
   assert.match(warnings(build(a,[...ships,"Fortress"],budget)),/Blackstone Fortress/);
  }
 }
});

test("Craftworld flagship, ties and Aspect Warriors on Corsair reserves",()=>{
 const plain=()=>ship("Wraithship",{"Weapons battery":1,Torpedoes:1});
 const ghost=ship("Wraithship",{"Weapons battery":1,Torpedoes:1,Ghostship:1});
 const admiral=ship("Wraithship",{"Weapons battery":1,Torpedoes:1,"Eldar Admiral":1});
 assert.match(warnings(build("craft",[ghost])),/Ghostship.*flagship/);
 assert.match(warnings(build("craft",[ghost,ghost])),/Ghostship.*flagship/);
 for(const pair of [[ghost,plain()],[plain(),ghost],[ghost,admiral]])assert.equal(warnings(build("craft",pair)),"");
 const large=ship("Dragonship",{"Weapons battery":1,Torpedoes:1,Ghostship:1});
 assert.match(warnings(build("craft",[large,plain(),plain()])),/Ghostship.*flagship/);
 assert.equal(warnings(build("craft",[large,plain(),admiral])),"");
 const hero=ship("Wraithship",{"Weapons battery":1,Torpedoes:1,"Eldar Hero":1});
 for(const id of ["Shadow","Eclipse","Aurora","Solaris"]){
  const escort=ship(id,{"Aspect Warriors":1},"reserve");
  const mixed=build("craft",[hero,plain(),plain(),escort],1000);
  assert.equal(warnings(mixed),"");
  assert.equal(mixed.entries[3].total,find("craft",id,"reserve").cost+20);
 }
 for(const [a,id] of [["craft","Flame"],["craft","Nightshade"],["corsairs","Shadow"]])
  assert.ok(!find(a,id).options.some(o=>o.name==="Aspect Warriors"));
});

test("Tyranids · Escort Drone 10, Cruiser prow 20, independent profile rows and one mandatory choice",()=>{
 const hive=ship("Hive",{"Prow torpedoes":1,"Thorax launch bay":1});
 const drones=squad(6,"Drone",{"Feeder tentacles":1});
 const base=build("hive",[hive,...drones]);
 assert.equal(warnings(base),"");assert.equal(base.total,335);
 assert.equal(find("hive","Drone").cost,10);assert.equal(find("vanguard","Scout").cost,20);
 const profile={"Prow pyro-acid":1,"Thorax claws":1,"Side pyro-acid":1};
 const r=build("hive",[hive,...drones,ship("Tyranid",profile)]);
 assert.equal(warnings(r),"");assert.equal(r.total,455);
 const weapons=Reference.arms(r.entries.at(-1));
 assert.deepEqual(weapons[0],["Prow · Pyro-acid Battery","30cm","8","L/F/R"]);
 assert.match(weapons[1][0],/Thorax · Massive Claws/);
 assert.equal(weapons[2][2],"4");
 const invalid=ship("Tyranid",{...profile,"Prow torpedoes":1});
 assert.match(warnings(build("hive",[hive,...drones,invalid])),/Prow.*selected 2/);
 assert.equal(find("hive","Hive").options.find(o=>o.name==="Prow pyro-acid").cost,30);
});
