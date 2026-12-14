const fs=require("fs"),vm=require("vm"); for(const name of ["i18n","engine","ships","fleets","reference","roster-share","roster-report"])vm.runInThisContext(fs.readFileSync("docs/"+name+".js","utf8"),{filename:name});
I18n.select("en");
const assert=require("node:assert/strict");
const test=require("node:test");
const find=(a,id,m)=>Fleet.fleets[a].find(f=>f.id===id&&(!m||m===f.mode));
function build(a,items){
 const raw=Roster.create(a,"Battlefleet · тест",10000);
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
  const r=build("gothic",[...native,id]);
  assert.equal(r.total,id==="Vengeance"?860:875);
  assert.equal(warnings(r),"");
  assert.equal(quota(r).free,0);
 }
 const illegal=build("gothic",[...native,"Vengeance","Armageddon"]);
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
 const g=build("gothic",["Lunar","Lunar","Lunar","Invincible"]);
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
 const v=build("dominion",[["Mars","venerable"],"Strike","Strike",["Mars","reserve"]]);
 assert.equal(v.total,865);
 assert.equal(quota(v).support,3);assert.equal(quota(v).spent,3);
 assert.match(warnings(v),/Venerable/);
 assert.ok(!v.entries[0].form.options.some(o=>o.name==="Targeting Matrix"));
});
test("BBGM 216–228 · Chaos auxiliary hulls and caps",()=>{
 for(const id of ["Hecate","Hellfire","Pagan","Heretic","Schismatic","Unbeliever","Apostate"]){
  assert.equal(find("black",id).mode,"reserve");assert.ok(!find("legion",id));
 }
 assert.match(warnings(build("black",["Heretic","Pagan"])),/Heretic/);
 assert.doesNotMatch(warnings(build("black",["Pagan"])),/Pagan/);
 assert.match(warnings(build("black",Array(4).fill("Apostate"))),/Apostate/);
 assert.match(warnings(build("black",[["Devastation","native",{"Warmaster (Ld 8)":1,Khorne:1}]])),/Khorne/);
 assert.equal(build("legion",[["Carnage",null,{Daemonship:1}]]).total,200);
});
test("BBGM 244, 251 · Eldar Hero must lead mixed fleet",()=>{
 const mixed=["Shadow","Shadow","Shadow","Wraithship"];
 assert.match(warnings(build("corsairs",mixed)),/Hero required/);
 const r=build("corsairs",[["Shadow",null,{"Eldar Hero":1,"+1 re-roll":1}],"Shadow","Shadow",["Wraithship",null,{"Weapons battery":1,Torpedoes:1}]]);
 assert.equal(warnings(r),"");assert.equal(r.total,990);
});
test("skirmish points, command thresholds, options and escorts",()=>{
 assert.equal(warnings(build("gothic",["Lunar","Lunar","Tyrant","Tyrant"])),"");
 assert.match(warnings(build("gothic",["Lunar","Lunar","Dictator","Dictator"])),/Commander/);
 assert.match(warnings(build("gothic",["Cobra"])),/Squadron/);
 assert.equal(warnings(build("gothic",["Cobra","Sword"])),"");
 assert.equal(build("gothic",[["Lunar",null,{"Nova Cannon":1,"Power Ram":1}]]).total,205);
 assert.equal(build("vanguard",[["Kraken",null,{Torpedoes:1}]]).total,30);
 assert.equal(build("hive",[["Kraken",null,{Torpedoes:1}]]).total,40);
 assert.match(warnings(build("hive",["Hive"])),/Prow/);
 assert.match(warnings(build("protection",["Orca"])),/hooks/);
 assert.equal(warnings(build("harvest",["Scythe","Reaper","Cairn"])),"");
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
 const merc=build("gothic",[["Bastion","demi"],"Lunar"]);
 assert.match(warnings(merc),/50%/);assert.equal(quota(merc).support,1);
 const kroot=build("commerce",[["Kroot","merc",{"+2 HP":2,"+15cm range":1}]]);
 assert.equal(kroot.total,210);assert.equal(Reference.stats(kroot.entries[0])[0],"Special/14");
});
