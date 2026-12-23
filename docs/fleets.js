"use strict";
// BBGM fleet tables override NewRecruit prices. Each hull has its own stable key.
// Row format: key, type, BBGM cost, profile page (suffix = second profile), display name.
const BBGM = "https://drive.google.com/file/d/1KrvmOR6g0i24U7q6cZzXePnXXFK-O9G-/view";
const ARMY_INDEX = {};
const tr = (ru,en) => I18n.language === 'ru' ? ru : en;
const Fleet = (() => {
const hulls={}, tables={}, fleets={}, donors={};
const types={B:"Battleships",G:"Grand Cruisers",H:"Battlecruisers & Heavy Cruisers",C:"Cruisers",L:"Light Cruisers",E:"Escorts",X:"Special",T:"Transports"};
const pool=t=> "GHCL".includes(t)?"C":t;
const keys=s=>s.trim().split(/\s+/).filter(Boolean);
const norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,"");
function ships(race,source,rows){
 for(const row of rows.trim().split("\n")){
  const [id,type,value,page,...parts]=keys(row);
  const title=parts.join(" ")||id;
  const term=norm(({Cairn:"Cairn",Scythe:"Scythe",Hammer:"Hammer",Hulk:"Ork Hulk"})[id]||title.replace(/^(AM |RSV |GK |CSM |RT )/,""));
  const match=Object.entries(NR_SHIPS).filter(([,v])=>v[0]===source&&norm(v[1]).includes(term)&&!(id==='Shadow'&&v[1].includes('Shadowhunter')))
    .sort((a,b)=>a[1][1].length-b[1][1].length)[0];
  const base=match?.[1][2];
  if(hulls[id])throw Error(id);
  hulls[id]={id,type,race,page,name:title,nr:match?.[0],cost:base===Number(value)?base:Number(value)};
 }
}
ships("IN","Imperium",`
Apocalypse B 365 98
Emperor B 365 99
Retribution B 345 100
Oberon B 335 101
Vengeance G 230 102
Exorcist G 230 103
Avenger G 210 104
Mars H 270 105
Armageddon H 245 106
Overlord H 235 107
Dictator C 220 108
Dominator C 190 109
Tyrant C 185 110
Lunar C 180 111
Gothic C 180 112
Defiant L 130 113
Endeavour L 120 114
Endurance L 120 114b
Dauntless L 110 115
Firestorm E 40 115b
Sword E 35 116
Falchion E 35 116b
Cobra E 30 117
Invincible B 350 122
Furious G 270 123
Governor G 270 124
Goliath G 250 125
Serpent H 270 126 Long Serpent
Chalice H 255 127
Jovian H 250 128
Firedagger E 35 129
Viper E 35 129b`);
ships("AM","Adeptus_Mechanicus",`
Ark B 415 134 Ark Mechanicus · Omnissiah’s Victory
mEmperor B 400 135 AM Emperor
mRetribution B 380 136 AM Retribution
mOberon B 370 137 AM Oberon
mDictator C 255 138 AM Dictator
mTyrant C 220 139 AM Tyrant
mLunar C 215 140 AM Lunar
mGothic C 215 141 AM Gothic
mDefiant L 140 142 AM Defiant
mEndeavour L 135 143 AM Endeavour
mEndurance L 135 144 AM Endurance
mNova E 45 145b AM Nova
mFirestorm E 40 145 AM Firestorm
mGladius E 40 146b AM Gladius
mSword E 35 146 AM Sword
mFalchion E 35 147 AM Falchion
mHunter E 35 147b AM Hunter
mCobra E 30 148 AM Cobra`);
ships("SM","Space Marines",`
Seditio B 460 155 Seditio Opprimere · Ultramarines
Barge B 425 156 Battle Barge
Strike C 145 157 Strike Cruiser
Vanguard C 130 158 Vanguard Cruiser
Nova E 50 159
Gladius E 45 159b
Hunter E 40 160
rFirestorm E 45 115b RSV Firestorm
rSword E 40 116 RSV Sword
rFalchion E 40 116b RSV Falchion
rCobra E 35 117 RSV Cobra`);
ships("IQ","Inquisition",`
Blackship C 270 166 Inquisition Blackship
Punisher C 180 167 Arbites Punisher
gBarge B 420 173 GK Battle Barge
Slayer C 185 174 Daemon Slayer
gStrike C 160 175 GK Strike Cruiser`);
ships("RT","Pirates and Wolf Packs",`
Fraal B 250 180 Fraal Battleship
Exploration C 185 181
tEndeavour L 110 114 RT Endeavour
tLunar C 195 111 RT Lunar
tCarnage C 195 210 RT Carnage
tTyrant C 185 110 RT Tyrant
tMurder C 185 211 RT Murder
tDauntless L 125 115 RT Dauntless
Xenos E 50 182 Xenos Vessel
Recommissioned E 30 183 Recommissioned Escort
tIconoclast E 30 215 RT Iconoclast
Cargo E 20 184 Cargo Vessel
Transport T 10 340
Freighter T 20 343b Armed Freighter
Carrier T 60 343 Escort Carrier
Q T 60 344 Q-Ship
Conveyor T 200 342 High Conveyor`);
ships("CH","Chaos",`
Fortress X 750 195 Activated Blackstone Fortress
Killer B 505 196 Planet Killer
Terminus B 430 198 Terminus Est
cBarge B 425 199 CSM Battle Barge
Despoiler B 400 200
Desolator B 300 201
Retaliator G 275 202
Repulsive G 230 203
cVengeance G 230 204 Chaos Vengeance
Executor G 210 205
Styx H 275 206
Hades H 200 207
Acheron H 190 208
Devastation C 190 209
Carnage C 180 210
Murder C 170 211
Slaughter C 165 212
cStrike C 145 213 CSM Strike Cruiser
Idolator E 45 214
Infidel E 40 214b
Iconoclast E 30 215
Dethroner B 405 218
Blasphemer B 360 219
Desecrator B 350 220
Hecate H 240 221
Hellfire H 215 222
Pagan L 135 223
Heretic L 130 224
Schismatic L 130 225
Unbeliever L 120 226
Apostate E 55 227`);
const legion={Despoiler:435,Desolator:330,Retaliator:310,Repulsive:260,cVengeance:255,Executor:235,Styx:310,Hades:225,Acheron:215,Devastation:225,Carnage:205,Murder:195,Slaughter:195};
ships("EL","Eldar",`
Void B 380 233 Void Stalker
Eclipse C 250 234
Shadow C 210 235
Aurora L 140 236
Solaris L 130 237
Hellebore E 75 238
Aconite E 65 238b
Nightshade E 40 239
Hemlock E 40 239b
Flame C 320 247 Flame of Asuryan
Dragonship C 260 248
Wraithship C 160 249
Shadowhunter E 40 250`);
ships("DE","Dark Eldar",`
Torture C 210 255
Succubus L 130 256
Corsair E 50 257`);
ships("OR","Orks",`
Gorbag B 310 271 Gorbag’s Revenge
Slamblasta B 295 272
Dethdeala B 275 273
Kroolboy B 270 274
Hammer H 245 275 Hammer Battlekroozer
Terror C 185 276 Terror Ship
Kill C 155 277 Kill Kroozer
Basha L 90 278 Basha Lite Kroozer
Onslaught E 40 279 Onslaught Attack Ship
Savage E 40 279b Savage Gunship
Ravager E 40 280 Ravager Attack Ship
Grunt E 30 280b Grunt Assault Ship
Brute E 25 281 Brute Ram Ship
Hulk X 600 282 Space Hulk
Rok X 60 284 Ork Rok`);
ships("TA","Tau",`
Explorer B 230 292
Hero C 180 293
Merchant C 105 294
Defender E 45 295
Messenger E 50 295b
Orca E 25 296
Custodian B 310 298
Protector C 190 299
Emissary L 130 300
Castellan E 50 301
Warden E 30 301b
Dhow E 45 307 Nicassar Dhow
Kroot X 145 308 Kroot Warsphere
Stronghold B 350 311 Demiurg Stronghold
Bastion C 230 312 Demiurg Bastion`);
ships("NE","Necron",`
Cairn B 500 319 Cairn Tombship
Reaper G 350 320 Reaper Grand Harvester
Scythe C 275 321 Scythe Harvest Ship
Shroud L 155 322
Jackal E 50 323
Dirge E 40 323b`);
ships("TY","Tyranid",`
Hive B 200 333 Hive Ship
Tyranid C 80 334 Tyranid Cruiser
Kraken E 25 335
Drone E 10 336 Escort Drone
Scout E 20 336b Vanguard Drone Ship`);
function list(id,race,name,page,ships) {
 ARMY_INDEX[id]={title:race+" – "+name,date:"BBGM · p. "+page,url:BBGM+"#page="+page,page};
 tables[id]=keys(ships);
 fleets[id]=[];
 for(const key of tables[id]) (donors[key]??=[]).push(id);
}
const navy="Imperial Navy",basic="Dictator Tyrant Lunar Gothic ",light="Defiant Endeavour Endurance ",frigs="Firestorm Sword Cobra";
const bastion="Apocalypse Emperor Retribution Vengeance Exorcist Avenger Mars Armageddon Overlord "+basic+light+"Dauntless "+frigs;
const sm="Barge Strike Vanguard Nova Gladius Hunter",rsv="rFirestorm rSword rFalchion rCobra";
const rt="Exploration tEndeavour", rtE="Xenos Recommissioned tIconoclast Cargo", rtAll="tLunar tCarnage tTyrant tMurder tDauntless "+rt;
const orks="Gorbag Slamblasta Dethdeala Kroolboy Hammer Terror Kill Basha Onslaught Savage Ravager Grunt Brute Hulk Rok";
const chaos=Object.keys(legion).join(" ")+" Idolator Infidel Iconoclast Fortress";
list("gothic",navy,"Gothic Sector",118,"Emperor Retribution Mars Overlord Dominator "+basic+"Dauntless "+frigs+" Invincible");
list("armageddon",navy,"Armageddon Sector",119,"Barge Apocalypse Emperor Oberon Mars Armageddon Strike "+basic+light+"Firestorm Falchion Nova Gladius Hunter rFirestorm rSword rCobra");
list("bastion",navy,"Bastion Fleets",120,bastion+" Invincible");
list("obscurus",navy,"Obscurus Reserve Fleet",121,bastion+" Invincible");
list("calixis",navy,"Calixis Sector",130,"Emperor Invincible Retribution Oberon Vengeance Exorcist Avenger Mars Serpent Chalice "+basic+light+"Dauntless Firestorm Falchion Cobra");
list("mechanicus","Adeptus Mechanicus","Explorator Fleet",149,Object.keys(hulls).filter(k=>hulls[k].race==="AM").join(" "));
list("crusade","Space Marines","Crusade Fleet",161,sm);
list("dominion","Space Marines","Dominion Fleet",162,sm+" "+rsv);
list("xenos","Inquisition","Ordo Xenos Expeditionary Force",170,"Blackship Dictator Dominator Tyrant Strike Defiant Endeavour Dauntless Gladius Firestorm Hunter Falchion Firedagger Cobra");
list("knights","Inquisition","Grey Knights",176,"gBarge Slayer gStrike Nova Gladius Hunter");
list("traders","Rogue Traders","Exploration Fleet",186,rtAll+" "+rtE+" Conveyor Carrier Q Transport Freighter");
list("pirates","Pirates","Pirates and Wolfpacks",188,rtAll+" Lunar Gothic Tyrant Dauntless Endeavour Endurance Defiant Carnage Murder Slaughter Strike Fraal Cobra Idolator Infidel Firestorm Sword Falchion Iconoclast Xenos Recommissioned Cargo Carrier Q Transport Freighter");
list("black","Chaos","13th Black Crusade",216,chaos+" Killer Dethroner Desecrator");
list("legion","Chaos","Chaos Space Marines",217,chaos+" Terminus cBarge cStrike");
list("nemesis","Chaos","Warhost Nemesis",228,"Dethroner Blasphemer Desolator Hecate Hades Acheron Devastation Carnage Murder Slaughter Pagan Heretic Schismatic Unbeliever Apostate Idolator Infidel Iconoclast");
list("corsairs","Eldar","Eldar Corsairs",244,"Void Eclipse Shadow Aurora Solaris Hellebore Aconite Nightshade Hemlock");
list("craft","Eldar","Craftworld Fleet",251,"Flame Dragonship Wraithship Shadowhunter");
list("dark","Dark Eldar","Dark Eldar Fleet",262,"Torture Succubus Corsair");
list("waaagh","Orks","Ork Waaagh!",286,orks);
list("clanz","Orks","Da Ork Clanz",287,orks);
list("protection","Tau","Commerce Protection Fleet",313,"Custodian Protector Emissary Messenger Castellan Warden Orca");
list("commerce","Tau","Commerce and Exploration Fleet",314,"Explorer Hero Merchant Protector Emissary Defender Messenger Castellan Warden Orca");
list("harvest","Necrons","Necron Harvest Fleet",324,"Cairn Reaper Scythe Shroud Jackal Dirge");
list("vanguard","Tyranids","Vanguard Fleet",337,"Scout Kraken");
list("hive","Tyranids","Hive Fleet",338,"Hive Tyranid Scout Drone Kraken");

const inLists=["gothic","armageddon","bastion","obscurus","calixis"];
const imperial=inLists.concat("mechanicus","crusade","dominion");
const ork=["waaagh","clanz"],tau=["protection","commerce"];
const distinct=a=>[...new Set(a)];
const navyShips=distinct(inLists.flatMap(f=>tables[f])).filter(k=>hulls[k].race==="IN" && parseInt(hulls[k].page)<122);
const regular=[...navyShips,...tables.black.filter(k=>parseInt(hulls[k].page)>=200 && parseInt(hulls[k].page)<216)];
const rtDonors=[...regular,...tables.mechanicus,...tables.dominion,...tables.corsairs,...tables.craft,...tables.dark,...tables.commerce,"Custodian"]
 .filter(k=>!keys("Orca Warden Ark").includes(k));
const aliases={csm:"Chaos Space Marine ships",demi:"Demiurg · p. 310",native:"",reserve:"Reserves",ally:"Allies",borrow:"Obscurus · Chaos reserves",mech:"Reserves · Mechanicus",marine:"Reserves · Space Marines",det:"Rogue Trader detachment",escort:"Rogue Trader escorts",merc:"Mercenaries",guest:"Allied vessels",venerable:"Venerable Battle Barges",het:"Ordo Hereticus",aux:"Auxiliaries",xeno:"Xenos freebooters",marshal:"Arbites · Marshal",blood:"Blood Axes",ta:"Tau reserves"};
const base=(fleet,id,mode="native")=>{
 const h=hulls[id];
 if(!h)throw Error(id);
 const section=aliases[mode]||types[h.type];
 const cost=mode==="venerable"&&id!=="Seditio"?h.cost+35:fleet==="legion"?(legion[id]||h.cost):h.cost;
 const name=(mode==="venerable"?"VBB · ":"")+h.name;
 const f={...h,cost,name,mode,section,fleet,options:[],sourceUrl:BBGM+"#page="+parseInt(h.page)};
 f.units=types[h.type]+" · "+(PROFILES[h.page]||[]).slice(0,2).join(" · ")+" · p. "+parseInt(h.page);
 fleets[fleet].push(f);
};
for(const fleet of Object.keys(tables)){
 const add=(mode,ids)=>distinct(typeof ids==="string"?keys(ids):ids).forEach(id=>base(fleet,id,mode));
 const reserve=ids=>add("reserve",ids.filter(k=>!tables[fleet].includes(k)));
 add("native",tables[fleet]);
 if([...inLists,"mechanicus","xenos","black","legion","craft","corsairs"].includes(fleet)) add("demi","Bastion");
 if(inLists.includes(fleet)){
  reserve(navyShips);
  reserve(keys("Chalice Jovian Firedagger Viper Punisher Serpent"));
  add("mech",tables.mechanicus.filter(k=>k!=="Ark"));
  if(["bastion","obscurus"].includes(fleet)) add("reserve","Furious Governor Goliath");
  if(fleet==="obscurus")add("borrow","Repulsive Executor Hades Carnage Murder");
  if(fleet==="gothic")add("ally","Eclipse Shadow Aurora Solaris");
  if(fleet==="calixis")add("marine","Strike Nova Gladius Hunter "+rsv);
 }
 if(["mechanicus","dominion","xenos"].includes(fleet))reserve(navyShips);
 if(fleet==="mechanicus"){
  add("reserve","Punisher");
  add("marine","Strike Barge Nova Gladius Hunter "+rsv);
  add("guest",rtE);
 }
 if(fleet==="xenos")add("reserve","Punisher");
 if(fleet==="dominion")add("mech",tables.mechanicus.filter(k=>k!=="Ark"));
 if(fleet==="black")add("csm","Terminus");
 if(["crusade","dominion"].includes(fleet))
  add("venerable",regular.filter(k=>"BGH".includes(hulls[k].type)).concat("Seditio"));
 if(imperial.includes(fleet)&&!["mechanicus","crusade"].includes(fleet)){
  add("het","Blackship Firestorm Sword Falchion Cobra Nova Gladius Hunter "+rsv);
  add("marshal","Punisher");
 }

 if(["black"].includes(fleet))add("reserve","Furious Hecate Hellfire Pagan Heretic Schismatic Unbeliever Apostate");
 if(fleet==="craft"||fleet==="corsairs")reserve(tables[fleet==="craft"?"corsairs":"craft"].filter(k=>k!=="Flame"&&k!=="Void"));
 if(tau.includes(fleet)){
  add("ta",tables[fleet==="commerce"?"protection":"commerce"].filter(k=>!tables[fleet].includes(k)));
  add("merc","Stronghold Bastion Kroot"+(fleet==="commerce"?" Dhow":""));
 }
 if(fleet==="traders"){
  add("reserve",rtDonors.filter(k=>"GHCLB".includes(hulls[k].type)));
  add("aux",rtDonors.filter(k=>hulls[k].type==="E"));
  add("merc","Stronghold Bastion Kroot");
 }
 const aliens=rtDonors.filter(k=>hulls[k].type==="E" && ["EL","TA","DE"].includes(hulls[k].race));
 if(fleet==="pirates")add("xeno",aliens.concat(tables.waaagh.filter(k=>hulls[k].type==="E")));
 if(fleet==="clanz")add("blood",rtDonors.filter(k=>hulls[k].type==="E"&&["IN","CH"].includes(hulls[k].race)));
 if([...inLists,"mechanicus","dominion","xenos","black","legion","craft","corsairs",...tau].includes(fleet)){
  add("det",rt);add("escort",fleet==="dominion"?"Recommissioned tIconoclast Cargo":rtE);
  if(fleet!=="dominion")add("guest","Stronghold Bastion Kroot");
 }
}
const q=(e,key)=>e.counts[e.form.options.findIndex(o=>o.name===key)]||Number(!!e.promotion?.grants.includes(key));
const selected=(e,group)=>e.form.options.find((o,i)=>o.group===group&&e.counts[i]);
// The player's Renown rank still leads the fleet after paid ranks are removed.
const commander=e=>selected(e,"Commander")||(q(e,"Lead main fleet")?selected(e,"Detachment commander"):undefined)||
  (e.promotion?{name:e.promotion.title}:undefined);
const cap=h=>"BGHCL".includes(h.type);
const isCapital=e=>cap(e.form)||e.form.id==="Conveyor";
const batchShip=f=>f.type==="E"||f.type==="T"&&f.id!=="Conveyor"&&["traders","pirates"].includes(f.fleet);
const colossal=e=>["Hulk","Fortress"].includes(e.form.id);
const commandPrices={
 navy:"Fleet Admiral (Ld 8):50|Admiral (Ld 9):100|Solar Admiral (Ld 10):150",
 mechanicus:"Archmagos Explorator (Ld 8):50|Archmagos Veneratus (Ld 9):100",
 marine:"Master of the Fleet (Ld 10):50",xenos:"Inquisitor (Ld 9):50|Lord Inquisitor (Ld 10):100",
 traders:"Veteran Rogue Trader:50",pirates:"Pirate Captain:50",
 black:"Warmaster (Ld 8):50|Warmaster (Ld 9):100|Abaddon:195",
 legion:"CSM Warmaster:50|Abaddon:195",nemesis:"Renegade Fleet Admiral:50|Renegade Admiral:100",
 corsairs:"Pirate Prince:100|Eldar Hero:150",craft:"Eldar Admiral:75|Eldar Supreme Admiral:100|Eldar Hero:150",
 dark:"Dread Archon:100",waaagh:"Warlord:40",clanz:"Warlord:0",tau:"Kor’el:50|Kor’O:80"
};
const xenolances="Particle Lances|Magma Lances|Long Range Lances|Impaler Lances|Phantom Lances|Pulsar Lances";
 // BBGM p. 165. Hooked escorts are bought with their host, outside normal fleet slots.
 const hookChoices=Object.values(hulls).filter(h=>h.type==="E"&&
   (["EL","OR","TA","CH","SM"].includes(h.race)||h.id==="Xenos")).flatMap(h=>{
   if(h.id==="Shadowhunter")return ["Phantom lance","Weapons battery"].map(fit=>({...h,name:h.name+" · "+fit,fit}));
   return h.race==="SM"?{...h,name:"Renegade "+h.name}:h;
 });
 hookChoices.push({id:"Fireship",name:"Fireship",cost:10,page:"357"},
   {id:"Monitor",name:"Defence Monitor",cost:60,page:"356"});
 const gravEscorts=e=>e.form.id==="Blackship"?e.form.options.filter((o,i)=>o.escort&&e.counts[i]).map(o=>o.escort):[];
 const usesLance=e=>e.form.id==="Xenos"||gravEscorts(e).some(h=>h.id==="Xenos");
// Group ruling on BBGM pp. 45, 121: class options travel with the hull.
// Named variants stay with their own faction, including its other lists.
const namedVariants={
 Exorcist:{"30cm batteries":"Light of Ascension"},
 Mars:{"Targeting Matrix":"Imperious"},
 Overlord:{"Extra turrets":"Cypra Probati"},
 Dominator:{"Hammer of Justice":"Hammer of Justice"},
 Tyrant:{"45cm weapon batteries":"Zealous / Dominion","Nova Cannon":"Zealous"},
 Lunar:{"Nova Cannon":"Minotaur / Lord Daros"},
 Dauntless:{"Prow torpedoes":"Vigilant / Havock"},
 Cobra:{Widowmakers:"24th Destroyer Squadron"},
 Despoiler:{"Prow torpedoes":"Damnation’s Fury"},
 Repulsive:{"45cm dorsal lances":"Bringer of Despair"},
 Murder:{"Lance gun decks":"Plagueclaw / Despicable Ecstasy"}
};
function setup(f) {
 const {id,type,fleet:a,mode:m,race,options:o}=f;
 const native=m==="native",is=k=>keys(k).includes(id),inFleet=inLists.includes(a),smFleet=["crusade","dominion","knights"].includes(a);
 const foreign=!native&&(race==="IN"&&!inFleet||race==="CH"&&!["black","legion","nemesis"].includes(a));
 const add=(name,cost=0,extra={})=>{
  const named=namedVariants[id]?.[name];
  if(named&&foreign){
   // Obscurus never offered these options. In other lists preserve old
   // purchases for review/removal, without offering them on new ships.
   if(m==="borrow")return;
   extra={...extra,conditional:true,max:0,unavailable:()=>tr(
    "Именной вариант "+named+" недоступен другой фракции. Уберите улучшение.",
    "Named variant "+named+" is unavailable to other factions. Remove this option.")};
  }
  o.push({name,cost,...extra});
 };
 function pick(group,values,required=0,max=1,extra={}){
  for(const item of values.split("|")){
   const [name,cost]=item.split(":");
   add(name,Number(cost||0),{group,groupMax:max,groupMin:required,max,mountChoice:max===1,...extra});
  }
 }
 const leader=(cmd,rr=[])=>{
  pick("Commander",commandPrices[cmd]);
  if(rr.length)pick("Re-rolls",rr.map((v,i)=>"+"+(i+1)+" re-roll"+(i?"s":"")+":"+v).join("|"));
 };
 if(m==="native"||m==="csm"||m==="venerable"||m==="ta"||m==="reserve"&&["IN","EL","CH"].includes(race)&&a!=="traders"){
  if(inFleet && race==="IN")leader("navy",[25,75,150]);
  if(a==="armageddon"&&id==="Barge")leader("marine",[25,50,75]);
  if(a==="mechanicus"&&native&&cap(f))leader(a,[50,125]);
  if(smFleet&&cap(f)&&(native||m==="venerable"))leader("marine",[25,50,75]);
  if(a==="xenos"&&native&&cap(f))leader(a,[25,50,75]);
  if(a==="traders"&&native&&(cap(f)||id==="Conveyor"))leader(a);
  if(a==="pirates"&&pool(type)==="C")leader(a,[25,50]);
  if(["black","legion"].includes(a)&&id!=="Fortress")leader(a);
  if(a==="nemesis")leader(a,[25,75,150]);
  if(["corsairs","craft","dark"].includes(a)){
   leader(a,[25,50,100]);
   if(a!=="dark")o.filter(x=>x.group==="Re-rolls").forEach((opt,i)=>{
    opt.price=(n,e)=>n*(q(e,"Eldar Hero")?[50,75,100][i]:opt.cost);
   });
  }
  if(ork.includes(a)&&(id!=="Rok"||a==="clanz"))leader(a,[20,40]);
  if(tau.includes(a)&&is(a==="commerce"?"Explorer Hero Merchant":"Custodian Protector Emissary"))leader("tau",[25,75]);
 }
 if(a==="harvest") pick("Fleet re-rolls","+1 fleet re-roll:25|+2 fleet re-rolls:75");
 if(m==="det") add("Veteran Rogue Trader",50);
    if(inFleet&&a!=="armageddon"&&m==="borrow")leader("navy",[25,75,150]);
 if(race==="RT"&&a!=="pirates"&&type!=="T"){
  add("Random Navy Crew Skill",10,type==="E"?{
   price:(n,e)=>n&&!e.crewShared?10:0,note:"One roll per squadron · p. 178"
  }:{});
  if(cap(f)){
        pick("Xenotech","Random Xenotech:15|Chosen Xenotech:20");
        pick("Xenotech system","Xeno Sensors|Xeno Targeting Matrix|Advanced Shielding|Ship Defence Grid|Advanced Drive Technology|Gravitic Thrusters",0,1,
          {conditional:true,configuration:true,limit:e=>Number(!!selected(e,"Xenotech")),note:"p. 178"});
      }
 }
 if(id==="Xenos")pick("Xenolance roll",xenolances,0,1,{note:"One D6 result for all Xenos Vessels · p. 182"});
    if(a==="mechanicus"&&native&&cap(f)&&id!=="Ark")
      pick("Archmagos Gift","Emergency Energy Reserves|Advanced Engines|Repulsor Shielding|Fleet Defence Turrets|Gyro-Stabilized Targeting Matrix|Augmented Weapon Relays",0,1,
        {conditional:true,configuration:true,limit:e=>Number(!!commander(e)),note:"Archmagos · pp. 133, 149"});
    if(id==="Conveyor"){
  add("Repair Tender",50,{max:4});add("Heavy Transport",40,{max:4});add("Fuel Tanker",40,{max:2});
  add("Logistics · range",0,{max:2});add("Logistics · broadside lances");add("Logistics · prow firepower");
 }
 if((m==="het"&&id==="Blackship")||((inFleet||["crusade","dominion"].includes(a))&&native&&cap(f))){
  pick(m==="het"?"Detachment commander":"Commander",m==="het"?"Hereticus Inquisitor|Hereticus Lord Inquisitor":"Hereticus Inquisitor:75|Hereticus Lord Inquisitor:75",m==="het"?1:0);
  add("Scribe",25,{max:3,retinue:true});
  pick("Advisor","Magos:15|Cardinal:10",0,1,{retinue:true});
  pick("Agent","Fanatical Crusader:10|Temple Assassin:5",0,1,{retinue:true});
  pick("Counsel","Sororitas Prioress:20|Transcendent Astropath:5",0,1,{retinue:true});
  pick("Support staff","Inquisitorial Stormtroopers:15|Munitorum Adept:10",0,1,{retinue:true});
  pick("Psychic","Null Zone Generator:30|Daemonhost:30",0,1,{retinue:true});
  pick("Contact","Arbites Marshal:20|Cartel Crimelord:20",0,1,{retinue:true});
 }
 if(a==="xenos"&&native&&cap(f)){
  if(id==="Dictator")add("Ordo Xenos Stormtroopers",10);
  if(id==="Defiant")add("Ordo Xenos Stormtroopers",5);
      if(is("Dictator Defiant"))add("Thunderhawk gunships",0,{conditional:true,configuration:true,limit:e=>q(e,"Ordo Xenos Stormtroopers"),note:"Stormtroopers · Thunderhawks only · p. 170"});
 }
 if(id==="Blackship"){
      if(m==="het")add("Lead main fleet",75,{note:"Fleet commander instead of detachment · p. 168"});
      add("Radical");
      add("Radical · Xenotech",5,{conditional:true,configuration:true,limit:e=>q(e,"Radical")});
      pick("Xenotech system","Gravitic launcher|Xeno Gravhooks|Cloaking System|Mimic Engine|Long Range Sensors|Advanced Drive Technology|Advanced Shielding|Ship Defence Grid|Defence Pulse Generator|Advanced Targeting Matrix",0,1,
        {conditional:true,configuration:true,limit:e=>q(e,"Radical · Xenotech"),note:"Record 2D6 result or Lord Inquisitor’s selection · p. 165"});
      for(const slot of [1,2]){
        const group="Gravhook "+slot;
        for(const escort of hookChoices)add(group+" · "+escort.name,escort.cost,{
          group,escort,label:escort.name,mountChoice:true,configuration:true,conditional:true,
          limit:e=>Number(!!q(e,"Radical")&&!!q(e,"Radical · Xenotech")&&!!q(e,"Xeno Gravhooks")&&
            (escort.id!=="Monitor"||!q(e,"Gravhook "+(3-slot)+" · Defence Monitor")))
        });
      }
      pick("Xenolance roll",xenolances,0,1,{conditional:true,configuration:true,limit:e=>Number(usesLance(e))});
    }
 if(id!=="Blackship"&&o.some(v=>v.name.includes("Inquisitor")))add("Radical");
 if(a==="xenos"&&race==="IN"&&(native&&cap(f)||m==="reserve"&&is("Lunar Gothic")))add(type==="C"?"Dorsal bombardment cannon":"Prow bombardment cannon",id==="Dauntless"?0:type==="C"?10:5);
 if(a==="dominion"&&m==="reserve"&&"BGH".includes(type)){add("Space Marine Captain",25);add("Honor Guard",10);}
 if(a==="dominion"&&id==="Vanguard")add("Terminator Boarding Party",15);
    if((m==="venerable"||is("Barge Strike"))&&["crusade","dominion"].includes(a)){
  if(a==="crusade")add("Honor Guard",10);
  add("Terminator Boarding Party",15);
 }
 if(is("gStrike"))add("Terminator Boarding Party",15);
 if(id==="Slayer"){add("Dorsal lance",25);add("45cm psychic cannon",10);}
 if(m!=="venerable"&&a!=="pirates"){
  if(is("Emperor Oberon"))add("Shark Assault Boats",5);
  if(is("Retribution Armageddon Overlord Dictator Tyrant Lunar Gothic Chalice mRetribution mDictator mTyrant mLunar mGothic"))add("Power Ram",5);
  if(is("Tyrant Lunar mDictator mTyrant mLunar mGothic mRetribution"))add("Nova Cannon",id==="mRetribution"?10:20);
  if(is("Tyrant mDictator mTyrant mLunar mEndeavour mEndurance"))add("45cm weapon batteries",10);
  if(is("mEndeavour mEndurance"))add("Dorsal lance");
  if(id==="Overlord"){add("Extra turrets",10);add("Fleet Matrix Relay",15);}
  if(id==="Serpent")add("Dauntless prow",-55,{note:"5+ armour · prow lance battery instead of Nova Cannon · p. 126"});
     if(id==="Governor")pick("Prow","Vengeance prow:-20|Furious prow:35");
  if(id==="Murder")add("Lance gun decks");
  if(id==="Mars")add("Targeting Matrix",15);
  if(id==="Dominator")add("Hammer of Justice", -5,{note:"Early pattern · 45cm / 6 · p. 109"});
  if(is("Defiant Endeavour Endurance mDefiant mEndeavour mEndurance tEndeavour"))add("Armoured prow",0,{note:"6+ front · 45° turns"});
  if(id==="Cobra")add("Widowmakers",0,{note:"One Cobra squadron · applies to the whole squadron · p. 117"});
  if(id==="Cargo")add("Fast Clipper",0,{note:"Advanced Drive Technology · no weapons · p. 184"});
  if(id==="Exorcist")add("30cm batteries");
  if(id==="Dauntless")add("Prow torpedoes",0,a==="xenos"&&native?{min:1}:{});
  if(id==="Despoiler")add("Prow torpedoes",10);
  if(id==="Repulsive"){add("Additional shield",15,{note:"Repulsive · p. 203"});add("45cm dorsal lances",10,{note:"Bringer of Despair · p. 203"});}
  if(id==="Strike")add("Additional shield",15,{note:"Strike Cruiser · p. 157"});
  if(is("Strike gStrike cStrike"))pick("Strike variant","Prow torpedoes"+(id==="cStrike"?"":"|Bombardment cannon|Lance:20"));
 }
 if(["black","legion"].includes(a)&&cap(f)&&m!=="det"&&m!=="demi"&&m!=="guest"){
  add("Chaos Lord",25);
  if(id!=="Terminus")pick("Mark","Nurgle:35|Tzeentch:30|Slaanesh:25|Khorne:20");
  if(a==="black"&&legion[id])add("Chaos Space Marines",legion[id]-f.cost);
  if(a==="legion"||legion[id]||id==="Terminus"){
   if(id!=="Terminus")pick("Legion","Black Legion|World Eaters|Emperor’s Children|Death Guard|Thousand Sons|Other Legion");
   if(WEAPONS[f.page]?.some(row=>/launch bay/i.test(row[0])))add("Thunderhawks");
   add("Terminator Boarding Party",15);
  }
  if((a==="black"&&!is("Killer Terminus"))||(a==="legion"&&legion[id]))add("Daemonship",(({B:50,G:40,H:25})[type]||20)+(a==="legion"?hulls[id].cost-f.cost:0));
 }
 if(a==="nemesis")add("Renegade Captain",25);
 if(id==="Dethroner")add("Reduced launch bays",0,a==="nemesis"?{min:1}:{});
 if(a==="dark")add("Incubi Bodyguards",10,{batch:false});
 if(is("Torture Succubus Corsair")){
  const values={Torture:"Torpedoes:20|Phantom lance:20|Impaler:20|Launch bays:40",Succubus:"Torpedoes:25|Phantom lance:20|Weapons battery:20|Impaler:15",Corsair:"Torpedoes|Phantom lance|Weapons battery|Impaler"};
  pick("Prow",values[id],id==="Corsair"?1:0);add("Mimic Engine",type==="E"?5:20);
 }
 if(is("Wraithship Dragonship Shadowhunter")){
  pick("Prow",(id==="Shadowhunter"?"Phantom":"Pulsar")+" lance|Weapons battery",1);
  if(type!=="E"){
   pick("Keel","Launch bays|Torpedoes",1);
   add("Ghostship"); add("Aspect Warriors",20);
   if(id==="Dragonship")add("Vampire Raiders",10);
  }
 }
 if(a==="craft"&&race==="EL"&&(native||m==="reserve"))add("Farseer",30);
 if(a==="craft"&&m==="reserve"&&race==="EL"&&cap(f))add("Aspect Warriors",20,{note:"Craftworld · p. 251"});
 if(id==="Cairn")add("Sepulchre",50);
 if(id==="Kroot"&&a!=="traders"){
  add("+2 HP",20,{max:3});add("−2 HP",-20,{max:2});add("+1 Shield",10);add("+1 Turret",10);add("+15cm range",25);
 }
 // Legacy links may name the firing mode. Both remain available during play (p. 275).
    if(id==="Hammer")add("Prow torpedoes",0,{conditional:true,limit:e=>q(e,"Prow torpedoes")?1:0,note:"Both firing modes included · p. 275"});
 // Keep the original binary flags in old links. An unset flag denotes the
 // other named configuration, not an incomplete equipment choice.
 const config=(name,label,defaultLabel)=>add(name,0,{group:"Configuration",mountChoice:true,label,defaultLabel});
 if(id==="Merchant"){add("6 hits",15);config("Ion cannons","Dal’yth · Ion cannons","Ke’lshan · Gravitic hooks");}
 if(id==="Explorer")config("Bor’kan configuration","Bor’kan · Mk XXIV","Vash’ya · Mk XXIII");
 if(id==="Hero")config("Tolku configuration","Tolku · Railguns","Vash’ya · Ion cannons");
 if(id==="Protector")pick("Configuration","Assault|Support",1);
 if(id==="Emissary")pick("Configuration","Assault|Support|Support · Railguns",1);
 if(id==="Hive"){
  add("Ld 9",40);add("Hive Mind Influence",30);add("Hive Mind Imperative",40);
  pick("Prow","Prow pyro-acid:30|Tentacles & claws:15|Prow bio-plasma:20|Prow torpedoes:25",1);
  pick("Thorax","Thorax pyro-acid:30|Thorax bio-plasma:20|Thorax launch bay:20",1);
  pick("Port / Starboard","Side pyro-acid:15|Side bio-plasma:20|Side launch bay:20",0,3);
 }
 if(id==="Tyranid"){
  pick("Prow","Prow pyro-acid:20|Prow tentacles:10|Prow claws:5|Prow torpedoes:10",1);
  pick("Thorax","Thorax tentacles:10|Thorax claws:5|Thorax torpedoes:10",1);
  pick("Port / Starboard","Side pyro-acid:15|Side bio-plasma:20",0,2);
 }
 if(is("Scout Drone Kraken"))pick("Armament",id==="Scout"?"Pyro-acid:5|Feeder tentacles:5":id==="Drone"?"Pyro-acid:10|Feeder tentacles:5|Bio-plasma discharge:5":"Pyro-acid:15|Massive claws:10|Feeder tentacles:5|Torpedoes:"+(a==="hive"?15:5),1);
 if(ork.includes(a)){
  if(is("Kill Terror"))add("Torpedo launcha");
  if(id==="Basha")pick("Prow","Gunz|Heavy gunz|Torpedo launcha",1);
  if(is("Kill Terror Basha Gorbag Hammer"))add("Boarding Torpedoes",5);
  if(a==="clanz"){
   add("Skwadron",0,{min:1,max:99});
   pick("Clan","Goffs:20|Evil Sunz:20|Bad Moonz:30|Deathskullz:30|Blood Axes|Snakebites");
  }
  if(id!=="Rok")pick("Gubbins",a==="waaagh"?"Extra Power Field:25|Looted Torpedoes:20|Mad Meks:25|Maniac Gunners:35|Mega-Armoured Boarding Parties:15":"Extra Power Field:25|Looted Torpedoes:20|Mad Meks:25|Maniac Gunners:30|Mega-Armoured Boarding Parties:15|Extra Turrets:20|Looted Lances:10|Maniac Turrets:10|Ram Prow:10|Soopa Boostas:25|Tellyporta:15",0,a==="waaagh"?1:3,{max:1});
  if(id==="Hulk"){
   for(const opt of o.filter(v=>v.group==="Gubbins")){
    opt.cost*=2;
    // Keep the old option readable and removable in JSON and share links.
    if(opt.name==="Soopa Boostas")Object.assign(opt,{max:0,conditional:true,note:"Not for Hulks · p. 268"});
   }
   add("Torpedo Bommerz",160,{note:"Space Hulk · p. 283"});
   add("Boarding Torpedoes",15,{note:"Speed 20cm · 2D6 · p. 283"});
  }
  if(a==="clanz"&&(cap(f)||id==="Grunt"))add("Klaws",id==="Grunt"?5:10);
 }
 if(m==="reserve"&&a==="traders"){
  const commands={IN:"navy",AM:"mechanicus",SM:"marine",EL:id==="Wraithship"||id==="Dragonship"?"craft":"corsairs",CH:"black",DE:"dark",TA:"tau"};
  if(commands[race])pick("Allied commander",commandPrices[commands[race]]);
 }
 if(m==="venerable"&&id!=="Seditio"&&WEAPONS[f.page]?.some(row=>/^Prow/.test(row[0])))add("Refit · S6 torpedoes");
 if(a==="clanz"&&id!=="Rok"){
  add("Imperial Navy Refit",20,{batch:false});
  if(cap(f)){add("Traktor Field");if(is("Terror Hammer"))add("Assault Karrier");if(is("Terror Kill Basha"))add("Shokk-Attack Lance");}
 }
 if(id==="Grunt")add("Traktor Field",0,{min:1});
    if(a==="clanz")for(const opt of o.filter(v=>v.group==="Gubbins")){
      const free=opt.name==="Maniac Gunners"?"Bad Moonz":opt.name.startsWith("Looted ")?"Deathskullz":null;
      if(free)Object.assign(opt,{configuration:true,conditional:true,limit:e=>q(e,free)?0:1});
    }
    if(a==="clanz"&&is("Kroolboy Dethdeala"))Object.assign(o.find(v=>v.name==="Soopa Boostas"),{max:0,conditional:true,note:"Already included · pp. 273–274"});
    if(a==="clanz"&&type==="B")for(const opt of o){
      if(["Traktor Field","Klaws"].includes(opt.name))Object.assign(opt,{max:0,conditional:true,note:"Kroozers and Battlekroozers · p. 269"});
    }
 if(cap(f)&&a!=="pirates"&&m!=="venerable"){
  const arm=WEAPONS[f.page]||[];
  const torps=arm.find(row=>/torpedo/i.test(row[0]));
      const bays=arm.filter(row=>/launch bay/i.test(row[0]));
      const conditional=predicate=>({conditional:true,configuration:true,limit:e=>Number(predicate(e))});
      if(!["TA","TY","NE"].includes(race)&&(torps||is("Strike gStrike cStrike Dauntless Despoiler Kill Terror"))){
        const multi=["EL","DE"].includes(race)?2:1;
        const price=strength=>multi*(race!=="OR"&&parseInt(strength)>=7?30:20);
        add("Special torpedoes",price(torps?.[2]),{note:"1 roll · p. 29",
          ...conditional(e=>hasTubes(e)&&(race!=="OR"||gubbin(e,"Looted Torpedoes"))),
          price:(n,e)=>n*price(Reference.arms(e).find(row=>/torpedo/i.test(row[0]))?.[2])});
      }
      if(race!=="TY"&&(bays.length||is("Protector Emissary"))){
        // Use the fitted bays before replacing the payload. A removed bay never earns a refit.
        if(pool(type)==="C"&&type!=="G"&&(bays.some(row=>parseInt(row[2]))||is("Protector Emissary Hammer")))
          add("Orbital mines",0,{note:id==="Hammer"?"4 bays at maximum capacity · pp. 31, 275":"5 pts / bay · p. 31",...conditional(e=>mineBays(e)>0&&!q(e,"Torpedo bombers")),
            price:(n,e)=>n*5*mineBays(e)});
        if(bays.some(canBomb)||is("Protector mDictator"))add("Torpedo bombers",["EL","DE","TA"].includes(race)?15:10,{
          note:"p. 34",...conditional(e=>!is("Bastion Stronghold")&&!q(e,"Orbital mines")&&Reference.arms(e,true).some(canBomb))});
      }
    }
    if(type==="E"&&native&&a!=="mechanicus"&&fleets[a].some(h=>h.mode==="det"))add("RT auxiliary");
 if(batchShip(f)||id==="Rok")add("Squadron",0,{max:99,note:"0 = auto · same number = same squadron"});
 if(cap(f)&&race!=="TY")add("Squadron",0,{max:99,note:"0 = independent · capital ships only · p. 39"});
 if(m==="det"||id==="Blackship")add("Combined Squadron",0,{max:99,note:id==="Blackship"?"Enter the Squadron number for regular escorts. Gravhook escorts join automatically · p. 165":"0 = separate · enter the escort Squadron number · p. 179"});
 if(a==="traders"&&id==="Cargo")add("Transport role",0,{note:"Exempt from the RT escort squadron limit · p. 186"});
 if(tau.includes(a)&&is("Explorer Merchant Emissary Protector Custodian Orca Warden Dhow")){
  add("Carrier",0,{max:3000,note:"Gravitic hooks · 0 = auto · pp. 307, 313–314"});
 }
 if(imperial.includes(a)&&a!=="mechanicus"&&cap(f)&&!["guest","demi","det"].includes(m)
    &&(WEAPONS[f.page]?.some(row=>/torpedo/i.test(row[0]))||o.some(v=>/Prow torpedoes|Refit · S6 torpedoes/.test(v.name)))){
  add("Melta Torpedoes",5,{conditional:true,configuration:true,note:"Sororitas Prioress · p. 169",
    limit:(e,r)=>Number(hasPrioress(r)&&hasTubes(e)),price:(n,e,r)=>hasPrioress(r)&&hasTubes(e)?5*n:0});
 }
 if(a==="pirates"&&pool(type)==="C")add("Main Pirate Captain",0,{conditional:true,configuration:true,limit:e=>q(e,"Pirate Captain"),note:"Flagship · p. 188"});
 if(cap(f)||id==="Fortress")add("Exterminator",0,{
      conditional:true,configuration:true,note:"Prow system number · p. 75",
      limit:(e,r)=>r.scenario!=="ex"||q(e,"Daemonship")?0:Reference.exempt(e)?1:Reference.arms(e,false,true).filter(row=>/^Prow/i.test(row[0])).length
    });
 // The old Traktor Field choice already selects the large base on Clanz ships.
 const field=o.find(v=>v.name==="Traktor Field"&&v.max!==0);
 if(field)field.base=true;
 else add("Large base",0,{base:true});
 f.validate=checkShip;
}

const hasPrioress=r=>r.entries.some(e=>q(e,"Sororitas Prioress")&&!q(e,"Radical")&&(q(e,"Hereticus Inquisitor")||q(e,"Hereticus Lord Inquisitor")));
const gubbin=(e,name)=>!!q(e,name)||!!e.gubbins?.includes(name);
  const canBomb=row=>/launch bay/i.test(row[0])&&/Starhawks?|Doomfires?|Phoenix|Marauders?|Eagles?|Mantas?|Bombers?|Razorwing|Bommerz/i.test(row[1]);
  const mineBays=e=>q(e,"Thunderhawks")||q(e,"Thunderhawk gunships")||q(e,"Assault Karrier")?0:
    Reference.arms(e,true).reduce((sum,row)=>sum+(/launch bay/i.test(row[0])?
      (e.form.id==="Hammer"?4:parseInt(row[2])||0):0),0);
  const hasTubes=e=>Reference.arms(e).some(row=>/torpedo/i.test(row[0]));
const marks={"World Eaters":"Khorne","Emperor’s Children":"Slaanesh","Thousand Sons":"Tzeentch","Death Guard":"Nurgle","Other Legion":undefined};
function checkShip(e,r){
 const {id,fleet:a,options}=e.form, cmd=commander(e), err=[];
 const has=k=>q(e,k)>0;
 const requires=(cond,text)=>{if(!cond)err.push(text);};
 if(e.form.retired)err.push(tr("Замените старый крейсер RT на обычный крейсер или Exploration.","Replace this retired RT cruiser with a regular cruiser or Exploration."));
 const rr=selected(e,"Re-rolls");
 if(r.campaign){
  if(e.promotion&&["Chaos Lord","Renegade Captain","Space Marine Captain"].some(has))err.push("One officer per ship.");
  const mark=selected(e,"Mark")?.name;
  if(mark&&Campaign.gods.includes(e.promotion?.path)&&e.promotion.path!==mark&&!Campaign.awarded(e,mark))
    err.push("Mark of "+mark+" · "+tr("проверьте таблицу продвижения в настройках.","check the promotion table in settings."));
  if(e.player&&Campaign.awarded(e,"Incubi Bodyguards"))err.push("Incubi · not for the player flagship (p. 397).");
 }
 if(rr)requires(cmd&&!cmd.name.includes("Hereticus"),"Re-rolls require the corresponding commander.");
 if(a==="craft"&&rr&&!has("Eldar Hero"))requires(rr.cost===25,"Eldar Admiral · max 1 re-roll");
 if(has("Nova Cannon")&&["Lunar","Tyrant","mLunar","mTyrant","mGothic"].includes(id))requires(!has("Power Ram"),"Power Ram · only without a Nova Cannon.");
 if(selected(e,"Legion")||has("Thunderhawks")){
  requires((a==="legion"||has("Chaos Space Marines")||id==="Terminus")&&!has("Daemonship"),"Legion · Chaos Space Marine crew required.");
  const mark=selected(e,"Mark")?.name||Campaign.gods.find(has);
  for(const [legion,required] of Object.entries(marks)){
   if(has(legion))requires(mark===required,legion+" · "+(required||"no Mark of Chaos")+" (p. 191).");
  }
  if(has("Thunderhawks"))requires(!has("Torpedo bombers")&&!has("Orbital mines")&&Reference.arms(e).some(row=>/launch bay/i.test(row[0])),"Thunderhawks · launch bays with Thunderhawks only.");
 }
 if(has("Abaddon")&&selected(e,"Mark"))requires(a==="legion"||has("Chaos Space Marines"),"Abaddon · only CSM crew or built-in Marks (p. 194).");
    if(has("Chaos Lord")||has("Renegade Captain"))requires(!cmd,"One officer per ship.");
 if(selected(e,"Mark"))requires(e.player||Campaign.awarded(e,selected(e,"Mark").name)||cmd||has("Chaos Lord")||has("Daemonship")||has("Chaos Space Marines")||a==="legion","Mark · requires a commander, Lord, Daemonship or CSM crew.");
 if(has("Daemonship"))requires(!cmd&&!has("Chaos Lord")&&!has("Chaos Space Marines")&&!has("Terminator Boarding Party"),"Daemonship · incompatible with officers and Space Marines.");
 if(has("Terminator Boarding Party")&&a==="black"&&id!=="Terminus")requires(Campaign.awarded(e,"Terminator Boarding Party")||has("Chaos Space Marines"),"Terminators require CSM crew.");
 if(has("Terminator Boarding Party")&&a==="dominion")requires(e.promotion?.path==="marine"||Campaign.awarded(e,"Terminator Boarding Party")||has("Master of the Fleet (Ld 10)"),"Terminators require the Master of the Fleet.");
 if(has("Honor Guard")&&a==="dominion")requires(e.promotion?.grants.includes("Honor Guard")||Campaign.awarded(e,"Honor Guard")||has("Space Marine Captain"),"Honor Guard requires a Space Marine Captain.");
 if(has("Ghostship"))requires(!cmd&&!selected(e,"Allied commander")&&!has("Launch bays")&&!has("Farseer")&&!has("Aspect Warriors"),"Ghostship · no command, Farseer, Aspect Warriors or launch bays.");
 if(has("Vampire Raiders"))requires(has("Launch bays"),"Vampire Raiders require launch bays.");
 if(has("Incubi Bodyguards"))requires(e.player||Campaign.awarded(e,"Incubi Bodyguards")||cmd,"Incubi require the Dread Archon.");
 if(id==="Flame")requires(e.player||has("Eldar Hero")||has("Eldar Supreme Admiral")||r.campaign&&!r.entries.some(commander),"Flame of Asuryan · Supreme Admiral or Hero required.");
 const henchmen=options.reduce((n,o,i)=>o.retinue?n+e.counts[i]:n,0);
 const need=e.promotion?.retinue??(e.inquisitorAward?3:has("Hereticus Inquisitor")?1:has("Hereticus Lord Inquisitor")?3:0);
 requires(need===henchmen,"Inquisitorial henchmen · "+henchmen+" / "+need);
 if(has("Radical"))requires(need||a==="xenos"&&(cmd||id==="Blackship"),"Radical · select an Inquisitor.");
 if(has("Radical · Xenotech"))requires(has("Radical"),"Xenotech · Radical only");
    if(id==="Blackship"){
      const hooks=gravEscorts(e);
      if(hooks.length)requires(has("Xeno Gravhooks")&&has("Radical · Xenotech")&&has("Radical"),"Special escorts require Xeno Gravhooks (p. 165).");
      requires(hooks.filter(h=>h.id==="Monitor").length<=1,"Xeno Gravhooks · maximum one Defence Monitor (p. 165).");
    }
 if(["Kill","Terror","Basha"].includes(id)&&has("Boarding Torpedoes"))requires(has("Torpedo launcha"),"Boarding Torpedoes · Torpedo launcha required.");
 if(id==="Conveyor"){
  requires(cmd||r.campaign&&!r.entries.some(commander),"High Conveyor · Veteran Rogue Trader required.");
  requires(q(e,"Repair Tender")+q(e,"Heavy Transport")+q(e,"Fuel Tanker")<=4,"Logistics Squadron · 1–4 ships");
  requires(q(e,"Logistics · range")+q(e,"Logistics · broadside lances")+q(e,"Logistics · prow firepower")<=q(e,"Heavy Transport"),"Logistics · one upgrade per Heavy Transport.");
 }
 if(has("Imperial Navy Refit"))requires(has("Blood Axes"),"Imperial Navy Refit · Blood Axes only.");
 if(has("Shokk-Attack Lance"))requires(!has("Torpedo launcha")&&(id!=="Basha"||has("Heavy gunz")),"Shokk-Attack Lance · prow heavy gunz required.");
 if(has("Assault Karrier"))requires((has("Torpedo launcha")||id==="Hammer")&&!has("Boarding Torpedoes"),"Assault Karrier · torpedo variant required, boarding torpedoes included.");
 if(has("Shokk-Attack Lance"))requires(!gubbin(e,"Looted Lances"),"Choose only one heavy gunz replacement.");
    if(has("Maniac Turrets"))requires(!has("Extra Turrets"),"Maniac Turrets · incompatible with Extra Turrets.");
 if(e.form.type==="E")requires(!["Extra Power Field","Maniac Turrets","Mega-Armoured Boarding Parties","Mad Meks","Ram Prow","Tellyporta"].some(has),"Gubbins · capital ships only (p. 268).");
 if(has("Torpedo bombers"))requires(Reference.arms(e,true).some(canBomb),"Torpedo bombers · bomber-capable launch bays required.");
    if(has("Orbital mines"))requires(mineBays(e)>0,"Orbital mines · eligible launch bays required.");
 if(has("Chosen Xenotech"))requires(selected(e,"Xenotech system"),"Chosen Xenotech · select one system (p. 178).");
    if(has("Melta Torpedoes")&&has("Special torpedoes"))requires(false,"Only one Special Torpedo type per ship (p. 29).");
    if(id==="Bastion"||id==="Stronghold")requires(!has("Torpedo bombers"),"Demiurg · no Torpedo Bombers (p. 310).");
    if(has("Special torpedoes")){
  requires(Reference.arms(e).some(row=>/torpedo/i.test(row[0])),"Special torpedoes · torpedo tubes required.");
  if(e.form.race==="OR")requires(gubbin(e,"Looted Torpedoes"),"Orks · Looted Torpedoes required.");
 }
 if(has("Orbital mines")||has("Torpedo bombers")){
  requires(Reference.arms(e).some(row=>/launch bay/i.test(row[0])),"Launch bays required.");
  requires(!(has("Orbital mines")&&has("Torpedo bombers")),"Orbital mines replace attack craft.");
 }

 if(id==="Kroot"&&has("−2 HP"))requires(!has("+2 HP")&&!has("+1 Shield")&&!has("+1 Turret")&&!has("+15cm range"),"Kroot · additional systems require ≥ 10 HP.");
 if(id==="Hulk"&&!r.campaign)requires(cmd,"Space Hulk · Warlord required");
 if(has("Main Pirate Captain"))requires(has("Pirate Captain"),"Flagship · Pirate Captain required.");
 if(ork.includes(a)){
  if(selected(e,"Clan"))requires(e.player||cmd,"Clan · Warlord required");
  const count=options.reduce((n,o,i)=>o.group==="Gubbins"&&!Campaign.awarded(e,o.name)?n+e.counts[i]:n,0);
  requires(count<=(e.promotion?(a==="clanz"?e.promotion.rr:1):cmd?1+(a==="clanz"&&rr?Number(rr.name[1]):0):0),"Gubbins · check Warlord and re-rolls.");
 }
 return err;
}
const isReserve=h=>["reserve","marine","mech","borrow","det","ta"].includes(h.mode);
const native=e=>e.form.mode==="native";
// Each trio of domestic RT cruisers supports three independent purchases.
 function traderSlots(r){
  const count=fn=>r.entries.filter(e=>fn(e.form)).length;
  const local=count(f=>f.mode==="native"&&"CL".includes(f.type));
  const reserve=count(f=>isReserve(f)&&pool(f.type)==="C");
  const demiurg=count(f=>f.mode==="merc"&&["Bastion","Stronghold"].includes(f.id));
  const kroot=count(f=>f.mode==="merc"&&f.id==="Kroot");
  const allies=reserve+demiurg+kroot;
  const battleship=count(f=>isReserve(f)&&f.type==="B");
  return {local,limit:Math.floor(local/3),reserve,demiurg,kroot,allies,battleship};
 }
// Tau mercenaries share an ally allowance independently of Support.
function tauDemiurg(r){
 const capital=r.entries.filter(e=>cap(e.form)&&e.form.race==="TA"&&["native","ta"].includes(e.form.mode)).length;
 const taken=r.entries.filter(e=>e.form.mode==="merc"&&["Bastion","Stronghold"].includes(e.form.id)).length;
 return {capital,taken,limit:Math.floor(capital/3)};
}
function quotas(r){
 const a=r.army,all=r.entries;
 const rows=[];
 for(const code of ["B","C","E"]){
  const costs=h=>h.mode==="marine"&&a==="calixis"?2:3;
  const eligible=h=>pool(h.type)===code&&isReserve(h)&&
   !(a==="mechanicus"&&(code==="E"||h.mode==="marine"))&&!(a==="traders"&&code==="B");
  if(!fleets[a].some(eligible))continue;
  const support=all.filter(e=>pool(e.form.type)===code&&(native(e)||e.form.mode==="venerable"||e.form.id==="Bastion")&&
   (a!=="traders"||cap(e.form))).length;
  const taken=all.filter(e=>eligible(e.form));
  const spent=taken.reduce((n,e)=>n+costs(e.form),0);
  rows.push({code,support,spent,n:taken.length,free:Math.floor(Math.max(0,support-spent)/3),mixed:a==="calixis"&&code!=="B"});
 }
 return rows;
}
const supportCruiser=f=>"CL".includes(f.type)&&!["ally","het","marshal","demi","guest"].includes(f.mode)&&f.id!=="Blackship";
const avengerPair=r=>["bastion","obscurus"].includes(r.army)&&r.entries.filter(e=>e.form.id==="Avenger").length>=2;
function validate(r) {
 const a=r.army,all=r.entries,out=[];
 const check=(ok,message)=>{if(!ok)out.push(message);};
 const n=fn=>all.filter(fn).length;
 const count=(ids,fn=()=>true)=>n(e=>keys(ids).includes(e.form.id)&&fn(e));
 const mode=m=>n(e=>e.form.mode===m);
 const times=key=>all.reduce((s,e)=>s+q(e,key),0);
 const by=(t,fn=()=>true)=>n(e=>t.includes(e.form.type)&&fn(e));
 const max=(label,quantity,limit)=>check(quantity<=limit,label+" · "+quantity+" / "+limit);
 const limit=(ids,num)=>{for(const id of keys(ids))max(hulls[id].name,count(id),num);};
 // Points thresholds use the agreed limit. Hull counts still depend on actual purchases.
 const budget=r.budget,full=v=>Math.floor(budget/v),part=v=>Math.ceil(budget/v);
 const cmds=all.filter(e=>commander(e)&&!e.inquisitorAward);
 const hero=times("Eldar Hero"),mechanicus=a==="mechanicus",rt=a==="traders";
 const CL=n(e=>supportCruiser(e.form)),H=by("H"),G=by("G"),B=by("B"),E=by("E"),C=by("CL");
 const officers=["Chaos Lord","Renegade Captain","Lead main fleet","Veteran Rogue Trader","Space Marine Captain","Farseer","Hive Mind Influence","Hive Mind Imperative"];
    const actual=e=>e.total-e.form.options.reduce((s,o,i)=>s+(["Commander","Re-rolls","Fleet re-rolls","Detachment commander","Allied commander"].includes(o.group)||officers.includes(o.name)||o.retinue||o.escort?Roster.optionCost(o,e.counts[i],e,r):0),0);
 function flagship(group,leader){if(leader)check(group.every(e=>actual(e)<=actual(leader)),tr("Командующий должен быть на самом дорогом корабле.","The commander must be on the most expensive ship."));}
 const campaignClanz=r.campaign&&a==="clanz";
 if(campaignClanz)check(cmds.length===part(500),tr("Варлорды","Warlords")+" · "+cmds.length+" / "+part(500)+
   tr(" · ровно один на каждые начатые 500 очков"," · exactly one per 500 pts or part thereof"));
 if(!all.length)return out;
    // Preserve roster order for ties, including after sharing or importing.
    const highest=ships=>ships.reduce((first,e)=>!first||actual(e)>actual(first)?e:first,null);
    const patrolFlag=r.campaign&&budget===1000&&highest(all.filter(e=>
      ("BG".includes(e.form.type)&&!q(e,"Ghostship")&&!q(e,"Daemonship"))||
      (a==="xenos"&&e.form.id==="Blackship")));
    const flagshipChoice=all.find(e=>e.player)||patrolFlag||all.find(e=>q(e,"Sepulchre")||q(e,"Main Pirate Captain"))||
      highest(cmds)||highest(all.filter(e=>!q(e,"Ghostship")&&e.form.id!=="Fortress"&&!q(e,"Daemonship")));
    if(flagshipChoice)flagshipChoice.flagship=true;
    const lance=distinct(all.filter(usesLance).map(e=>selected(e,"Xenolance roll")?.name).filter(Boolean));
    check(lance.length<=1,"Xenos Vessels · one shared Xenolance roll (p. 182).");
    if(lance.length===1)for(const e of all)if(usesLance(e))e.xenolance=lance[0];
    // The starting Reserve Fleet may contain any ships (p. 369). Ship,
    // squadron and points checks remain independent of fleet composition.
    if(Campaign.reserve(r))return out;
 if(!campaignClanz&&!["harvest","hive","vanguard"].includes(a)){
  const required=["black","legion"].includes(a)?1:mechanicus?Number(budget>=1000):a==="clanz"?part(500):a==="waaagh"?Number(budget>=500):Number(budget>750);
  const allowed=ork.includes(a)?part(500):a==="pirates"?Math.min(3,part(500)):1;
  if(!r.campaign)check(cmds.length>=required,tr("Нужен командующий","Commander required")+" · "+cmds.length+" / "+required);
  max(tr("Командующие","Commanders"),cmds.length,allowed);
 }
 for(const row of quotas(r)){
  check(row.spent<=row.support,tr("Резерв","Reserves")+" · "+types[row.code]+" · "+tr("нужно подходящих кораблей","eligible hulls required")+" "+row.spent+", "+tr("есть","available")+" "+row.support+" (p. 45)");
 }
 if(mode("demi"))check(all.filter(e=>e.form.mode==="demi").reduce((sum,e)=>sum+e.total,0)*2<=budget,"Demiurg Bastion · ≤ 50% of game limit (p. 310).");
 const noLeader=r.campaign&&!cmds.length;
 if(count("Ark"))check(budget>=1000&&(noLeader||all.some(e=>e.form.id==="Ark"&&(e.player||q(e,"Archmagos Veneratus (Ld 9)")))),"Ark Mechanicus · ≥ 1,000 pts and Archmagos Veneratus on board (p. 134).");
 if(!noLeader&&count("Terminus")&&!count("Killer"))check(cmds.some(e=>e.form.id==="Terminus"),"Terminus Est · Warmaster required (p. 198).");
 const sm=n(e=>e.form.race==="SM"||e.form.mode==="venerable");
 const alien=n(e=>["EL","DE","TA"].includes(e.form.race)||e.form.id==="Xenos");
 check(!sm||!alien,"Space Marines · no alien vessels.");
 if(["craft","corsairs"].includes(a)&&mode("reserve"))check(hero,"Eldar Hero required for Craftworld / Corsair reserves.");
 if(mode("det")||mode("escort")||mode("guest")||times("RT auxiliary")){
  max("RT auxiliaries",times("RT auxiliary"),mode("escort"));
  max("Rogue Trader · p. 185",mode("det"),1);
  const esc=mode("escort")+times("RT auxiliary"),guest=mode("guest")-(mechanicus?by("E",e=>e.form.mode==="guest"):0);
  if(esc)check(mode("det")===1&&esc>=2&&esc<=6,"Rogue Trader · 1 cruiser + 2–6 escorts");
  if(guest)check(mode("det")===1&&budget>=1000&&guest===1,"Rogue Trader · 1 cruiser, ≥ 1,000 pts, 1 Kroot or Demiurg.");
 }
 if(mode("het")){
      if(times("Lead main fleet")&&by("E",e=>e.form.mode==="het"))check(all.some(e=>q(e,"Lead main fleet")&&q(e,"Combined Squadron")),"Hereticus · the fleet commander’s personal escorts must join the Combined Squadron (p. 168).");
  const escorts=by("E",e=>e.form.mode==="het")+all.reduce((s,e)=>s+gravEscorts(e).length,0);
  check(count("Blackship")===1&&(!escorts||escorts>=(times("Lead main fleet")?1:2)&&escorts<=6),"Hereticus · 1 Blackship, 0 or 2–6 escorts");
 }
 if(mode("marshal"))check(times("Arbites Marshal"),"Punisher · Arbites Marshal required (p. 168).");
 if(times("Arbites Marshal"))max("Punishers · Arbites Marshal (all sources)",count("Punisher"),3);
 const hereticus=times("Hereticus Inquisitor")+times("Hereticus Lord Inquisitor");
 if(hereticus&&mode("het"))check(!all.some(e=>e.form.mode!=="het"&&commander(e)?.name.startsWith("Hereticus")),
    "Ordo Hereticus · choose either the main fleet commander or a Blackship detachment (p. 168).");
 if(a==="xenos"||mode("het")||hereticus){
  if(times("Radical"))check(all.filter(e=>e.form.id==="Blackship"||commander(e)?.name.includes("Inquisitor")).every(e=>q(e,"Radical")),"Inquisition · choose the same alignment for all Inquisitors and Blackships (p. 165).");
      if(times("Radical"))check(!sm&&!times("Sororitas Prioress")&&!times("Fanatical Crusader")&&!times("Arbites Marshal"),"Radical · no Space Marines or Puritan retinue.");
  else check(!mode("det")&&!alien&&!times("Daemonhost")&&!times("Cartel Crimelord"),"Puritan · no xenos, Rogue Traders or Crimelord.");
 }
 max("Punisher · p. 167",count("Punisher",e=>e.form.mode==="reserve"),part(1000));
 max("Strike Cruiser variants · p. 157",n(e=>selected(e,"Strike variant")),Math.floor(count("Strike gStrike cStrike")/2));
 if(inLists.includes(a)){
  max("Battleships · 1 / 3",B,Math.floor((CL+H)/3));
  max("Battlecruisers + Grand Cruisers",H+G-Number(avengerPair(r)),Math.floor(CL/(a==="armageddon"?1:2)));
  max("Cruisers",C,12);
  if(a==="armageddon"&&cmds.some(e=>commander(e).name.includes("Admiral")))check(by("BGHCL",e=>e.form.race==="IN"),"Admiral · Imperial Navy capital ship required.");
  max("Corsair allies",mode("ally"),1);
  if(a==="calixis"){limit("Exorcist Serpent Chalice",2);limit("Invincible",1);}
  else limit("Serpent",1);
 }
 if(mechanicus){
  const local=by("BGHCL",native);
  max("Battleships",B,Math.floor((CL+G+H)/3));max("Cruisers",C+G+H,15);limit("Ark",1);
  const navy=all.filter(e=>cap(e.form)&&e.form.race==="IN");
  const marine=by("BGHCL",e=>e.form.mode==="marine");
  if(marine)check(!navy.length&&!alien,"Space Marine capital ships · no Navy capital ships or xenos (p. 133).");
  max("Strike Cruisers",count("Strike"),Math.floor(local/3));
  max("Battle Barges",count("Barge"),Math.floor(count("Strike")/3));
  max("Imperial Navy reserves",navy.length,Math.floor((local+count("Bastion"))/3));
  const borrowed=all.filter(e=>!native(e)&&["reserve","marine","guest"].includes(e.form.mode)&&e.form.id!=="Punisher"&&!["Kroot","Stronghold","Bastion"].includes(e.form.id));
  const donorsFor=borrowed.filter(e=>cap(e.form));
  if(donorsFor.length)for(const e of borrowed.filter(e=>e.form.type==="E")){
   const sharedSource=donorsFor.some(ship=>donors[ship.form.id]?.some(d=>
    (ship.form.race!=="IN"&&e.form.race!=="IN"||inLists.includes(d))&&tables[d].includes(e.form.id)));
   check(sharedSource,e.name+" · escort and reserve capital ship must share "+(e.form.race==="IN"?"an Imperial Navy list":"a donor list")+" (p. 133).");
  }
 }
 if(["crusade","dominion","knights"].includes(a)){
  const v=mode("venerable"),barges=count("Barge gBarge")+v;
  max("Battle Barges",barges,Math.min(3,part(1000)));
  max("Venerable Battle Barge",v,budget>=1000?1:0);
  if(barges&&cmds.length&&commander(cmds[0]).name.startsWith("Master")){
   check(v&&a==="dominion"?cmds[0].form.mode==="venerable":cmds[0].form.mode==="venerable"||["Barge","gBarge"].includes(cmds[0].form.id),"Master of the Fleet · assign to Battle Barge (Venerable first in Dominion).");
  }
  max("Cruisers",C+by("GH",e=>e.form.mode!=="venerable"),10);
  limit("Vanguard",part(1500));
  if(a==="knights"){
   check(count("gBarge Slayer"),"Grey Knights · psychic cannon required.");
   max("Terminator Boarding Parties",times("Terminator Boarding Party"),full(500));
  }
 }
 if(a==="xenos"){
  max("Cruisers",C+G+H-count("Blackship"),12);
  limit("Firedagger",6);limit("Strike",3);
  const b=count("Blackship");
  if(budget>1000)check(b,"Blackship required above 1,000 pts.");
  const second=budget>1000&&!times("Radical")&&!times("Combined Squadron");
  max("Blackships",b,second?2:1);
  if(b&&cmds.length)check(cmds[0].form.id==="Blackship","Inquisitor · assign to Blackship.");
 }
 if(["black","legion","nemesis"].includes(a)){
  max("Battleships",B,Math.floor((CL+H)/3));
  max("Grand Cruisers",G,Math.floor((CL+H)/3));
  max("Heavy Cruisers",H,Math.floor(CL/2));max("Cruisers",C,12);
  if(a==="nemesis"){
   limit("Dethroner Blasphemer Hecate",1);limit("Devastation Pagan",2);limit("Apostate",6);
   max("Renegade Captains",times("Renegade Captain"),3);
   max("Carriers · p. 228",n(e=>cap(e.form)&&Reference.arms(e).some(w=>/launch bay/i.test(w[0]))),Math.floor((B+G+H+C)/2));
  }else{
   if(!count("Killer Terminus"))flagship(all.filter(e=>e.form.id!=="Fortress"&&!q(e,"Daemonship")),cmds[0]);
   const crews=all.filter(e=>cap(e.form)&&!q(e,"Daemonship")&&(e.form.mode==="csm"||q(e,"Chaos Space Marines")||a==="legion"&&native(e)));
   const legionOf=e=>e.form.id==="Terminus"?"Death Guard":selected(e,"Legion")?.name;
   const leader=crews.find(commander);
   const inherited=leader&&legionOf(leader);
   for(const e of crews){
    if(!inherited||e===leader||q(e,"Chaos Lord")||legionOf(e))continue;
    e.inheritedLegion=inherited;
    if(Object.hasOwn(marks,inherited)&&selected(e,"Mark")?.name!==marks[inherited])
     e.messages.push(inherited+" · "+(marks[inherited]||"no Mark of Chaos")+" · Warmaster’s Legion (p. 191).");
   }
   const chosen=crews.map(e=>legionOf(e)||e.inheritedLegion);
   if(chosen.includes("World Eaters"))check(!chosen.includes("Emperor’s Children"),"World Eaters / Emperor’s Children · rivalry (p. 191).");
   if(chosen.includes("Death Guard"))check(!chosen.includes("Thousand Sons"),"Death Guard / Thousand Sons · rivalry (p. 191).");
   if(inherited)check(crews.every(e=>q(e,"Chaos Lord")||!legionOf(e)||legionOf(e)===legionOf(leader)),"CSM · Warmaster’s Legion unless led by a Chaos Lord (p. 191).");
   if(cmds.some(e=>q(e,"Khorne")))check(!times("Torpedo bombers")&&!times("Orbital mines")&&!times("Special torpedoes"),"Khorne Warmaster · Boarding Torpedoes, Dreadclaws and Thunderhawks only (p. 190).");
        if(count("Devastation"))check(!cmds.some(e=>q(e,"Khorne"))&&!all.some(e=>e.form.id==="Devastation"&&q(e,"Khorne")),"Khorne · no Devastation with this mark or under a Khorne Warmaster (p. 190).");
   max("Chaos Lords",times("Chaos Lord"),3);
   max("Daemonships",times("Daemonship"),part(1500));
   max("CSM crew",times("Chaos Space Marines")+mode("csm"),part(1000));
   limit("Fortress",full(1250));limit("Terminus",1);limit("Killer",budget>=1000?1:0);
   if(!noLeader&&count("Killer"))check(cmds.some(e=>e.form.id==="Killer"&&(e.player||q(e,"Warmaster (Ld 9)")||q(e,"Abaddon"))),"Planet Killer · Ld 9 Warmaster or Abaddon.");
   if(times("Abaddon"))check(budget>1000,"Abaddon · > 1,000 pts");
   limit("Pagan Heretic Schismatic Unbeliever",part(1500));limit("Apostate",3);
  }
 }
 if(a==="corsairs"){limit("Void",full(1000));max("Cruisers",C,12);}
 if(["craft","corsairs"].includes(a)){
  limit("Flame",1);max("Farseers",times("Farseer"),3);
  if(!cmds.length&&times("Ghostship")){
   // A tie permits choosing any eligible ship of the highest value.
   const highest=Math.max(...all.map(actual));
   check(all.some(e=>!q(e,"Ghostship")&&actual(e)===highest),"Ghostship · the flagship must be a non-Ghostship, even without a commander (pp. 44, 246).");
  }
  max("Dragonships",count("Dragonship"),Math.floor(count("Wraithship")/2)+Number(cmds.some(e=>e.form.id==="Dragonship")));
 }
 if(a==="dark"){max("Cruisers",C,12);check(E>=3*C,"Dark Eldar · ≥ 3 escorts per capital ship.");}
 if(a==="harvest"){
  limit("Cairn",count("Scythe"));limit("Reaper",Math.ceil(count("Scythe")/2));limit("Scythe",6);limit("Shroud",3);limit("Jackal Dirge",12);
  max("Sepulchre",times("Sepulchre"),1);max("Fleet re-roll packages",n(e=>selected(e,"Fleet re-rolls")),1);
 }
 if(a==="hive"){
  const hive=count("Hive");limit("Tyranid",2*hive);
  if(hive)check(E>=6*hive&&E<=12*hive,"Hive Ship · 6–12 escorts each.");
  else limit("Drone",0);
  max("Imperatives",times("Hive Mind Imperative"),Math.max(1,Math.floor(hive/2)));
 }
 if(tau.includes(a)){
  const protection=a==="protection";
  if(protection){
   limit("Custodian",full(1000));
   if(!noLeader&&count("Custodian"))check(cmds.some(e=>e.form.id==="Custodian"&&(e.player||q(e,"Kor’O"))),"Custodian · Kor’O required aboard.");
  }else{
   if(budget>750)check(count("Explorer"),"Explorer required above 750 pts.");
   limit("Hero",count("Explorer Merchant"));limit("Protector",Math.floor(count("Hero Merchant")/2));limit("Castellan",count("Defender"));
  }
  limit("Messenger",full(protection?750:500));
  const demiurg=tauDemiurg(r);
  max("Demiurg",demiurg.taken,demiurg.limit);
  max("Kroot",count("Kroot",e=>e.form.mode==="merc"),budget>1500?2:1);
 }

 if(rt){
  max("Allied commander",n(e=>selected(e,"Allied commander")),1);
    for(const e of all.filter(e=>selected(e,"Allied commander"))){
      if(q(e,"Abaddon"))check(budget>1000,"Abaddon · > 1,000 pts (p. 216).");
      if(e.form.race==="SM"&&count("Barge"))check(e.form.id==="Barge","Allied Master of the Fleet · assign to Battle Barge (p. 162).");
      if(e.form.race==="TA"&&count("Custodian"))check(e.form.id==="Custodian"&&q(e,"Kor’O"),"Allied Kor’O · assign to Custodian (p. 313).");
    }
  const {local,limit:slots,demiurg,kroot,allies,battleship}=traderSlots(r);
  max("Capital ships",C+G+H+count("Stronghold Conveyor"),12);
  check(2*count("Exploration tEndeavour")>=local,"≥ 50% Exploration / RT Endeavour");
  check(count("Transport Freighter Cargo")||count("Conveyor")&&!times("Heavy Transport")&&!times("Repair Tender")&&!times("Fuel Tanker"),"Transport capacity required.");
  limit("Conveyor",budget>=1000?1:0);limit("Stronghold",1);
  max("Demiurg",demiurg,slots);
  max("Kroot Warsphere",kroot,slots);
  max("Allied battleship",battleship,allies>=3?1:0);
  max("Auxiliaries",mode("aux"),6);
  max("RT escort squadrons · p. 186",r.squadrons.rtCount,local);
  for(const human of [true,false]){
   const borrowing=all.filter(e=>["reserve","aux"].includes(e.form.mode)&&["IN","CH","AM","SM"].includes(e.form.race)===human);
   const sources=human?[...inLists,"mechanicus","dominion","black","legion"]:["craft","corsairs","dark",...tau];
      const donorAllows=(source,e)=>{
        if(!tables[source].includes(e.form.id))return false;
        if(!selected(e,"Allied commander"))return true;
        if(source==="commerce")return ["Explorer","Hero","Merchant"].includes(e.form.id);
        if(source==="protection")return ["Custodian","Protector","Emissary"].includes(e.form.id);
        return true;
      };
   if(borrowing.length)check(sources.some(source=>borrowing.every(e=>donorAllows(source,e))),"Rogue Trader · one common "+(human?"human":"xenos")+" donor fleet (p. 186).");
  }
 }
 if(a==="pirates"){
  limit("Strike",1);limit("Fraal",budget>=750?1:0);
  max("Cruisers + Fraal",C+B,part(500));
  check(r.squadrons.pirateCount>=C,"Pirates · at least one separate squadron of 3–6 escorts per cruiser (p. 188).");
  const human=all.filter(e=>["E","T"].includes(e.form.type)&&e.form.mode!=="xeno"&&e.form.id!=="Xenos");
  const weapons=human.map(e=>Reference.arms(e).map(row=>row[0]));
  const advanced=weapons.filter(w=>w.some(name=>/torpedo|launch bay|lance/i.test(name))).length;
  max("Ordnance & lances",advanced,weapons.filter(w=>w.length&&w.every(name=>/weapons? battery/i.test(name))).length);
  max("Xenos squadrons",r.squadrons.xenosCount,part(1000));
  const other=all.filter(e=>pool(e.form.type)==="C"&&!commander(e));
  check(cmds.every(c=>other.every(e=>actual(c)>=actual(e))),"Pirate Captains · assign to the most expensive cruisers (p. 188).");
  if(cmds.length>1)check(times("Main Pirate Captain")===1,"Pirate Captains · nominate one Main Pirate Captain (p. 188).");
 }
 if(ork.includes(a)){
  limit("Gorbag Slamblasta Dethdeala Kroolboy",1);max("’Uge ships",B+H,Math.floor(CL/2));
  if(a==="waaagh"){max("Kroozers",CL,6);limit("Hulk",part(1500));}
  else{
   limit("Hulk",cmds.length>=3?1:0);
   for(const i of distinct(all.map(e=>q(e,"Skwadron")))){
    const group=all.filter(e=>q(e,"Skwadron")===i);
    const cmd=group.filter(commander);
    const name="Skwadron "+i+" · ";
    check(cmd.length===1,name+"1 Warlord");flagship(group,cmd[0]);
    if(group.some(e=>e.form.id==="Hulk")){max(name+"Hulk",group.length,1);continue;}
    const get=types=>group.filter(e=>types.includes(e.form.type)).length;
    const uge=get("BH"),big=get("CL"),rok=get("X"),esc=get("E");
          const autoRoks=group.filter(e=>e.form.id==="Rok"&&!q(e,"Squadron")).length;
          const rokUnits=r.squadrons.roks.get(i)||0;
    const slots=2+Campaign.extraRolls(group.find(e=>e.player)||cmd[0]||group[0]);
    const {min,max:possible}=r.squadrons.tiddlas.get(i)||{min:0,max:0};
    check(esc>=3&&uge<=1&&uge+Math.ceil(big/2)+rokUnits+Math.ceil(autoRoks/4)+min<=slots&&uge+big+rokUnits+autoRoks+possible>=slots,name+"1 Tiddla + "+(slots-1)+" choices (p. 287).");
    if(group.some(e=>e.form.mode==="blood"))check(group.some(e=>q(e,"Blood Axes")),name+"Blood Axes required.");
    if(group.some(e=>q(e,"Snakebites")))check(!big&&!uge,name+"Snakebites · Escorts / Roks / Hulk only.");
   }
  }
 }
 return out;
}
function composition(e,r,framed=false){
 const options=e.form.options.flatMap((o,i)=>{
  const v=e.counts[i];
  if(o.base&&o.name==="Large base")return [];
  if(o.defaultLabel)return [v?o.label:o.defaultLabel];
  if(e.combined&&o.name==="Squadron")return [];
  if(framed&&(o.escort||["Skwadron","Squadron","Combined Squadron"].includes(o.name)))return [];
  if(!v||o.name==="Carrier"||o.name==="Random Navy Crew Skill"&&e.crewShared)return [];
  if((e.promotion||e.officerAward)&&(o.group==="Commander"||o.group==="Detachment commander"||o.name==="Lead main fleet"))return [];
  if(e.promotion?.grants.includes(o.name))return [];
  return ["Skwadron","Squadron","Combined Squadron"].includes(o.name)?[o.name+" "+v]:[(v===1?"":v+" × ")+o.name+(Campaign.awarded(e,o.name)?" (Appeals)":"")];
 });
 if(Reference.largeBase(e))options.push(tr("Большая база 60 мм","Large base 60mm"));
 if(e.form.id==="Flame")options.push("Aspect Warrior Fighting Crew · included");
    if(e.officerAward)options.unshift(e.officerAward+" (Appeals)");
 if(e.promotion)options.unshift(Campaign.summary(e.promotion));
 if(e.flagship)options.unshift(e.player?tr("Флагман игрока","Player flagship"):tr("Флагман","Flagship"));
    if(e.xenolance&&!q(e,e.xenolance))options.push(e.xenolance);
    if(e.form.id==="Ark")options.push("Repulsor Shielding","Augmented Weapon Relays");
    if(e.form.id==="Terminus")options.push("Mark of Nurgle · included");
    if(e.gubbins)for(const name of e.gubbins)if(!q(e,name))options.push(name+" · shared");
    if(e.carrier)options.push("Carrier #"+e.carrier+(e.parentName?" · "+e.parentName:""));
 if(e.widowmakers&&!q(e,"Widowmakers"))options.push("Widowmakers");
 if(!framed&&e.combined)options.push("Combined Squadron "+e.combined);
    if(!framed&&gravEscorts(e).length&&!q(e,"Combined Squadron"))options.push("Combined Squadron");
 if(e.inheritedLegion)options.push(e.inheritedLegion+" (Warmaster)");
 if(e.crewShared)options.push("Crew Skill · shared");
 return [native(e)?types[e.form.type]:e.section,...options].join(" · ");
}
function notes(f){
 const pages=[parseInt(f.page)];
 if(isReserve(f))pages.push(45);
 if(f.mode==="borrow")pages.push(121);
 if(f.mode==="marine"||f.mode==="mech")pages.push(f.fleet==="calixis"?130:133);
 if(["det","escort","guest"].includes(f.mode))pages.push(185);
 if(["het","marshal"].includes(f.mode))pages.push(168);
 return f.section+" · BBGM pp. "+distinct(pages).join(", ");
}
for(const [id,forms] of Object.entries(fleets)){
 // Catalog rows are unique. Alternate acquisition routes and historical
 // names are still resolvable by section + name in JSON and compact links.
 const sections=[],otherForms=new Map(),catalogue=[];
 const alias=(old,form)=>{
  if(!otherForms.has(old.section))otherForms.set(old.section,new Map());
  otherForms.get(old.section).set(old.name,form);
 };
 for(const f of forms){
  setup(f);
  f.note=notes(f);
  if(f.mode==="venerable"&&f.id==="cVengeance"){
   alias(f,forms.find(g=>g.id==="Vengeance"&&g.mode==="venerable"));continue;
  }
  if(id==="pirates"&&f.mode==="native"&&keys(rtAll).includes(f.id)&&f.id!=="Exploration"){
   f.retired=true;alias(f,f);continue;
  }
  if(f.mode==="guest"&&tau.includes(id)){
   alias(f,forms.find(g=>g.mode==="merc"&&g.id===f.id));continue;
  }
  if(f.mode==="guest"&&f.id==="Bastion"){
   const direct=forms.find(g=>g.mode==="demi"&&g.id==="Bastion");
   direct.otherSection=f.section;f.otherSection=direct.section;
   alias(f,f);continue;
  }
  catalogue.push(f);
  let group=sections.find(s=>s.name===f.section);
  if(!group){group={name:f.section,forms:[]};sections.push(group);}
  group.forms.push(f);
 }
 fleets[id]=catalogue;
 registerArmy(id,{sections,otherForms,composition,validate,prepare:r=>Squadrons.prepare(r),reminders:r=>Squadrons.reminders(r)});
}
return {isCapital,colossal,batchShip,quotas,traderSlots,tauDemiurg,supportCruiser,avengerPair,gravEscorts,usesLance,fleets,types,isReserve,q,commander,hulls,hasPrioress,gubbin};
})();
