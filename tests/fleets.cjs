const fs=require("fs"),vm=require("vm"); for(const name of ["i18n","engine","ships","fleets","campaign","squadrons","scenarios","reference","tournament","roster-share","roster-report"])vm.runInThisContext(fs.readFileSync("docs/"+name+".js","utf8"),{filename:name});
I18n.select("en");
const assert=require("node:assert/strict");
const test=require("node:test");
const find=(a,id,m)=>Fleet.fleets[a].find(f=>f.id===id&&(!m||m===f.mode));
function build(a,items,budget=750,mode={}){
 const raw=Object.assign(Roster.create(a,"Battlefleet · тест",budget),{tournamentRules:false},mode);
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
 assert.equal(find("obscurus","Repulsive").options.find(o=>o.name==="Additional shield").cost,15);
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
test("BBGM 185, 308, 310 · Bastions count for cruiser reserves, hired RT ships do not",()=>{
 const rt=build("gothic",["Lunar","Lunar","Lunar","Exploration","Armageddon"]);
 assert.equal(quota(rt).spent,6);assert.equal(quota(rt).support,3);
 const merc=build("gothic",[["Bastion","demi"],"Lunar"],450);
 assert.match(warnings(merc),/50%/);assert.equal(quota(merc).support,2);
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
 assert.match(warnings(short),/eligible hulls required 5, available 4/);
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
  assert.match(warnings(build("black",["Carnage",id],1501)),/eligible hulls required/);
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

// Cross-check the catalogue with BBGM card prices by page, independent of the builder tables.
// Page suffix b = lower card. RSV, Rogue Trader, VBB and CSM prices use their list instead.
test("BBGM 98–338 · every catalogue price, including variants and donors",()=>{
  const costs={};
  const pages=(first,values)=>values.split(" ").forEach((value,i)=>{
    const [a,b]=value.split("/");
    if(a!=="-")costs[first+i]=+a;
    if(b)costs[(first+i)+"b"]=+b;
  });
  pages(98,"365 365 345 335 230 230 210 270 245 235 220 190 185 180 180 130 120/120 110/40 35/35 30");
  pages(122,"350 270 270 250 270 255 250 35/35");
  pages(134,"415 400 380 370 255 220 215 215 140 135 135 40/45 35/40 35/35 30");
  pages(155,"460 425 145 130 50/45 40");
  pages(166,"270 180");
  pages(173,"420 185 160");
  pages(180,"250 185 50 30 20");
  pages(195,"750 505 - 430 425 400 300 275 230 230 210 275 200 190 190 180 170 165 145 45/40 30");
  pages(218,"405 360 350 240 215 135 130 130 120 55");
  pages(233,"380 250 210 140 130 75/65 40/40");
  pages(247,"320 260 160 40");
  pages(255,"210 130 50");
  pages(271,"310 295 275 270 245 185 155 90 40/40 40/30 25 600 - 60");
  pages(292,"230 180 105 45/50 25 - 310 190 130 50/30");
  pages(307,"45 145 - - 350 230");
  pages(319,"500 350 275 155 50/40");
  pages(333,"200 80 25 10/20");
  pages(340,"10 - 200 60/20 60");
  const list={tEndeavour:110,tLunar:195,tCarnage:195,tMurder:185,tDauntless:125,
    rFirestorm:45,rSword:40,rFalchion:40,rCobra:35};
  const csm=[435,330,310,260,255,235,310,225,215,225,205,195,195];
  for(const [army,forms] of Object.entries(Fleet.fleets)){
    for(const f of forms){
      let price=list[f.id]??costs[f.page];
      if(army==="legion"&&csm[f.page-200])price=csm[f.page-200];
      if(f.mode==="venerable"&&f.page!="155")price+=35;
      assert.equal(f.cost,price,[army,f.mode,f.id,f.page].join(" / "));
    }
  }
});

test("BBGM 44, 119, 149, 216, 286, 287, 324 · command and flagship priority",()=>{
  for(const budget of [495,499,500,501,750,751,995,999,1000,1001]){
    for(const [a,id,need] of [["waaagh","Kill",budget>=500],["clanz","Kill",true],["mechanicus","mLunar",budget>=1000],
      ["black","Murder",true],["legion","Murder",true],["harvest","Scythe",false],["hive","Scout",false],
      ["vanguard","Scout",false],["armageddon","Lunar",budget>750]]){
      assert.equal(/Commander required/.test(warnings(build(a,[id],budget))),need,a+" "+budget);
    }
  }
  const master=ship("Barge",{"Master of the Fleet (Ld 10)":1,"+3 re-rolls":1});
  assert.equal(build("armageddon",[master]).total,550);
  assert.equal(build("armageddon",[ship("Lunar",{"Admiral (Ld 9)":1,"+3 re-rolls":1})]).total,430);
  assert.match(warnings(build("armageddon",[ship("Cobra",{"Admiral (Ld 9)":1}),"Cobra"])),/Navy capital/);
  const c=build("harvest",["Cairn",ship("Cairn",{Sepulchre:1}),"Scythe","Scythe"],1800);
  assert.equal(c.entries.findIndex(e=>e.flagship),1);
  const tie=build("gothic",["Lunar","Lunar"]);
  assert.equal(tie.groups.length,2);
  assert.equal(tie.entries.filter(e=>e.flagship).length,1);
  assert.match(Roster.composition(tie.entries[0],tie),/Flagship/);
  assert.match(warnings(build("black",[ship("Murder",{"Warmaster (Ld 9)":1}),"Carnage"])),/most expensive/);
  assert.doesNotMatch(warnings(build("black",[ship("Carnage",{"Warmaster (Ld 8)":1}),ship("Murder",{"Chaos Lord":1})])),/most expensive/);
});

test("BBGM 29–34, 126, 154, 155, 170 · recalculate fitted systems and prices",()=>{
  const one=(a,id,opts={},mode)=>build(a,[ship(id,opts,mode)]).entries[0];
  const weapons=e=>JSON.stringify(Reference.arms(e));
  for(const a of ["gothic","armageddon","bastion","obscurus","calixis"]){
    const serpent=one(a,"Serpent",{"Dauntless prow":1});
    assert.equal(serpent.total,215);
    assert.equal(Reference.stats(serpent)[4],"5+");
    assert.deepEqual(Reference.arms(serpent)[0],["Prow Lance Battery","30cm","3","Front"]);
  }
  assert.equal(one("bastion","Governor",{"Vengeance prow":1}).total,250);
  assert.equal(one("bastion","Governor",{"Furious prow":1,"Special torpedoes":1}).total,335);
  assert.equal(one("gothic","Dictator",{"Orbital mines":1}).total,240);
  assert.equal(one("corsairs","Eclipse",{"Torpedo bombers":1}).total,265);
  assert.equal(one("dark","Torture",{Torpedoes:1,"Special torpedoes":1}).total,270);
  assert.match(weapons(one("craft","Dragonship",{"Launch bays":1,"Orbital mines":1})),/Orbital Mines/);
  assert.equal(one("protection","Protector",{Support:1,"Orbital mines":1}).total,200);
  assert.equal(one("protection","Emissary",{Support:1,"Orbital mines":1}).total,135);
  assert.match(warnings(build("protection",[ship("Protector",{Assault:1,"Torpedo bombers":1})])),/bomber-capable/);
  assert.match(warnings(build("commerce",[ship("Bastion",{"Torpedo bombers":1},"merc")])),/Demiurg.*Torpedo/);
  assert.equal(Reference.arms(one("crusade","Seditio"))[1][2],"2 squadrons");
  for(const id of ["Mars","Styx"]){
    const bays=Reference.arms(one("dominion",id,{},"venerable")).filter(w=>w[0].includes("Launch"));
    assert.deepEqual(bays.map(w=>parseInt(w[2])),id==="Mars"?[1,1]:[2,2]);
  }
  for(const [id,cost] of [["Dictator",230],["Defiant",135]]){
    const opts={"Ordo Xenos Stormtroopers":1};
    assert.match(weapons(one("xenos",id,opts)),/Sharks/);
    const th=one("xenos",id,{...opts,"Thunderhawk gunships":1});
    assert.equal(th.total,cost);
    assert.equal(Reference.arms(th).filter(row=>row[1].includes("Thunderhawks")&&parseInt(row[2])===1).length,2);
    assert.doesNotMatch(weapons(th),/Furies|Sharks|Starhawks/);
  }
  const dauntless=one("xenos","Dauntless",{"Prow bombardment cannon":1});
  assert.match(weapons(dauntless),/Bombardment/);
  assert.doesNotMatch(weapons(dauntless),/Torpedo|Lance/);
});

test("BBGM 45, 118–130 · reserve order, replacement, support and native limits",()=>{
  for(const n of [2,3,4,5,6,7]){
    const local=Array(n).fill("Lunar");
    for(const entries of [[...local,"Armageddon","Defiant"],["Defiant","Armageddon",...local]]){
      const r=build("gothic",entries,3000);
      assert.equal(quota(r).support,n);
      assert.equal(quota(r).spent,6);
      assert.equal(/eligible hulls required/.test(warnings(r)),n<6);
    }
    const battleship=build("gothic",[...local,"Emperor"],3000);
    assert.equal(/Battleships/.test(warnings(battleship)),n<3);
  }
  for(const n of [11,12,13])assert.equal(/Cruisers/.test(warnings(build("bastion",squad(n,"Lunar"),5000))),n>12);
  for(const n of [14,15,16])assert.equal(/Cruisers/.test(warnings(build("mechanicus",squad(n,"mLunar"),5000))),n>15);
  for(const n of [1,2,3])assert.equal(/Long Serpent/.test(warnings(build("calixis",[...squad(6,"Lunar"),...squad(n,"Serpent")],3000))),n>2);
  assert.match(warnings(build("bastion",["Lunar","Lunar","Avenger","Emperor"],2000)),/Battleships/);
  assert.doesNotMatch(warnings(build("bastion",["Lunar","Lunar","Mars","Emperor"],2000)),/Battleships/);
  for(const n of [2,3,4])assert.equal(/Strike Cruisers/.test(warnings(build("mechanicus",[...squad(n,"mLunar"),"Strike"],1500))),n<3);
  assert.match(warnings(build("mechanicus",["mLunar","mLunar","mLunar","Strike","Bastion"])),/no Navy capital ships or xenos/);
});

test("BBGM 133–187 · gifts, boarding, command roles, Xenotech, Logistics",()=>{
  const ark=ship("Ark",{"Archmagos Veneratus (Ld 9)":1,"+2 re-rolls":1});
  assert.equal(build("mechanicus",[ark],1000).total,640);
  const am=build("mechanicus",[ship("mLunar",{"Archmagos Explorator (Ld 8)":1,"+1 re-roll":1,"Advanced Engines":1})]);
  assert.equal(am.total,315);assert.equal(Reference.stats(am.entries[0])[1],"25cm");
  assert.match(am.reminders.join(" "),/Gifts/);
  assert.match(build("dominion",["Strike"]).reminders.join(" "),/Attack Rating 3/);
  assert.match(build("dominion",["Strike","Lunar"]).reminders.join(" "),/Attack Rating 2/);
  const gk=build("knights",[ship("Slayer",{"45cm psychic cannon":1,"Dorsal lance":1})]);
  assert.equal(gk.total,220);
  assert.equal(Reference.arms(gk.entries[0])[0][1],"45cm");
  assert.equal(Reference.arms(gk.entries[0]).at(-1)[1],"60cm");
  for(const b of [499,500,501,999,1000,1001]){
    assert.equal(/Terminator Boarding Parties/.test(warnings(build("knights",["Slayer",...squad(2,"gStrike",{"Terminator Boarding Party":1})],b))),b<1000);
  }
  const het={"Hereticus Inquisitor":1,Scribe:1};
  const fleet=build("gothic",[ship("Blackship",{...het,"Lead main fleet":1},"het")],1000);
  assert.equal(fleet.total,370);assert.equal(warnings(fleet),"");
  const det=build("gothic",[ship("Blackship",het,"het")],1000);
  assert.equal(det.total,295);assert.match(warnings(det),/Commander required/);
  assert.match(warnings(build("xenos",[ship("Blackship",{Squadron:3}),ship("Dictator",{Squadron:3})])),/Blackship may only/);
  const x=build("traders",[ship("Exploration",{"Chosen Xenotech":1,"Advanced Shielding":1}),"Transport",ship("Xenos",{"Long Range Lances":1}),"Xenos"]);
  assert.equal(x.total,315);assert.equal(+Reference.stats(x.entries[0])[3],+PROFILES[181][3]+1);
  assert.deepEqual(Reference.arms(x.entries[3])[0],["Long Range Lances","45cm","1","L/F/R"]);
  assert.match(warnings(build("traders",[ship("Xenos",{"Magma Lances":1}),ship("Xenos",{"Particle Lances":1})])),/one shared/);
  assert.doesNotMatch(warnings(build("traders",["Exploration","tEndeavour","tLunar","tLunar","Lunar","Transport"],1700)),/50%/);
  const high=ship("Conveyor",{"Veteran Rogue Trader":1,"Repair Tender":1,"Fuel Tanker":1,"Heavy Transport":2,"Logistics · range":1,"Logistics · broadside lances":1});
  const r=build("traders",[high,"Transport"],1000);
  assert.equal(r.total,430);assert.equal(warnings(r),"");
  assert.equal(Reference.stats(r.entries[0])[1],"20cm");assert.equal(Reference.stats(r.entries[0])[3],"3");
  assert.deepEqual(Reference.arms(r.entries[0]).map(w=>w.slice(1,3)),[["45cm","10"],["30cm","1"],["45cm","3"],["45cm","3"]]);
  assert.match(warnings(build("traders",[high],1000)),/Transport capacity required/);
  assert.match(warnings(build("traders",[high,"Transport"],999)),/High Conveyor/);
});

test("BBGM 188–228 · xenos allowances, named ships, Legion and Nemesis",()=>{
  const escorts=squad(6,"Brute",{},"xeno");
  assert.match(warnings(build("pirates",["Lunar","Lunar",...escorts],1000)),/one separate squadron/);
  assert.doesNotMatch(warnings(build("pirates",["Lunar","Lunar",...escorts],1001)),/one separate squadron/);
  assert.match(warnings(build("pirates",squad(3,"Hellebore",{},"xeno"))),/150 pts/);
  const killer=ship("Killer",{"Warmaster (Ld 9)":1});
  for(const b of [999,1000,1001])assert.equal(/Planet Killer · 1/.test(warnings(build("black",[killer],b))),b<1000);
  assert.match(warnings(build("black",[ship("Killer",{Abaddon:1})],1000)),/Abaddon ·/);
  assert.match(warnings(build("black",[ship("Murder",{Abaddon:1,Tzeentch:1})],1500)),/only CSM/);
  const terminus=ship("Terminus",{"CSM Warmaster":1});
  const r=build("legion",[terminus,"Despoiler",...squad(6,"Slaughter",{Nurgle:1})],3000);
  assert.doesNotMatch(warnings(r),/most expensive/);
  assert.equal(Reference.stats(r.entries[0])[0],"Battleship/13");
  assert.doesNotMatch(JSON.stringify(Reference.arms(r.entries[1])),/Dreadclaws/);
  const styx=build("legion",[ship("Styx",{Thunderhawks:1})]);
  assert.deepEqual(Reference.arms(styx.entries[0]).filter(w=>w[0].includes("Launch")).map(w=>parseInt(w[2])),[2,2]);
  const nem=build("nemesis",["Dethroner","Carnage","Murder","Slaughter"],1500);
  assert.equal(nem.entries[0].total,405);
  assert.equal(Reference.stats(nem.entries[0])[1],"25cm");
  assert.equal(Reference.arms(nem.entries[0]).filter(w=>w[1].includes("Marauders")&&parseInt(w[2])===2).length,2);
  assert.match(nem.reminders.join(" "),/Expert Pilots/);
  for(const [id,max] of Object.entries({Pagan:2,Apostate:6,Hecate:1,Devastation:2,Dethroner:1,Blasphemer:1})){
    for(const n of [max-1,max,max+1])assert.equal(warnings(build("nemesis",squad(n,id),5000)).includes(find("nemesis",id).name+" · "),n>max,id+n);
  }
});

test("BBGM 244–287 · Eldar, Dark Eldar, clan and escort upgrades",()=>{
  for(const n of [999,1000,1001])assert.equal(/Void Stalker/.test(warnings(build("corsairs",["Void"],n))),n<1000);
  const escorts=squad(3,"Corsair",{Impaler:1,"Mimic Engine":1});
  assert.equal(build("dark",[ship("Torture",{"Mimic Engine":1}),...escorts]).total,395);
  for(const n of [2,3,4])assert.equal(/3 escorts/.test(warnings(build("dark",["Torture",...squad(n,"Corsair",{Impaler:1})]))),n<3);
  assert.match(warnings(build("dark",[ship("Torture",{"Incubi Bodyguards":1})])),/Dread Archon/);
  const lead=(opts={})=>ship("Kill",{Warlord:1,...opts});
  const g=build("clanz",[lead({Deathskullz:1}),...squad(3,"Savage")],500);
  assert.equal(g.total,305);
  assert.match(JSON.stringify(Reference.arms(g.entries[1])),/Lance Battery/);
  const bad=build("clanz",[lead({"Bad Moonz":1}),...squad(3,"Savage")],500);
  assert.equal(Reference.arms(bad.entries[2])[0][1],"30cm");
  const shared=build("clanz",[ship("Savage",{Warlord:1,"Extra Turrets":1,Squadron:1}),...numbered(2,"Savage",1),...numbered(3,"Savage",2)],500);
  assert.equal(shared.total,260);
  assert.equal(+Reference.stats(shared.entries[1])[5],+Reference.stats(shared.entries[4])[5]+1);
  assert.match(warnings(build("clanz",[lead(),...numbered(5,"Rok",1)])),/Rok Squadron/);
  assert.match(warnings(build("clanz",[ship("Kroolboy",{Warlord:1,"Soopa Boostas":1})])),/Soopa Boostas/);
  const hammer=build("waaagh",[ship("Hammer",{"Boarding Torpedoes":1})]);
  assert.match(JSON.stringify(Reference.arms(hammer.entries[0])),/Kannon.*Torpedoes.*Boarding Torpedoes/);
  assert.doesNotMatch(warnings(hammer),/torpedo variant/);
});

test("BBGM 308–314, 333–338 · boundaries on Tau, Kroot and Hive purchases",()=>{
  const cust=ship("Custodian",{"Kor’O":1});
  for(const n of [999,1000,1001])assert.equal(/Custodian · 1/.test(warnings(build("protection",[cust],n))),n<1000);
  for(const n of [1499,1500,1501])assert.equal(/Kroot · 2/.test(warnings(build("commerce",squad(2,"Kroot",{},"merc"),n))),n<=1500);
  assert.match(warnings(build("protection",[ship("Messenger",{Squadron:1}),ship("Defender",{Squadron:1},"ta")])),/Messenger · fly/);
  for(const n of [2,3,4]){
    const merchant=squad(n,"Merchant");
    assert.equal(/Demiurg/.test(warnings(build("commerce",[...merchant,ship("Bastion",{},"merc")]))),n<3);
    assert.equal(/Hero ·/.test(warnings(build("commerce",[...merchant,...squad(3,"Hero")]))),n<3);
  }
  for(const steps of [-2,-1,0,1,2,3]){
    const r=build("commerce",[ship("Kroot",{[steps<0?"−2 HP":"+2 HP"]:Math.abs(steps)},"merc")]);
    assert.equal(r.total,145+20*steps);
    assert.equal(Reference.stats(r.entries[0])[0],"Special/"+(10+2*steps));
    assert.equal(+Reference.arms(r.entries[0])[0][2],12+2*steps);
  }
  for(const n of [0,1,2,3,4]){
    const fleet=squad(n,"Hive",{"Prow torpedoes":1,"Thorax launch bay":1,"Hive Mind Influence":1,"Hive Mind Imperative":1,"Ld 9":1});
    const r=build("hive",[...fleet,...squad(6*n,"Drone",{"Feeder tentacles":1})],5000);
    assert.equal(r.total,n*(200+25+20+30+40+40+6*15));
    assert.equal(/Imperatives/.test(warnings(r)),n>=2);
  }
  for(const n of [5,6,7,11,12,13])assert.equal(/6–12 escorts/.test(warnings(build("hive",["Hive",...squad(n,"Scout")]))),n<6||n>12);
});

test("BBGM 63–78, 285, 324, 338, 360 · optional forces, JSON, link and document",()=>{
  function withScenario(a,id,scenario,opts={},budget=1000){
    const raw=Roster.create(a,"Skirmish",budget);
    const f=find(a,id),item=Roster.add(raw,f.section,f);
    for(const [k,n] of Object.entries(opts))item.choices.find(c=>c[0]===k)[1]=n;
    if(scenario)raw.scenario=scenario;
    const r=Roster.decode(raw),link=RosterShare.decode(RosterShare.encode(raw,r));
    for(const i of link.entries)i.id=Roster.uuid();
    for(const copy of [link,JSON.parse(JSON.stringify(raw))]){
      assert.deepEqual(copy.scenario,raw.scenario);
      assert.equal(Roster.decode(copy).total,r.total);
      assert.equal(warnings(Roster.decode(copy)),warnings(r));
    }
    const p=RosterReport.defaults,html=RosterReport.html(RosterReport.build(raw,r,p),p);
    if(scenario)assert.ok(html.includes(Scenarios.names[scenario.id]));
    return r;
  }
  assert.doesNotMatch(warnings(withScenario("harvest","Scythe")),/transport role/);
  assert.match(warnings(withScenario("harvest","Scythe",{id:"convoy"}, {},300)),/transport role/);
  assert.equal(withScenario("gothic","Lunar",{id:"defence",dice:5,station:1}).total,230);
  assert.equal(withScenario("gothic","Lunar",{id:"planet",dice:10,station:1}).total,180);
  assert.match(warnings(withScenario("gothic","Lunar",{id:"planet",dice:5,station:1})),/allowance exceeded/);
  assert.match(warnings(withScenario("gothic","Lunar",{id:"assault",small:1})),/transport result/);
  assert.doesNotMatch(warnings(withScenario("gothic","Lunar",{id:"assault",small:1,heavy:1})),/transport result/);
  assert.match(withScenario("waaagh","Kill",{id:"planet",dice:4,rok:1}).reminders.join(" "),/40 pts · 40 pts/);
  assert.match(warnings(withScenario("hive","Scout",{id:"planet",fighter:5})),/divisible by five/);
  assert.doesNotMatch(warnings(withScenario("hive","Hive",{id:"planet",boarding:5,bomber:5})),/divisible by five/);
  assert.match(warnings(withScenario("hive","Hive",{id:"planet",fighter:1})),/divisible by five/);
  assert.match(warnings(withScenario("hive","Hive",{id:"planet",fighter:15})),/divisible by five/);
  const ex=withScenario("gothic","Lunar",{id:"ex"},{Exterminator:1});
  assert.equal(Reference.arms(ex.entries[0])[0][0],"Armageddon Weapon");
  assert.doesNotMatch(JSON.stringify(Reference.arms(ex.entries[0])),/Torpedoes/);
  assert.throws(()=>withScenario("gothic","Lunar",{id:"planet",fighter:1}),/Invalid scenario/);
});

test("BBGM 29, 45, 99 · automatic grouping and independent availability checks",()=>{
  const mixed=build("clanz",[ship("Savage",{Warlord:1,"Extra Turrets":1}),...squad(5,"Savage")],500);
  assert.equal(warnings(mixed),"");
  assert.equal(mixed.entries.filter(e=>Fleet.gubbin(e,"Extra Turrets")).length,3);
  assert.match(warnings(build("pirates",squad(7,"Savage",{},"xeno"),2000)),/150 pts/);
  const a=build("gothic",[ship("Lunar",{"Fleet Admiral (Ld 8)":1,"+2 re-rolls":1})]);
  assert.match(a.reminders.join(" "),/3 re-roll/);
  for(const [army,forms] of Object.entries(Fleet.fleets)){
    for(const f of forms){
      const o=f.options.map(opt=>opt.name);
      const key=[army,f.id,f.mode].join("/");
      if(f.type==="E"||["TA","TY","NE"].includes(f.race))assert.ok(!o.includes("Special torpedoes"),key);
      if(["B","G","E","T","X"].includes(f.type))assert.ok(!o.includes("Orbital mines"),key);
      if(["vanguard","hive","harvest"].includes(army))assert.ok(!f.options.some(x=>x.group==="Commander"),key);
      if(["crusade","knights","pirates","nemesis","dark"].includes(army))assert.ok(!Fleet.isReserve(f),key);
      if(f.mode==="venerable"){
        assert.ok(["G","B","H"].includes(f.type),key);
        assert.ok(!o.some(n=>["Nova Cannon","Power Ram","Shark Assault Boats","Targeting Matrix"].includes(n)),key);
      }
    }
  }
});

test("Group rulings 1–3 · bay pricing, AM Dictator payloads across all fleets",()=>{
  const cost=opts=>build("dark",[ship("Torture",{"Launch bays":1,...opts})]).total;
  assert.equal(cost({"Torpedo bombers":1})-cost({}),15);
  for(const a of ["clanz","waaagh"]){
    const r=build(a,[ship("Hammer",{"Orbital mines":1})]);
    assert.equal(r.total,245+20);
    assert.doesNotMatch(warnings(r),/Orbital mines/i);
    assert.deepEqual(Reference.arms(r.entries[0]).find(w=>/Bays/.test(w[0])).slice(1,3),["Orbital Mines","D3+1"]);
  }
  for(const [a,forms] of Object.entries(Fleet.fleets)){
    for(const f of forms.filter(f=>f.id==="mDictator")){
      for(const bombers of [0,1]){
        const r=build(a,[ship(f.id,{"Torpedo bombers":bombers},f.mode)]);
        assert.equal(r.total,255+bombers*10);
        assert.doesNotMatch(warnings(r),/bombers|bomber-capable/i);
        const bays=Reference.arms(r.entries[0]).filter(w=>/Bays/.test(w[0]));
        assert.equal(bays.length,2);
        for(const row of bays)assert.equal(row[1],"Furies: 30cm / Starhawks: 20cm"+(bombers?" / Torpedo Bombers: 20cm":""));
      }
    }
  }
});
test("Group ruling 4 · Dominion shares its cruiser cap, excluding a Venerable Battle Barge",()=>{
  for(const id of ["Lunar","Vengeance","Mars"]){
    const ten=[...squad(8,"Strike"),"Vanguard",ship(id,{},"reserve")];
    assert.doesNotMatch(warnings(build("dominion",ten,3000)),/Cruisers · 11/);
    assert.match(warnings(build("dominion",[...ten,"Strike"],3000)),/Cruisers · 11 \/ 10/);
    assert.doesNotMatch(warnings(build("dominion",[...ten,ship("Mars",{},"venerable")],3000)),/Cruisers · 11/);
  }
});
test("Group rulings 5–7 · Marshal cap and reserve cost, Hereticus command or detachment",()=>{
  const officer=ship("Lunar",{"Hereticus Inquisitor":1,"Arbites Marshal":1});
  const marshal=squad(3,"Punisher",{},"marshal");
  const regular=ship("Punisher",{},"reserve");
  const legal=build("gothic",[officer,...marshal],1000);
  assert.equal(warnings(legal),"");
  assert.equal(quota(legal).spent,0);
  assert.match(warnings(build("gothic",marshal)),/Marshal required/);
  const mixed=[officer,"Lunar","Lunar",regular,...marshal.slice(0,2)];
  const three=build("gothic",mixed,1500);
  assert.equal(warnings(three),"");
  assert.equal(quota(three).spent,3);
  assert.match(warnings(build("gothic",[...mixed,marshal[2]],1500)),/all sources.*4 \/ 3/);
  for(const budget of [1000,1001]){
    assert.equal(/Punisher · p. 167/.test(warnings(build("gothic",[regular,regular],budget))),budget===1000);
  }
  const het={"Hereticus Inquisitor":1,Scribe:1};
  const det=ship("Blackship",het,"het");
  assert.match(warnings(build("gothic",[det,ship("Lunar",het)])),/Ordo Hereticus · choose/);
  assert.equal(warnings(build("gothic",[det,ship("Lunar",{"Fleet Admiral (Ld 8)":1})])),"");
  assert.equal(warnings(build("gothic",[ship("Blackship",{...het,"Lead main fleet":1},"het")],1000)),"");
});
test("Group ruling 8 · paid Xeno Gravhooks, combined squadron limits, profiles and exports",()=>{
  const tech={Radical:1,"Radical · Xenotech":1,"Xeno Gravhooks":1};
  const officer={"Inquisitor (Ld 9)":1};
  const host=opts=>ship("Blackship",{...officer,...tech,...opts});
  const hooks={"Gravhook 1 · Defence Monitor":1,"Gravhook 2 · Fireship":1};
  const r=build("xenos",[host(hooks)]);
  assert.equal(warnings(r),"");
  assert.equal(r.total,395);
  assert.deepEqual(Reference.arms(r.entries[0]).slice(-2).map(row=>row[2]),["4","4"]);
  assert.deepEqual(Reference.escorts(r.entries[0]).map(h=>[h.name,h.arms.length]),[["Defence Monitor",2],["Fireship",0]]);
  assert.equal(quota(r,"E").support,0);
  const raw=Roster.create("xenos","Blackship",750);
  const f=r.entries[0].form,item=Roster.add(raw,f.section,f);
  for(const [name,n] of Object.entries({...tech,...officer,...hooks}))item.choices.find(c=>c[0]===name)[1]=n;
  const restored=RosterShare.decode(RosterShare.encode(raw,r));
  restored.entries[0].id=Roster.uuid();
  for(const copy of [restored,JSON.parse(JSON.stringify(raw))]){
    const saved=Roster.decode(copy);
    assert.equal(saved.total,395);
    assert.deepEqual(Reference.escorts(saved.entries[0]),Reference.escorts(r.entries[0]));
    for(const profiles of ["inline","summary"]){
      const prefs={...RosterReport.defaults,profiles};
      const html=RosterReport.html(RosterReport.build(copy,saved,prefs),prefs);
      assert.match(html,/Defence Monitor · BBGM 356/);
      assert.match(html,/Fireship · BBGM 357/);
    }
  }
  const choices=f.options.filter(o=>o.group==="Gravhook 1");
  assert.ok(choices.length>=30);
  for(const opt of choices){
    const single=build("xenos",[host({[opt.name]:1})]);
    assert.equal(warnings(single),"",opt.name);
    assert.equal(single.total,325+opt.cost);
    const [child]=Reference.escorts(single.entries[0]);
    assert.deepEqual(child.stats.slice(1,3),["25cm","90°"]);
    if(opt.escort.id==="Shadowhunter")assert.equal(child.arms.length,1);
  }
  assert.notEqual(PROFILES[250][1],"25cm");
  const xeno=build("xenos",[host({"Gravhook 1 · Xenos Vessel":1,"Long Range Lances":1})]);
  assert.deepEqual(Reference.escorts(xeno.entries[0])[0].arms[0],["Long Range Lances","45cm","1","L/F/R"]);
  assert.match(warnings(build("xenos",[host({"Gravhook 1 · Defence Monitor":1,"Gravhook 2 · Defence Monitor":1})])),/maximum one Defence Monitor/);
  assert.match(warnings(build("xenos",[ship("Blackship",{...officer,...hooks})])),/require Xeno Gravhooks/);
  const mix=n=>build("xenos",[host({...hooks,"Combined Squadron":2}),...squad(n,"Firestorm",{Squadron:2})]);
  assert.equal(warnings(mix(4)),"");
  assert.match(warnings(mix(5)),/1–6 escorts in total/);
  const het=ship("Blackship",{...tech,"Hereticus Inquisitor":1,Scribe:1,"Gravhook 1 · Fireship":1,"Combined Squadron":1},"het");
  assert.equal(warnings(build("gothic",[het,ship("Sword",{Squadron:1},"het")])),"");
});

test("Group ruling 9 · independent Rogue Trader allowances and one shared battleship unlock",()=>{
  const base=n=>[ship("Exploration",{"Veteran Rogue Trader":1}),...squad(n-1,"tEndeavour"),"Transport"];
  const reserve=ship("Lunar",{},"reserve"),demi=ship("Bastion",{},"merc"),kroot=ship("Kroot",{},"merc");
  const emperor=ship("Emperor",{},"reserve"),strong=ship("Stronghold",{},"merc");
  const trio=[reserve,demi,kroot];
  const fleet=items=>build("traders",items,3000);
  for(const [local,limit] of [[2,0],[3,1],[5,1],[6,2]]){
    const full=[...base(local),...Array(limit).fill(trio).flat()];
    const r=fleet(full);
    assert.equal(warnings(r),"");
    assert.deepEqual(Fleet.traderSlots(r),{local,limit,reserve:limit,demiurg:limit,kroot:limit,allies:3*limit,battleship:0});
    assert.equal(quota(r).support,local+limit);
    assert.equal(quota(r).free,Math.floor((local+limit)/3)-limit);
    const over=warnings(fleet([...full,...trio]));
    assert.equal(/eligible hulls required/.test(over),local+limit+1<3*(limit+1));
    assert.match(over,/Demiurg ·/);
    assert.match(over,/Kroot Warsphere ·/);
    if(limit)assert.equal(warnings(fleet([...full,emperor])),"");
  }
  for(const exclude of trio){
    assert.match(warnings(fleet([...base(3),...trio.filter(s=>s!==exclude),emperor])),/Allied battleship · 1 \/ 0/);
  }
  assert.equal(warnings(fleet([...base(6),strong,demi,kroot,emperor])),"");
  assert.match(warnings(fleet([...base(6),strong,strong])),/Stronghold · 2 \/ 1/);
  const six=fleet([...base(6),...trio,...trio,emperor,emperor]);
  assert.match(warnings(six),/Allied battleship · 2 \/ 1/);
  assert.match(Reference.quota(six),/Demiurg.*Kroot Warsphere.*overquota.*Allied battleship/);
  assert.match(Reference.summary(six).join(" "),/Allied battleship · support 6 · taken 2 · free 0/);
});
test("Group rulings 10–12 · Waaagh! thresholds, Blood Axes and Deathskullz",()=>{
  const pair=squad(2,"Kill",{Warlord:1});
  assert.match(warnings(build("waaagh",pair,500)),/Commanders · 2 \/ 1/);
  assert.equal(warnings(build("waaagh",pair,501)),"");
  const blood=(n,orks=0)=>build("clanz",[ship("Kill",{Warlord:1,"Blood Axes":1}),
    ...squad(n,"Sword",{Squadron:1},"blood"),...squad(orks,"Brute",{Squadron:1})],500);
  assert.match(warnings(blood(2)),/3–10/);
  assert.equal(warnings(blood(3)),"");
  assert.equal(warnings(blood(3,7)),"");
  assert.match(warnings(blood(3,8)),/3–10/);
  assert.match(warnings(blood(4)),/Blood Axes/);
  const r=build("clanz",[ship("Kill",{Warlord:1,Deathskullz:1}),"Ravager","Savage","Brute"],500);
  assert.equal(warnings(r),"");
  assert.equal(r.total,290);
  for(const e of r.entries){
    assert.equal(Fleet.gubbin(e,"Looted Torpedoes"),true);
    assert.doesNotMatch(JSON.stringify(Reference.arms(e)),/Heavy Gunz/i);
  }
  assert.equal(Reference.arms(r.entries[0]).filter(row=>/Lance Battery/.test(row[0])).length,3);
});
test("Group rulings 13–14 · Tau orbital-only defences, legacy imports and Ork Fireships",()=>{
  for(const army of ["commerce","protection","waaagh","clanz"]){
    for(const id of ["planet","defence"]){
      const raw=Roster.create(army,"Defences",1000);
      const html=Scenarios.controls(Roster.decode(raw),id,{},s=>s);
      if(["commerce","protection"].includes(army)){
        assert.match(html,/Waystation/);
        assert.doesNotMatch(html,/Fireship|Minefield|Orbital Mine|Air Base|Defence Laser Silo|Missile Silo/);
        raw.scenario={id,dice:3,way:1,mine:6,air:1};
        const old=Roster.decode(raw);
        assert.match(warnings(old),/Orbital Mine × 6 excluded/);
        assert.match(warnings(old),/Air Base × 1 excluded/);
        assert.equal(old.total,0);
      }else{
        assert.match(html,/Fireship · 10 pts/);
        raw.scenario={id,dice:6,fireship:6};
        const r=Roster.decode(raw);
        assert.doesNotMatch(warnings(r),/Fireship|allowance exceeded/);
        assert.match(r.reminders.join(" "),/60 pts · 60 pts/);
        raw.scenario.fireship=7;
        assert.match(warnings(Roster.decode(raw)),/Fireship · 7 \/ 6/);
      }
    }
  }
});
test("Group ruling 15 · Planetary Assault uses complete blocks of 1,500 points",()=>{
  for(const [a,id,transport] of [["corsairs","Eclipse","Eldar"],["craft","Wraithship","Eldar"],
    ["dark","Torture","Slaver Corsair"],["crusade","Strike","standard"],["legion","Carnage","standard"]]){
    for(const [budget,count] of [[1499,0],[1500,3],[2999,3],[3000,6]]){
      const raw=Roster.create(a,"Planetary Assault",budget),f=find(a,id);
      Roster.add(raw,f.section,f);
      raw.scenario={id:"assault"};
      const r=Roster.decode(raw);
      assert.ok(r.reminders.some(s=>s.includes("Planetary Assault · "+count+" "+transport+" Transports")),a+" "+budget);
      assert.doesNotMatch(warnings(r),/transport result/);
    }
  }
});

const tour=(a,items,budget=1250,flags={})=>build(a,items,budget,{...flags,tournamentRules:true});
test("New rosters start in tournament mode for every fleet",()=>{
 for(const a of Object.keys(Fleet.fleets)){
  const raw=Roster.create(a),r=Roster.decode(raw);
  assert.equal(raw.tournamentRules,true,a);
  assert.ok(r.tournament,a);
  assert.equal(r.campaign,false,a);
  assert.equal(r.scenario,undefined,a);
  assert.equal(r.budget,1250);
  assert.ok(Roster.decode({...raw,tournamentRules:true}).tournament);
  assert.equal(Roster.decode({...raw,tournamentRules:false}).tournament,undefined);
 }
});
test("Saved rosters, older links and JSON retain their tournament settings",()=>{
  const raw=Roster.create("gothic");
  delete raw.tournamentRules;
  assert.equal(Roster.decode(raw).tournament,undefined);
  assert.equal(Roster.decode({...raw,noTournament:true}).tournament,undefined);
  assert.throws(()=>Roster.decode({...raw,tournamentRules:"false"}),/Invalid game mode/);
  for(const mask of [0,1,2,3]){
    const old=RosterShare.decode("#f1=c.yq.QkJHTSDCtyBwLiAyMTY.U3VwcG9ydCDCtyAzIENhcm5hZ2U."+mask+"~1p.4q~0~0~1i.4p~4g.4n.6e");
    old.entries.forEach(e=>e.id=Roster.uuid());
    const ordinary=Roster.decode(old);
    assert.equal(ordinary.campaign,!!(mask&2));
    assert.equal(ordinary.tournament,undefined);
    assert.doesNotMatch(warnings(ordinary),/§2.10/);
    assert.equal(/§2.10/.test(warnings(Roster.decode({...old,tournamentRules:true}))),!old.campaign);
  }
});
test("BBGM 415 · exclusive game modes, legacy defaults, JSON, compact links and reports",()=>{
  for(const flags of [{tournamentRules:false},{tournamentRules:true},{tournamentRules:false,campaign:true},{tournamentRules:true,campaign:true}]){
    const raw=Object.assign(Roster.create("gothic","Modes",1500),flags);
    const f=find("gothic","Dominator");
    for(let i=0;i<2;i++)Roster.add(raw,f.section,f);
    raw.scenario={id:"defence",dice:5};
    const r=Roster.decode(raw),shared=RosterShare.decode(RosterShare.encode(raw,r));
    shared.entries.forEach(e=>e.id=Roster.uuid());
    for(const copy of [shared,JSON.parse(JSON.stringify(raw))]){
      const saved=Roster.decode(copy);
      assert.equal(saved.total,r.total);
      assert.deepEqual(saved.scenario,r.scenario);
      assert.equal(warnings(saved),warnings(r));
      assert.equal(/Commander required/.test(warnings(saved)),!flags.campaign);
      assert.equal(/§2.7/.test(warnings(saved)),!!flags.tournamentRules&&!flags.campaign);
      assert.equal(/Non-standard format/.test(saved.reminders.join(" ")),!!flags.tournamentRules&&!flags.campaign);
      assert.equal(!!saved.tournament,!!flags.tournamentRules&&!flags.campaign);
      const prefs=RosterReport.defaults,html=RosterReport.html(RosterReport.build(copy,saved,prefs),prefs);
      assert.ok(html.includes(Tournament.title(saved)));
      assert.ok(Roster.format(copy,saved).includes(Tournament.title(saved)));
    }
  }
  assert.throws(()=>Roster.decode({...Roster.create("gothic"),campaign:"false"}),/Invalid game mode/);
  const items=squad(2,"Lunar",{"Fleet Admiral (Ld 8)":1});
  const withoutPurchases=tour("gothic",items,1250,{campaign:true});
 assert.doesNotMatch(warnings(withoutPurchases),/Commanders · 2/);
 assert.equal(withoutPurchases.total,360);
 assert.equal(withoutPurchases.entries.filter(e=>e.player).length,1);
  for(const [a,id] of [["black","Killer"],["legion","Terminus"],["protection","Custodian"],["mechanicus","Ark"],["traders","Conveyor"],["craft","Flame"]]){
    const r=tour(a,[id],1250,{campaign:true});
    assert.doesNotMatch(warnings(r),/Commander required|Warmaster required|Veneratus on board|Kor’O required|Veteran Rogue Trader required|Supreme Admiral or Hero required|Ld 9 Warmaster/);
  }
  assert.match(warnings(build("gothic",["Emperor"],750,{campaign:true})),/Battleships/);
});
test("BBGM 415 §§2.4,2.6 · squadrons and capital ships use actual assignments",()=>{
  const units=["Lunar","Lunar","Lunar",...squad(2,"Sword",{Squadron:1}),...squad(2,"Cobra",{Squadron:2})];
  assert.equal(tour("gothic",units).tournament.units,5);
  assert.doesNotMatch(warnings(tour("gothic",units)),/§2.6/);
  assert.match(warnings(tour("gothic",["Lunar","Lunar","Lunar",...squad(4,"Sword")])),/§2.6.*4 \/ 5/);
  const dark=tour("dark",["Torture","Succubus",...squad(2,"Corsair",{Torpedoes:1,Squadron:1}),
    ...squad(2,"Corsair",{Torpedoes:1,Squadron:2}),...squad(2,"Corsair",{Torpedoes:1,Squadron:3})]);
  assert.equal(dark.tournament.minCapital,2);
  assert.doesNotMatch(warnings(dark),/§2.6/);
  const combined=tour("xenos",[ship("Blackship",{"Combined Squadron":1}),...squad(3,"Cobra",{Squadron:1})]);
  assert.equal(combined.tournament.units,1);
  assert.equal(tour("commerce",["Explorer","Orca","Orca"]).tournament.escorts,1);
  const fort=tour("black",["Fortress","Fortress"],2500);
  assert.match(warnings(fort),/§2.4/);
  assert.doesNotMatch(warnings(fort),/or 1 Colossal Unit/);
  assert.match(warnings(tour("waaagh",["Hulk","Hulk"],3000)),/§2.4/);
});
test("BBGM 415 §§2.7–2.8,2.11–2.12 · fitted launch bays, refits, mines and Nova Cannons",()=>{
  const novae=["Dominator",ship("Lunar",{"Nova Cannon":1})];
  assert.match(warnings(tour("gothic",novae)),/§2.7.*2 \/ 1/);
  assert.equal(tour("gothic",["Dominator",ship("Serpent",{"Dauntless prow":1})]).tournament.nova,1);
  assert.equal(tour("gothic",["Emperor","Dictator"]).tournament.bays,12);
  const mines=n=>tour("gothic",["Emperor",...squad(n,"Dictator",{"Orbital mines":1})]);
  assert.equal(mines(2).tournament.bays,8);
  assert.doesNotMatch(warnings(mines(2)),/§2.8|§2.11|§2.12/);
  assert.match(warnings(mines(3)),/§2.12.*3 \/ 2/);
  assert.equal(tour("waaagh",["Hammer"]).tournament.bays,4);
  assert.equal(tour("hive",[ship("Hive",{"Thorax launch bay":1,"Side launch bay":3})]).tournament.bays,8);
  assert.match(warnings(tour("commerce",["Explorer","Explorer"])),/§2.8.*16 \/ 12/);
  assert.match(warnings(tour("protection",["Custodian","Custodian"])),/§2.8.*12 \/ 10/);
  const nine=tour("crusade",["Barge",...squad(3,"Strike")]);
  assert.equal(nine.tournament.bays,9);
  assert.doesNotMatch(warnings(nine),/§2.8/);
  assert.match(nine.reminders.join(" "),/8 Attack Craft/);
  assert.equal(tour("crusade",[ship("Strike",{"Prow torpedoes":1})]).tournament.bays,0);
  assert.doesNotMatch(warnings(tour("gothic",[ship("Mars",{"Targeting Matrix":1})])),/§2\.11/);
  assert.doesNotMatch(warnings(tour("gothic",[ship("Dictator",{"Torpedo bombers":1}),ship("Lunar",{"Special torpedoes":1})])),/§2.11/);
});
test("Group ruling · Strike Cruiser and Repulsive class shields are legal under §2.11",()=>{
 const shield={"Additional shield":1};
 for(const [a,mode] of [["armageddon","native"],["crusade","native"],["dominion","native"],
    ["xenos","native"],["calixis","marine"],["mechanicus","marine"],["traders","reserve"]]){
  const r=tour(a,[ship("Strike",shield,mode)]),e=r.entries[0];
  assert.equal(e.total,160,a);
  assert.equal(Reference.stats(e)[3],"2",a);
  assert.doesNotMatch(warnings(r),/§2\.11|Additional shield/,a);
 }
 const fleet=tour("crusade",[ship("Strike",{...shield,"Master of the Fleet (Ld 10)":1}),
  ...squad(3,"Strike",shield),...numbered(4,"Gladius",1),...numbered(4,"Gladius",2),...numbered(4,"Nova",3)]);
 assert.equal(fleet.total,1250);
 assert.equal(warnings(fleet),"");
 const reserve=tour("traders",[ship("Repulsive",shield,"reserve")]);
 assert.equal(reserve.entries[0].total,245);
 assert.equal(Reference.stats(reserve.entries[0])[3],"3");
 assert.doesNotMatch(warnings(reserve),/§2\.11/);
 assert.ok(!find("pirates","Strike").options.some(o=>o.name==="Additional shield"));
});
test("BBGM 415 §2.9 · 60cm lances include dorsal strength in each arc",()=>{
  const inRange=tour("black",["Hades","Murder","Devastation"]);
  assert.deepEqual(inRange.tournament.arcs,[6,4,4]);
  assert.doesNotMatch(warnings(inRange),/§2.9/);
  const prow=tour("black",["Hades","Murder","Murder","Devastation"]);
  assert.deepEqual(prow.tournament.arcs,[8,4,4]);
  assert.match(warnings(prow),/§2.9.*Front · 8 \/ 6/);
  assert.doesNotMatch(warnings(prow),/§2.9.*(Port|Starboard)/);
  const broad=tour("mechanicus",["Ark","mRetribution","mDictator","mDictator"]);
  assert.deepEqual(broad.tournament.arcs,[7,9,9]);
  assert.match(warnings(broad),/§2.9.*Port · 9 \/ 8/);
  assert.match(warnings(broad),/§2.9.*Starboard · 9 \/ 8/);
  assert.deepEqual(tour("black",["Repulsive","Carnage"]).tournament.arcs,[0,0,0]);
});
test("BBGM 415 §2.10 · a supported ship can support another, no reuse of its own supporters",()=>{
  const pair=["Hades","Repulsive"];
  const three=[...squad(3,"Carnage"),...pair];
  assert.match(warnings(tour("black",three)),/§2.10.*need 4, have 3/);
  assert.doesNotMatch(warnings(build("black",three,1250)),/§2.10/);
  assert.doesNotMatch(warnings(tour("black",["Carnage",...three])),/§2.10/);
  assert.match(warnings(tour("black",["Desolator","Repulsive",...squad(5,"Carnage")])),/§2.10.*need 6/);
  assert.match(warnings(tour("gothic",["Mars","Emperor",...squad(3,"Lunar")])),/§2.10.*need 4/);
  assert.doesNotMatch(warnings(tour("armageddon",["Mars","Emperor",...squad(3,"Lunar")])),/§2.10/);
  assert.doesNotMatch(warnings(tour("bastion",["Avenger","Avenger","Lunar","Lunar"])),/§2.10/);
  assert.match(warnings(tour("harvest",["Cairn","Reaper","Scythe"])),/§2.10/);
  assert.doesNotMatch(warnings(tour("harvest",["Cairn","Reaper","Scythe","Scythe"])),/§2.10/);
  assert.match(warnings(tour("commerce",["Merchant","Hero","Protector"])),/§2.10/);
  assert.doesNotMatch(warnings(tour("commerce",["Explorer","Merchant","Hero","Protector"])),/§2.10/);
});
test("Batch escort purchase · common equipment and squadron, independent IDs and edits",()=>{
  const raw=Roster.create("dark"),f=find("dark","Corsair");
  const items=Roster.addEscorts(raw,f,3,{Squadron:7,Impaler:1});
  assert.equal(new Set(items.map(x=>x.id)).size,3);
  assert.equal(Roster.decode({...raw,tournamentRules:true}).tournament.escorts,1);
  assert.equal(Roster.decode(raw).total,150);
  items[0].choices.find(c=>c[0]==="Squadron")[1]=8;
  assert.deepEqual(Roster.decode(raw).entries.map(e=>Fleet.q(e,"Squadron")),[8,7,7]);
  assert.throws(()=>Roster.addEscorts(raw,f,0,{}));
  assert.throws(()=>Roster.addEscorts(raw,f,3000,{}));
  raw.entries.shift();
  assert.equal(Roster.decode(raw).total,100);
});

// Campaign data is stored alongside, never instead of, skirmish purchases.
function campaignFleet(a,id,opts={},extra={}){
 const raw=Object.assign(Roster.create(a,"Campaign",1250),{campaign:true,tournamentRules:false},extra);
 const f=find(a,id),item=Roster.add(raw,f.section,f);
 for(const name in opts)item.choices.find(c=>c[0]===name)[1]=opts[name];
 return raw;
}
test("Clanz campaign · exactly one free Warlord per started 500 points, even without the player",()=>{
 for(const [budget,needed] of [[300,1],[500,1],[501,2],[750,2],[1000,2],[1001,3],[1250,3]]){
  for(const n of [needed-1,needed,needed+1]){
   const ships=Array.from({length:needed+1},(_,i)=>ship("Kill",{Skwadron:i+1,Warlord:Number(i<n)}));
   const r=build("clanz",ships,budget,{campaign:true,noPlayer:true});
   assert.equal(r.entries.filter(Fleet.commander).length,n);
   assert.equal(warnings(r).includes("Warlords · "+n+" / "+needed),n!==needed);
   assert.equal(r.total,ships.length*155);
   assert.ok(r.entries.every(e=>!e.officerAward));
  }
 }
 const group=i=>[ship("Kill",{Skwadron:i,Warlord:1}),...squad(3,"Brute",{Skwadron:i,Squadron:i})];
 assert.equal(warnings(build("clanz",[...group(1),...group(2)],750,{campaign:true})),"");
 const bad=build("clanz",[...group(1),ship("Kill",{Warlord:1}),ship("Kill",{Skwadron:2})],750,{campaign:true});
 assert.match(warnings(bad),/Skwadron 1 · 1 Warlord/);
 assert.match(warnings(bad),/Skwadron 2 · 1 Warlord/);
 assert.equal(build("waaagh",[ship("Kill",{Warlord:1})],750,{campaign:true}).entries.filter(Fleet.commander).length,0);
});
test("Clanz campaign · Renown counts once and does not jump to a manually appointed leader",()=>{
 const group=(i,id,manual)=>[ship(id,{Skwadron:i,Warlord:manual}),...squad(3,"Brute",{Skwadron:i,Squadron:i})];
 const items=[...group(1,"Kill",1),...group(2,"Terror",0),...group(3,"Kill",1)];
 const r=build("clanz",items,1250,{campaign:true});
 assert.equal(warnings(r),"");
 assert.equal(r.entries.find(e=>e.player).form.id,"Terror");
 assert.equal(r.entries.filter(Fleet.commander).length,3);
 const raw=campaignFleet("clanz","Kill",{Warlord:1});
 const leader=campaignFleet("clanz","Kill",{Skwadron:2,Warlord:1,"+1 re-roll":1}).entries[0];
 raw.entries.push(leader);
 const patrol=Roster.decode({...raw,budget:1000});
 assert.doesNotMatch(warnings(patrol),/Warlords ·|Skwadron \d · 1 Warlord/);
 assert.equal(patrol.entries.filter(Fleet.commander).length,2);
 leader.appeals=["Warlord"];
 const old=Roster.decode(raw),shared=RosterShare.decode(RosterShare.encode(raw,old));
 shared.entries.forEach(e=>e.id=Roster.uuid());
 for(const saved of [raw,shared]){
  const copy=Roster.decode(saved);
  assert.match(warnings(copy),/Warlords · 2 \/ 3/);
  assert.doesNotMatch(warnings(copy),/Appeals/);
  assert.equal(copy.total,310);
  assert.equal(Roster.decode({...saved,campaign:false}).total,330);
 }
});
test("BBGM 369, 373, 378 · free player, rank thresholds in both directions and skirmish restoration",()=>{
 const raw=campaignFleet("gothic","Lunar",{"Solar Admiral (Ld 10)":1,"+2 re-rolls":1,"Power Ram":1});
 assert.equal(Roster.decode(raw).renown,1);
 for(const [renown,title,ld,limits] of [[51,"Solar Admiral",10,3],[50,"Fleet Admiral",10,2],[31,"Fleet Admiral",10,2],
  [30,"Admiral",9,2],[21,"Admiral",9,2],[20,"Subsector Commander",9,1],[11,"Subsector Commander",9,1],
  [10,"Battle Group Commander",8,1],[6,"Battle Group Commander",8,1],[5,"Commander",8,0],[1,"Commander",8,0]]){
  const r=Roster.decode({...raw,renown}),p=r.promotion;
  assert.equal(p.title,title);assert.equal(p.ld,ld);assert.equal(p.rr,1);
  assert.deepEqual(p.extras,limits?[limits+" × Push The Limit"]:[]);
  assert.equal(r.total,185);assert.doesNotMatch(warnings(r),/Commander|re-roll/);
  assert.doesNotMatch(Roster.composition(r.entries[0],r),/\+2 re-rolls/);
 }
 assert.equal(Roster.decode({...raw,campaign:false}).total,410);
 assert.equal(Roster.decode({...raw,noPlayer:true}).total,185);
 for(const renown of [0,-5,1.2,Infinity,null,"10",Number.MAX_SAFE_INTEGER+1])
  assert.throws(()=>Roster.decode({...raw,renown}),/Renown/);
});
test("BBGM 169, 379 · Hereticus retinue follows rank, including a partial stack of Scribes",()=>{
 const raw=campaignFleet("gothic","Lunar",{"Hereticus Lord Inquisitor":1,Scribe:3,Cardinal:1});
 for(const [renown,size,cost] of [[1,1,240],[6,1,240],[11,2,215],[21,3,190],[31,3,190],[51,4,180]]){
  const r=Roster.decode({...raw,renown});
  assert.equal(r.total,cost);assert.equal(r.promotion.rr,Math.min(3,size));
  assert.equal(r.promotion.retinue,size);
  assert.equal(warnings(r).includes("Inquisitorial henchmen"),size!==4);
 }
 const other=campaignFleet("gothic","Lunar",{"Hereticus Inquisitor":1,Scribe:2,Cardinal:1},{noPlayer:true,renown:51});
 other.entries[0].appeals=["Hereticus Inquisitor"];
 const r=Roster.decode(other);
 assert.equal(r.total,180);assert.doesNotMatch(warnings(r),/henchmen/);
 assert.match(Roster.composition(r.entries[0],r),/Inquisitor · Ld 9 \(Appeals\)/);
 assert.equal(Roster.decode({...other,campaign:false}).total,315);
});
test("BBGM 379 · only the player flagship gets Honor Guard and Terminators",()=>{
 const raw=campaignFleet("crusade","Strike",{"Master of the Fleet (Ld 10)":1,"Honor Guard":1,"Terminator Boarding Party":1});
 for(const [renown,total] of [[1,170],[10,170],[11,160],[50,160],[51,145],[5,170]])assert.equal(Roster.decode({...raw,renown}).total,total);
 const opts={"Honor Guard":1,"Terminator Boarding Party":1};
 const copy=campaignFleet("crusade","Strike",opts).entries[0];
 raw.entries.push(copy);raw.renown=51;
 let r=Roster.decode(raw);
 assert.deepEqual(r.entries.map(e=>e.total),[145,170]);
 assert.equal(Roster.composition(r.entries[0],r).match(/Honor Guard/g).length,1);
 copy.appeals=["Terminator Boarding Party"];
 r=Roster.decode(raw);assert.equal(r.total,300);
 assert.equal(Roster.decode({...raw,campaign:false}).total,390);
 const manual=campaignFleet("crusade","Strike",opts,{renown:51});
 manual.entries.push({...structuredClone(manual.entries[0]),id:Roster.uuid(),player:true});
 assert.deepEqual(Roster.decode(manual).entries.map(e=>e.total),[170,145]);
 assert.equal(Roster.decode({...manual,noPlayer:true}).total,340);
});
test("BBGM 380–381 · tables, faction-specific gains and tableless fleets",()=>{
 const r=Roster.decode(campaignFleet("black","Carnage",{"Warmaster (Ld 8)":1,Khorne:1,"Chaos Space Marines":1,
  "Terminator Boarding Party":1},{renown:51,god:"Khorne"}));
 assert.equal(r.total,180);assert.equal(r.promotion.title,"Skulltaker");
 const cases=[
  ["bastion",51,"Solar Admiral",10,4],["nemesis",21,"Admiral",9,3],["xenos",11,"Inquisitor",9,2],
  ["knights",51,"Master of the Fleet",10,3],["traders",31,"High Merchant",8,2],["mechanicus",1,"Explorator Techpriest",7,1],
  ["black",51,"Warmaster",10,2],["legion",11,"Tyrant",9,1],["waaagh",31,"War Boss",null,3],["clanz",1,"Nob",null,1],
  ["harvest",21,"Golden Lord",null,2],["corsairs",11,"Shadow Lord","+1",2],["craft",21,"Prince","+2",2],
  ["dark",51,"Dread Archont","+2",3],["commerce",11,"El’Mont’Yr",9,2],["protection",31,"O’Kais’Kor",10,2]
 ];
 for(const [a,renown,title,ld,rr] of cases){
  const p=build(a,[],Campaign.canLead(a,1250)?1250:1000,{campaign:true,renown}).promotion;
  assert.deepEqual([p.title,p.ld,p.rr],[title,ld,rr],a);
 }
 for(const a of ["hive","vanguard","pirates"])assert.equal(build(a,[],Campaign.canLead(a,1250)?1250:1000,{campaign:true}).promotion,null);
});
test("Appeals · no hull or unrelated option discounts, grouping, reports, JSON and compact links",()=>{
 const raw=campaignFleet("black","Carnage",{"Chaos Lord":1,"Khorne":1},{renown:27,god:"Khorne",noPlayer:true,scenario:{id:"defence",dice:5}});
 const item=raw.entries[0];item.appeals=["Chaos Lord","Khorne"];
 raw.entries.push({...structuredClone(item),id:Roster.uuid()});
 const r=Roster.decode(raw);
 assert.deepEqual(r.entries.map(e=>e.total),[180,180]);
 const shared=RosterShare.decode(RosterShare.encode(raw,r));
 shared.entries.forEach(e=>e.id=Roster.uuid());
 for(const saved of [shared,JSON.parse(JSON.stringify(raw))]){
  const copy=Roster.decode(saved);
  assert.equal(copy.total,r.total);assert.equal(copy.renown,27);assert.equal(copy.noPlayer,true);
  assert.deepEqual(saved.scenario,raw.scenario);assert.equal(saved.god,"Khorne");
  assert.deepEqual(copy.entries.map(e=>e.appeals),r.entries.map(e=>e.appeals));
  const prefs=RosterReport.defaults,html=RosterReport.html(RosterReport.build(saved,copy,prefs),prefs);
  assert.match(Roster.format(saved,copy),/BBGM · Campaign/);
  assert.doesNotMatch(Roster.format(saved,copy),/Skirmish/);
  for(const output of [html,Roster.format(saved,copy)]){
   assert.match(output,/Renown 27/);assert.match(output,/Chaos Lord \(Appeals\)/);
  }
  assert.equal(Roster.decode({...saved,campaign:false}).entries[0].total,225);
 }
 for(const appeals of [["Carnage"],["Khorne","Khorne"],["Nurgle"],"Chaos Lord",[7]]){
  assert.throws(()=>Roster.decode({...raw,entries:[{...item,appeals}]}),/Renown/);
 }
 const other=campaignFleet("gothic","Lunar",{"Nova Cannon":1});
 other.entries[0].appeals=["Nova Cannon"];assert.throws(()=>Roster.decode(other),/Renown/);
 const marked=campaignFleet("crusade","Strike",{"Terminator Boarding Party":1},{renown:11});
 marked.entries[0].player=true;marked.entries[0].appeals=["Terminator Boarding Party"];
 const link=RosterShare.decode(RosterShare.encode(marked,Roster.decode(marked)));
 assert.equal(link.entries[0].player,true);assert.equal(link.scenario,undefined);
 link.entries[0].id=Roster.uuid();assert.equal(Roster.decode(link).total,145);
});

test("BBGM 168, 379 · a Hereticus detachment does not inherit the player's promotion",()=>{
 const raw=campaignFleet("gothic","Blackship",{"Hereticus Inquisitor":1,Scribe:1});
 assert.equal(Roster.decode(raw).total,295);
 raw.entries[0].choices.find(c=>c[0]==="Lead main fleet")[1]=1;
 const r=Roster.decode(raw);
 assert.equal(r.total,270);assert.equal(r.promotion.path,"hereticus");
 assert.equal(Roster.decode({...raw,campaign:false}).total,370);
});
test("BBGM 397 · an Appeal covers the selected Impaler upgrade only",()=>{
 const raw=campaignFleet("dark","Torture",{Impaler:1,"Mimic Engine":1});
 const paid=Roster.decode(raw).total;
 raw.entries[0].appeals=["Impaler"];
 const r=Roster.decode(raw);
 assert.equal(r.total,paid-20);
 assert.equal(r.total,r.entries[0].form.cost+20);
 assert.match(Roster.composition(r.entries[0],r),/Impaler \(Appeals\)/);
});

test("Squadron frames · mixed escorts, matching capital numbers and flagship priority",()=>{
 const items=[...numbered(1,"Cobra",4),...numbered(1,"Lunar",4),...numbered(1,"Firestorm",4),
  ...numbered(1,"Gothic",4),...numbered(1,"Cobra",4),"Dictator"];
 const r=build("gothic",items,1250,{squadronNames:{e4:"Escort wing",c4:"The line"}});
 assert.deepEqual(r.blocks.map(b=>b.frame?.key),[undefined,"e4","c4"]);
 assert.ok(r.blocks[0].rows[0].copies[0].flagship);
 assert.deepEqual(r.blocks[1].rows.map(x=>x.copies.length),[2,1]);
 assert.equal(r.blocks[1].frame.name,"Escort wing");assert.equal(r.blocks[2].frame.name,"The line");
 assert.equal(r.blocks[1].frame.size,3);assert.equal(r.blocks[1].frame.total,100);
 assert.equal(r.blocks[2].frame.total,360);assert.equal(r.squadrons.escortUnits,1);
 assert.deepEqual(r.blocks.flatMap(b=>b.rows.map(row=>r.groups[row.i])),r.groups);
 assert.equal(r.groups.flat().length,r.entries.length);
});
test("Squadron frames · keep auto partitions separate, move names with survivors and retire empty names",()=>{
 const raw=Roster.create("gothic"),f=find("gothic","Sword");
 Roster.addEscorts(raw,f,8);Squadrons.rename(raw,"a1","First");Squadrons.rename(raw,"a2","Second");
 const before=Roster.decode(raw);
 assert.deepEqual(before.blocks.map(b=>b.rows.reduce((n,row)=>n+row.copies.length,0)),[6,2]);
 assert.deepEqual(before.blocks.map(b=>b.frame.total),[210,70]);
 raw.entries.splice(0,6);
 const after=Roster.decode(raw);Squadrons.reconcile(raw,before,after);
 assert.deepEqual(raw.squadronNames,{a1:"Second"});
 assert.equal(after.blocks[0].frame.name,"Second");
 raw.entries.length=0;Squadrons.reconcile(raw,after,Roster.decode(raw));
 assert.equal(raw.squadronNames,undefined);
});
test("Squadron frames · one combined host, two hooks and regular escorts, no double spending",()=>{
 const host=ship("Blackship",{"Inquisitor (Ld 9)":1,"Combined Squadron":2,"Radical":1,"Radical · Xenotech":1,
  "Xeno Gravhooks":1,"Gravhook 1 · Defence Monitor":1,"Gravhook 2 · Fireship":1});
 const r=build("xenos",[...numbered(2,"Cobra",2),host,...numbered(1,"Firestorm",2)],750,{squadronNames:{e2:"Black guard"}});
 assert.equal(warnings(r),"");assert.equal(r.blocks.length,1);assert.equal(r.squadrons.escortUnits,0);
 const b=r.blocks[0];
 assert.equal(b.rows[0].copies[0].form.id,"Blackship");
 assert.equal(b.frame.total,495);assert.equal(r.total,495);assert.equal(b.frame.size,6);
 assert.equal(Squadrons.heading(b.frame),"Black guard · Combined Squadron 2");
 const het=build("gothic",[ship("Blackship",{"Hereticus Inquisitor":1,Scribe:1,"Combined Squadron":4},"het"),
   ship("Sword",{Squadron:4},"het"),ship("Cobra",{Squadron:4},"het")]);
 assert.equal(het.blocks.length,1);assert.equal(het.blocks[0].frame.size,3);
 const det=build("gothic",["Lunar",ship("Exploration",{"Combined Squadron":2}),...numbered(2,"Recommissioned",2)]);
 assert.equal(det.blocks[0].frame.combined,true);assert.equal(det.blocks[0].frame.size,3);
});
test("Squadron frames · hooks-only names follow the Blackship when attaching regular escorts",()=>{
 const raw=campaignFleet("xenos","Blackship",{"Inquisitor (Ld 9)":1,Radical:1,"Radical · Xenotech":1,
  "Xeno Gravhooks":1,"Gravhook 1 · Fireship":1},{campaign:false});
 Squadrons.rename(raw,"x1","Guard");
 const before=Roster.decode(raw);
 assert.equal(before.blocks[0].frame.size,2);
 raw.entries[0].choices.find(c=>c[0]==="Combined Squadron")[1]=8;
 Roster.addEscorts(raw,find("xenos","Cobra"),2,{Squadron:8});
 const after=Roster.decode(raw);Squadrons.reconcile(raw,before,after);
 assert.deepEqual(raw.squadronNames,{e8:"Guard"});
 assert.equal(after.blocks[0].frame.size,4);
});
test("Squadron frames · Ork Skwadrons, Roks and Tau gunships use independent names",()=>{
 const orks=build("clanz",[ship("Kill",{Warlord:1}),...numbered(3,"Brute",3),...numbered(2,"Rok",3)],750,
  {squadronNames:{k1:"Warlord",e3:"Boyz",r3:"Roks"}});
 assert.equal(orks.blocks[0].clan.size,6);
 assert.deepEqual(orks.blocks.map(b=>b.frame?.name),[undefined,"Boyz","Roks"]);
 const tau=build("commerce",[ship("Explorer",{Carrier:9}),ship("Merchant",{Carrier:4}),
  ...squad(2,"Orca",{Carrier:9}),ship("Dhow",{Carrier:4,Squadron:7})],750,{squadronNames:{u9:"Orcas",g7:"Dhow"}});
 assert.deepEqual(tau.blocks.filter(b=>b.frame).map(b=>b.frame.name),["Orcas","Dhow"]);
});
test("Squadron names · save, link, export privacy, markup and validation",()=>{
 const raw=campaignFleet("gothic","Lunar",{}, {renown:6,scenario:{id:"defence",dice:5}});
 Roster.addEscorts(raw,find("gothic","Sword"),2,{Squadron:5});
 Squadrons.rename(raw,"e5",'  Север <Blue> & "Sky"  ');
 const r=Roster.decode(raw),shared=RosterShare.decode(RosterShare.encode(raw,r));
 shared.entries.forEach(e=>e.id=Roster.uuid());
 for(const saved of [shared,JSON.parse(JSON.stringify(raw))]){
  const copy=Roster.decode(saved);
  assert.equal(copy.renown,6);assert.deepEqual(saved.scenario,raw.scenario);
  assert.equal(copy.total,r.total);assert.equal(warnings(copy),warnings(r));
  assert.equal(copy.blocks[1].frame.name,'Север <Blue> & "Sky"');
  assert.match(Roster.format(saved,copy),/Север/);
  for(const custom of ["none","both"]){
   const prefs={...RosterReport.defaults,custom},blocks=RosterReport.build(saved,copy,prefs);
   const html=RosterReport.html(blocks,prefs);
   assert.match(html,/class="report-squad"/);assert.doesNotMatch(html,/<Blue>/);
   for(const body of [html,...["txt","md","bbcode"].map(kind=>RosterReport.text(blocks,prefs,kind))]){
    assert.equal(body.includes("Север"),custom==="both");assert.match(body,/Escort Squadron 5/);assert.match(body,/Sword/);
   }
  }
 }
 for(const squadronNames of [null,[],{e5:123},{bad:"x"},{e5:"a".repeat(101)},{e5:"a\nb"}])
  assert.throws(()=>Roster.decode({...raw,squadronNames}),/squadron names/);
 Squadrons.rename(raw,"e5"," ");assert.equal(raw.squadronNames,undefined);
});

test("Group rulings 1–3 · reserves and Support are independent, including reserve battlecruisers",()=>{
 const lunar=[ship("Lunar",{"Fleet Admiral (Ld 8)":1}),"Lunar","Lunar"];
 for(const [extra,needed,available] of [
  [["Endeavour","Emperor"],3,4],
  [["Endeavour","Mars","Overlord"],4,4],
  [["Armageddon"],2,3]
 ]){
  const r=tour("gothic",[...lunar,...extra]);
  assert.equal(quota(r).spent,3);
  assert.deepEqual(r.tournament.support,[{name:"Regular cruisers",needed,available}]);
  assert.doesNotMatch(warnings(r),/§2\.10|p\. 45|Grand Cruisers|Battleships/);
 }
 // The reserve contributes Support, but does not open a new reserve slot.
 const tooMany=tour("gothic",[...lunar,"Endeavour","Armageddon"]);
 assert.equal(quota(tooMany).support,3);assert.equal(quota(tooMany).spent,6);
 assert.match(warnings(tooMany),/p\. 45/);
 // A reserve Armageddon still needs two cruisers, and can itself support Emperor.
 const crowded=tour("gothic",[...lunar,"Armageddon","Emperor"]);
 assert.match(warnings(crowded),/§2\.10.*need 4, have 3/);
 assert.doesNotMatch(warnings(tour("gothic",[...lunar,"Lunar","Armageddon","Emperor"])),/§2\.10/);
});
test("Group ruling 4 · Tau allies use a shared quota without spending tournament Support",()=>{
 const trio=["Explorer","Hero","Merchant"],protector=ship("Protector",{Assault:1});
 for(const ally of ["Bastion","Stronghold"]){
  const fleet=tour("commerce",[...trio,ally]);
  assert.deepEqual(Fleet.tauDemiurg(fleet),{capital:3,taken:1,limit:1});
  assert.doesNotMatch(warnings(fleet),/Demiurg|§2\.10/);
  const supported=tour("commerce",[...trio,protector,ally]);
  assert.deepEqual(supported.tournament.support,[{name:"Hero / Merchant",needed:2,available:2}]);
  assert.doesNotMatch(warnings(supported),/Demiurg|§2\.10/);
  assert.match(Reference.summary(supported).join(" "),/Demiurg · Tau Capital Ships 4 · taken 1 · free 0/);
 }
 for(const [a,ships] of [["commerce",trio],["protection",[protector,protector,protector]]]){
  const over=tour(a,[...ships,"Bastion","Stronghold"]);
  assert.match(warnings(over),/Demiurg · 2 \/ 1/);
  assert.doesNotMatch(warnings(over),/§2\.10/);
  assert.match(warnings(build(a,[...ships.slice(0,2),"Bastion"])),/Demiurg · 1 \/ 0/);
  assert.doesNotMatch(warnings(tour(a,[...ships,...ships,"Bastion","Stronghold"])),/Demiurg|§2\.10/);
 }
 assert.match(warnings(tour("commerce",["Merchant","Hero",protector,"Bastion"])),/§2\.10.*need 3, have 2/);
});
test("BBGM 121, 203 · Obscurus can buy a Repulsive shield but not Bringer of Despair",()=>{
 const f=find("obscurus","Repulsive","borrow");
 assert.ok(!f.options.some(o=>o.name==="45cm dorsal lances"));
 assert.ok(!find("obscurus","Murder","borrow").options.some(o=>o.name==="Lance gun decks"));
 const raw=campaignFleet("obscurus","Repulsive",{"Additional shield":1},{campaign:false,tournamentRules:true});
 const r=Roster.decode(raw),e=r.entries[0];
 assert.equal(e.total,245);assert.equal(Reference.stats(e)[3],"3");
 assert.equal(Reference.arms(e).find(w=>w[0].includes("Dorsal"))[1],"30cm");
 assert.doesNotMatch(warnings(r),/§2\.11|Named variant/);
 const copy=RosterShare.decode(RosterShare.encode(raw,r));copy.entries[0].id=Roster.uuid();
 assert.equal(Roster.decode(copy).total,245);
 const native=build("black",[ship("Repulsive",{"Additional shield":1,"45cm dorsal lances":1})]).entries[0];
 assert.equal(native.total,255);assert.equal(Reference.stats(native)[3],"3");
 assert.equal(Reference.arms(native).find(w=>w[0].includes("Dorsal"))[1],"45cm");
});
test("Cross-faction variants · named upgrades stay local, class and mandatory options remain available",()=>{
 const available=(a,id,name,mode)=>{
  const f=find(a,id,mode),o=f.options.find(o=>o.name===name);
  return !!o&&Roster.maximum(o,{form:f,counts:f.options.map(()=>0)},{army:a})>0;
 };
 for(const [id,name] of [["Mars","Targeting Matrix"],["Exorcist","30cm batteries"],
  ["Overlord","Extra turrets"],["Dominator","Hammer of Justice"],["Lunar","Nova Cannon"],
  ["Tyrant","Nova Cannon"],["Tyrant","45cm weapon batteries"],["Dauntless","Prow torpedoes"],["Cobra","Widowmakers"]]){
  assert.ok(available("gothic",id,name),id);
  for(const a of ["dominion","mechanicus","traders"])assert.equal(available(a,id,name),false,a+"/"+id);
 }
 assert.ok(available("armageddon","Overlord","Extra turrets","reserve"));
 assert.ok(available("mechanicus","Overlord","Fleet Matrix Relay","reserve"));
 assert.ok(available("dominion","Lunar","Power Ram","reserve"));
 assert.ok(available("gothic","mLunar","Nova Cannon","mech"));
 assert.ok(available("traders","Repulsive","Additional shield","reserve"));
 assert.ok(!available("traders","Despoiler","Prow torpedoes","reserve"));
 assert.ok(!available("traders","Murder","Lance gun decks","reserve"));
 assert.ok(!available("dominion","Repulsive","Additional shield","venerable"));
 assert.equal(Fleet.q(build("xenos",["Dauntless"]).entries[0],"Prow torpedoes"),1);
 assert.doesNotMatch(warnings(tour("dominion",[ship("Overlord",{"Fleet Matrix Relay":1},"reserve")])),/§2\.11/);
 const saved=campaignFleet("traders","Repulsive",{"45cm dorsal lances":1},{campaign:false});
 const old=RosterShare.decode(RosterShare.encode(saved,Roster.decode(saved)));old.entries[0].id=Roster.uuid();
 assert.match(warnings(Roster.decode(old)),/Named variant Bringer of Despair/);
 old.entries[0].choices.find(c=>c[0]==="45cm dorsal lances")[1]=0;
 assert.doesNotMatch(warnings(Roster.decode(old)),/Named variant/);
});

test("BBGM 368–369 · campaign sizes, point ceilings, old custom limits and restored skirmish purchases",()=>{
 assert.deepEqual(Object.keys(Campaign.sizes),["300","750","1000","1250"]);
 const raw=campaignFleet("gothic","Lunar",{"Solar Admiral (Ld 10)":1,"+2 re-rolls":1});
 raw.entries.push({...structuredClone(raw.entries[0]),id:Roster.uuid()});
 for(const budget of [300,750,1000,1250,1510]){
  raw.budget=budget;
  const before=structuredClone(raw),r=Roster.decode(raw);
  assert.deepEqual(raw,before);
  assert.equal(r.total,360);
  assert.equal(r.budget,budget);
  assert.equal(r.entries.some(e=>e.player),budget>=1250);
  assert.equal(/Select a limit/.test(warnings(r)),budget===1510);
  assert.equal(r.total>budget,budget===300);
  if(budget===300)assert.match(warnings(r),/60/);
  const copy=RosterShare.decode(RosterShare.encode(raw,r));
  copy.entries.forEach(e=>e.id=Roster.uuid());
  assert.equal(copy.budget,budget);
  assert.equal(Roster.decode(copy).total,360);
  assert.doesNotMatch(Roster.format(raw,r),/Solar Admiral|\+2 re-rolls/);
  assert.equal(Roster.decode({...copy,campaign:false}).total,810);
 }
});
test("BBGM 369 · Reserve Fleet permits an unsupported Grand Cruiser only in the campaign preset",()=>{
 for(const a of ["gothic","bastion"]){
  const r=build(a,["Avenger"],300,{campaign:true});
  assert.equal(warnings(r),"");
  assert.equal(r.total,210);
  assert.equal(Reference.quota(r),"");
  assert.match(warnings(build(a,["Avenger"],300)),/Grand Cruisers/);
  assert.match(warnings(build(a,["Avenger"],750,{campaign:true})),/Grand Cruisers/);
 }
});
test("BBGM 369 · Raiding Fleet counts actual escort squadrons, not hulls or visible rows",()=>{
 const raid=items=>build("gothic",items,750,{campaign:true});
 const wings=[...numbered(3,"Cobra",1),...numbered(3,"Cobra",2)];
 assert.equal(warnings(raid(["Lunar",...wings])),"");
 assert.match(warnings(raid(wings)),/at least one capital ship/);
 assert.match(warnings(raid(["Lunar",...numbered(6,"Cobra",1)])),/3 escorts · 1 \/ 2/);
 assert.match(warnings(raid(["Lunar",...numbered(3,"Cobra",1),...numbered(2,"Cobra",2)])),/3 escorts · 1 \/ 2/);
 assert.equal(raid(["Lunar",...squad(9,"Cobra")]).squadrons.largeEscortUnits,2);
});
test("BBGM 368–369 · Patrol and Battlefleet flagships, minimums and raiders",()=>{
 const patrol=(a,items)=>build(a,items,1000,{campaign:true});
 assert.match(warnings(patrol("gothic",["Lunar"])),/Battleship or Grand Cruiser/);
 const navy=patrol("gothic",["Lunar","Lunar","Lunar","Emperor"]);
 assert.equal(warnings(navy),"");
 assert.ok(navy.entries[3].flagship);assert.ok(navy.noPlayer);
 assert.equal(warnings(patrol("xenos",["Blackship"])),"");
 assert.ok(patrol("dark",["Torture"]).entries[0].player);
 assert.match(warnings(build("dark",["Torture"],1250,{campaign:true})),/Pure raiding/);
 const battle=items=>build("gothic",items,1250,{campaign:true});
 assert.equal(warnings(battle(squad(5,"Lunar"))),"");
 assert.match(warnings(battle(squad(4,"Lunar"))),/4 \/ 5/);
 assert.match(warnings(battle(squad(2,"Lunar"))),/3 capital ships/);
});
test("BBGM 369 · only awarded officers serve outside the player's flagship",()=>{
 for(const [a,id,option] of [["gothic","Lunar","Fleet Admiral (Ld 8)"],["black","Carnage","Chaos Lord"],
    ["black","Carnage","Warmaster (Ld 8)"],["nemesis","Carnage","Renegade Captain"]]){
  const raw=campaignFleet(a,id,{[option]:1},{budget:750});
  const base=Roster.decode(raw),ship=base.entries[0];
  assert.equal(base.total,ship.form.cost);
  assert.equal(Fleet.q(ship,option),0);
  raw.entries[0].appeals=[option];
  const r=Roster.decode(raw);
  assert.equal(r.total,base.total);
  assert.match(Roster.composition(r.entries[0],r),/Appeals/);
  assert.ok(Roster.decode({...raw,campaign:false}).total>base.total);
 }
});

test("BBGM 374 · a Fleet Commander Appeal needs an unled Patrol or Raiding Fleet flagship",()=>{
 const raw=campaignFleet("gothic","Lunar",{"Admiral (Ld 9)":1});
 raw.entries[0].appeals=["Admiral (Ld 9)"];
 for(const budget of [300,750,1000,1250]){
  const r=Roster.decode({...raw,budget});
  assert.equal(r.total,180);
  assert.equal(warnings(r).includes("p. 374"),budget===300||budget===1250);
 }
});

test("Campaign command still applies to the whole fleet without a purchased rank",()=>{
 const raw=campaignFleet("black","Carnage",{}, {god:"Khorne",renown:6});
 raw.entries.push(campaignFleet("black","Devastation").entries[0]);
 raw.entries[0].player=true;
 const r=Roster.decode(raw);
 assert.equal(Fleet.commander(r.entries[0]).name,"Exalted Champion of Khorne");
 assert.ok(r.entries.every(e=>e.khorneFleet));
 assert.match(warnings(r),/Khorne · no Devastation/);
});

test("Catalogue · one VBB Vengeance, one Bastion and only native Tau allies, old sections still open",()=>{
  const read=(a,section,name,choices=[])=>{
    const raw=Roster.create(a);
    raw.entries.push({section,name,id:Roster.uuid(),choices});
    const old=Roster.decode(raw),saved=RosterShare.decode(RosterShare.encode(raw,old));
    saved.entries[0].id=Roster.uuid();
    const r=Roster.decode(saved);
    assert.equal(r.total,old.total);
    assert.equal(warnings(r),warnings(old));
    return r;
  };
  for(const a of ["crusade","dominion"]){
    const ships=Fleet.fleets[a].filter(f=>f.mode==="venerable"&&f.name.includes("Vengeance"));
    assert.deepEqual(ships.map(f=>f.id),["Vengeance"]);
    const r=read(a,"Venerable Battle Barges","VBB · Chaos Vengeance",[["Terminator Boarding Party",1]]);
    assert.equal(r.entries[0].form.id,"Vengeance");assert.equal(r.total,280);
  }
  for(const [a,forms] of Object.entries(Fleet.fleets)){
    assert.ok(forms.filter(f=>f.id==="Bastion").length<=1,a);
    if(!find(a,"Bastion","demi"))continue;
    const r=read(a,"Allied vessels","Demiurg Bastion");
    assert.equal(r.entries[0].form.mode,"guest");
    assert.match(warnings(r),/Rogue Trader/);
    assert.doesNotMatch(warnings(build(a,["Bastion"],1250)),/Rogue Trader · 1 cruiser/);
  }
  for(const a of ["commerce","protection"])for(const id of ["Bastion","Stronghold","Kroot"]){
    const matches=Fleet.fleets[a].filter(f=>f.id===id);
    assert.deepEqual(matches.map(f=>f.mode),["merc"]);
    const r=read(a,"Allied vessels",matches[0].name);
    assert.equal(r.entries[0].form.mode,"merc");
    assert.doesNotMatch(warnings(r),/Rogue Trader/);
    if(id!=="Kroot")assert.match(warnings(r),/Demiurg · 1 \/ 0/);
  }
  assert.deepEqual(Fleet.fleets.pirates.filter(f=>f.race==="RT"&&"CL".includes(f.type)).map(f=>f.id),["Exploration"]);
  const old=read("pirates","Cruisers","RT Lunar",[["Pirate Captain",1]]);
  assert.equal(old.total,245);assert.match(warnings(old),/retired RT/);
});

test("Bastion unlocks reserves without spending a slot or supporting battleships",()=>{
  for(const [a,id,home] of [["gothic","Endeavour","Lunar"],["mechanicus","Lunar","mLunar"]]){
    const r=build(a,[home,"Bastion","Bastion",id],1250);
    const v=quota(r);
    assert.deepEqual([v.support,v.n,v.spent,v.free],[3,1,3,0]);
    assert.doesNotMatch(warnings(r),/eligible hulls required|Imperial Navy reserves/);
    assert.match(warnings(build(a,[home,"Bastion",id],1250)),/eligible hulls required/);
  }
  const short=tour("gothic",["Lunar","Bastion","Bastion","Emperor"]);
  assert.match(warnings(short),/§2\.10.*need 3, have 1/);
  const rt=build("traders",[...squad(5,"Exploration"),"Transport","Bastion","Lunar","Lunar"],3000);
  assert.equal(quota(rt).support,6);assert.equal(Fleet.traderSlots(rt).limit,1);
  assert.doesNotMatch(warnings(rt),/eligible hulls required/);
});

test("Tournament · purchased refits, allied Mimic Engines and Tyranid Vanguard",()=>{
  for(const [a,id,mode,cost] of [["dark","Torture","native",20],["traders","Succubus","reserve",20],
    ["dark","Corsair","native",5],["traders","Corsair","aux",5],["pirates","Corsair","xeno",5]]){
    const r=tour(a,[ship(id,{"Mimic Engine":1},mode)]);
    assert.equal(r.total,find(a,id,mode).cost+cost);
    assert.doesNotMatch(warnings(r),/§2\.11|Mimic Engine/);
  }
  const list=n=>tour("vanguard",Array.from({length:n},(_,i)=>squad(6,"Kraken",{"Massive claws":1,Squadron:i+1})).flat());
  assert.equal(list(5).tournament.minCapital,0);
  assert.doesNotMatch(warnings(list(5)),/§2\.6/);
  assert.match(warnings(list(4)),/§2\.6.*4 \/ 5/);
  assert.match(warnings(tour("hive",["Hive"])),/§2\.6.*Capital ships · 1 \/ 3/);
});

test("Transport squadrons and batch equipment · individual choices and shared skill",()=>{
  for(const id of ["Transport","Q","Carrier","Freighter"]){
    const raw=Roster.create("traders"),f=find("traders",id);
    Roster.addEscorts(raw,f,3,{Squadron:4});
    const r=Roster.decode(raw);
    assert.equal(r.squadrons.frames.get("e4").size,3);
    assert.equal(r.squadrons.rtCount,0);
    assert.equal(r.total,3*f.cost);
  }
  const mixed=build("traders",["Transport","Q","Freighter"]);
  assert.equal(mixed.squadrons.frames.get("a1").size,3);
  assert.match(warnings(build("traders",numbered(7,"Transport",2))),/2–6/);
  assert.throws(()=>Roster.addEscorts(Roster.create("traders"),find("traders","Conveyor"),2));
  for(const [a,id,choices,option] of [["gothic","Cobra",{Widowmakers:1},"Widowmakers"],
    ["dark","Corsair",{Impaler:1,"Mimic Engine":1},"Mimic Engine"],["traders","Cargo",{"Random Navy Crew Skill":1},"Random Navy Crew Skill"]]){
    const raw=Roster.create(a),form=find(a,id);
    Roster.addEscorts(raw,form,3,{...choices,Squadron:7});
    const r=Roster.decode(raw);
    assert.ok(r.entries.every(e=>Fleet.q(e,option)));
    assert.equal(r.total,3*form.cost+(id==="Cargo"?10:id==="Corsair"?15:0));
  }
});

test("Ordo Xenos · Imperial reserve cruisers may add a dorsal bombardment cannon",()=>{
  for(const id of ["Lunar","Gothic"]){
    const e=build("xenos",[ship(id,{"Dorsal bombardment cannon":1},"reserve")]).entries[0];
    assert.equal(e.total,190);
    assert.deepEqual(Reference.arms(e).at(-1),["Dorsal Bombardment Cannon","30cm","3","L/F/R"]);
    assert.ok(!find("gothic",id).options.some(o=>o.name==="Dorsal bombardment cannon"));
  }
  assert.ok(!find("xenos","Punisher","reserve").options.some(o=>o.name.includes("bombardment")));
});

test("Tau · binary configuration choices still decode from old flags with matching profiles and hooks",()=>{
  for(const [id,flag,name,alt] of [["Merchant","Ion cannons","Ke’lshan","Dal’yth"],["Hero","Tolku configuration","Vash’ya","Tolku"],
    ["Explorer","Bor’kan configuration","Vash’ya","Bor’kan"]]){
    const form=find("commerce",id);
    assert.equal(form.options.find(o=>o.name===flag).group,"Configuration");
    const a=build("commerce",[id]),b=build("commerce",[ship(id,{[flag]:1})]);
    assert.equal(a.total,b.total);
    assert.ok(Roster.composition(a.entries[0],a).includes(name));
    assert.ok(Roster.composition(b.entries[0],b).includes(alt));
    assert.notDeepEqual(Reference.arms(a.entries[0]),Reference.arms(b.entries[0]));
    if(id==="Merchant"){
      assert.equal(Squadrons.hooks(a.entries[0])[1],2);
      assert.equal(Squadrons.hooks(b.entries[0])[1],0);
    }
  }
});

test("Bases · fixed hull exceptions, current HP and shields, zero-cost manual choice and export",()=>{
  for(const [a,id,opts] of [["corsairs","Void",{}],["protection","Custodian",{}],["waaagh","Grunt",{}],
    ["gothic","Emperor",{}],["black","Repulsive",{"Additional shield":1}],["commerce","Kroot",{"+2 HP":1}],
    ["commerce","Kroot",{"+1 Shield":1}],["black","Repulsive",{Nurgle:1}]]){
    const r=build(a,[ship(id,opts)]);
    assert.ok(Reference.baseRule(r.entries[0]),id);
    assert.match(Roster.composition(r.entries[0],r),/Large base 60mm/);
  }
  const raw=campaignFleet("gothic","Lunar",{"Large base":1},{campaign:false});
  Roster.add(raw,"Cruisers",find("gothic","Lunar"));
  const r=Roster.decode(raw);
  assert.equal(r.total,360);assert.equal(r.groups.length,2);
  assert.equal(Reference.largeBase(r.entries[1]),false);
  assert.equal(Reference.baseRule(r.entries[0]),"");
  const shared=RosterShare.decode(RosterShare.encode(raw,r));
  shared.entries.forEach(e=>e.id=Roster.uuid());
  const copy=Roster.decode(shared);
  assert.equal(Reference.largeBase(copy.entries[0]),true);
  assert.match(Roster.format(shared,copy),/Large base 60mm/);
  assert.match(RosterReport.html(RosterReport.build(shared,copy,RosterReport.defaults),RosterReport.defaults),/Large base 60mm/);
});

test("BBGM 287 · each chosen Skwadron uses its own Warlord and re-rolls",()=>{
 const group=(n,extra=0)=>[
  ship("Kill",{Skwadron:n,Warlord:1,"+1 re-roll":extra}),
  ...squad(3,"Brute",{Skwadron:n,Squadron:n})
 ];
 const move=(no,extra=0)=>build("clanz",[
  ...group(3,extra),...group(8),ship("Basha",{Skwadron:3,Gunz:1}),ship("Basha",{Skwadron:no,Gunz:1})
 ],1000);
 const split=move(8);
 assert.equal(warnings(split),"");
 assert.equal(split.squadrons.frames.get("k3").size,5);
 assert.equal(split.squadrons.frames.get("k8").size,5);
 const over=move(3);
 assert.equal(over.squadrons.frames.get("k3").size,6);
 assert.match(warnings(over),/Skwadron 3 · 1 Tiddla/);
 assert.equal(warnings(move(3,1)),"");
 // Two Big Ships may satisfy two separate choices. A single Big Ship cannot.
 assert.equal(warnings(move(8,1)),"");
 assert.match(warnings(build("clanz",[...group(3,1),...group(8)],1000)),/Skwadron 3 · 1 Tiddla \+ 2 choices/);
 assert.match(warnings(move(7)),/Skwadron 7 · 1 Warlord/);
});

test("Ordering · keep the flagship, its whole squadron and internal numbering first",()=>{
 const raw=Roster.create("gothic","Display",2000);
 for(const id of ["Cobra","Gothic","Firestorm","Lunar","Emperor","Mars"]){
  const form=find(raw.army,id),item=Roster.add(raw,form.section,form);
  if(["Cobra","Firestorm","Lunar","Gothic"].includes(id))item.choices.find(c=>c[0]==="Squadron")[1]=4;
  if(id==="Lunar")item.choices.find(c=>c[0]==="Fleet Admiral (Ld 8)")[1]=1;
 }
 const expected={
  asc:["Lunar","Gothic","Cobra","Firestorm","Mars","Emperor"],
  desc:["Lunar","Gothic","Emperor","Mars","Firestorm","Cobra"],
  type:["Lunar","Gothic","Emperor","Mars","Cobra","Firestorm"]
 };
 const before=JSON.stringify(raw.entries),initial=Roster.decode(raw);
 for(const [sort,ids] of Object.entries(expected)){
  raw.sort=sort;
  const r=Roster.decode(raw);
  assert.equal(r.total,initial.total);
  assert.equal(JSON.stringify(raw.entries),before);
  assert.equal(r.blocks[0].frame.key,"c4");
  assert.ok(r.groups[0][0].flagship);
  assert.deepEqual(r.groups.map(g=>g[0].form.id),ids);
  assert.deepEqual(r.blocks.flatMap(b=>b.rows.map(row=>row.i)),[0,1,2,3,4,5]);
  const saved=RosterShare.decode(RosterShare.encode(raw,r));
  saved.entries.forEach(e=>e.id=Roster.uuid());
  assert.equal(saved.sort,sort);
  assert.equal(Roster.format(saved,Roster.decode(saved)),Roster.format(raw,r));
 }
 assert.throws(()=>Roster.decode({...raw,sort:"other"}),/Invalid ship order/);
});
test("Ordering · nested Skwadrons stay together and the frame with the flagship leads",()=>{
 const items=[...squad(3,"Brute",{Skwadron:9,Squadron:1}),ship("Basha",{Warlord:1,Gunz:1,Skwadron:9}),
  ...squad(3,"Brute",{Skwadron:2,Squadron:3}),ship("Kill",{Skwadron:2,Warlord:1})];
 for(const sort of [undefined,"type","asc","desc"]){
  const r=build("clanz",items,1000,{sort});
  assert.ok(r.groups[0][0].flagship);
  assert.deepEqual(r.blocks.map(b=>b.clan.no),[2,2,9,9]);
  assert.equal(r.squadrons.frames.get("e3").size,3);
 }
});
test("Inline scenario purchases · single choices, price and category, changes to assault transports",()=>{
 const raw=Roster.create("gothic"),r=Roster.decode(raw);
 const controls=Scenarios.controls(r,"defence",{},s=>s);
 assert.match(controls,/type="checkbox" data-scenario="station"/);
 assert.match(controls,/type="number"[^>]+data-scenario="mine"/);
 raw.scenario={id:"defence",station:1,air:1,mine:1};
 for(const [sort,first] of [["asc","Orbital Mine"],["desc","Space Station"],["type","Orbital Mine"]]){
  const list=Roster.decode({...raw,sort});
  assert.equal(list.reminders[1],"1 × "+first);
  assert.equal(list.total,125);
 }
 const marine=Roster.create("crusade");
 marine.scenario={id:"assault",small:2};
 const strike=find("crusade","Strike");
 Roster.add(marine,strike.section,strike);
 assert.doesNotMatch(Roster.decode(marine).reminders.join(" "),/2 × 1–3/);
 marine.entries.pop();
 assert.match(Roster.decode(marine).reminders.join(" "),/2 × 1–3/);
});
test("Legacy combined mode · campaign wins across JSON and shared links",()=>{
 const raw={...Roster.create("gothic"),campaign:true,renown:12};
 const r=Roster.decode(raw);
 assert.equal(r.tournament,undefined);
 for(const copy of [Roster.portable(raw),RosterShare.decode(RosterShare.encode(raw,r))]){
  assert.ok(copy.campaign);assert.equal(copy.renown,12);assert.ok(!copy.tournamentRules);
 }
});
