"use strict";
const Reference=(()=>{
 const {q,quotas,gubbin}=Fleet;
 const names=()=>({B:tr("Линкоры","Battleships"),C:tr("Крейсеры","Cruisers"),E:tr("Эскорты","Escorts")});
 const tau=r=>["commerce","protection"].includes(r.army);
 function quotaRows(r){
  if(Campaign.reserve(r))return [];
  const rows=quotas(r).map(v=>({label:names()[v.code],support:v.support,n:v.n,free:v.free,over:v.spent>v.support,
    marine:v.mixed?Math.floor(Math.max(v.support-v.spent,0)/2):null}));
  if(tau(r)){
    const {capital,taken,limit}=Fleet.tauDemiurg(r);
    rows.push({label:"Demiurg",tau:true,support:capital,n:taken,free:Math.max(0,limit-taken),over:taken>limit});
  }
  if(r.army==="traders"){
    const v=Fleet.traderSlots(r);
    const add=(label,support,n,limit)=>rows.push({label,support,n,free:Math.max(0,limit-n),over:n>limit});
    add("Demiurg",v.local,v.demiurg,v.limit);
    add("Kroot Warsphere",v.local,v.kroot,v.limit);
    add(tr("Союзный линкор","Allied battleship"),v.allies,v.battleship,Number(v.allies>=3));
  }
  return rows;
 }
 function summary(r){
  const rt=r.army==="traders";
  const support=tr("в расчёте","support");
  const taken=rt?tr("взято","taken"):tr("резерв","reserves");
  return quotaRows(r).map(v=>v.label+" · "+(v.tau?"Tau Capital Ships":support)+" "+v.support+" · "+
    (v.tau?tr("взято","taken"):taken)+" "+v.n+" · "+tr("доступно","free")+" "+v.free+(v.marine!=null?" / SM "+v.marine:""));
 }
 function quota(r){
  const rows=quotaRows(r),rt=r.army==="traders";
  if(!rows.length)return "";
  const explanation=tr("На резервный корабль нужны три штатных корабля того же класса.","Each reserve needs three native ships of its class.")+
    (Fleet.fleets[r.army].some(f=>f.id==="Bastion")?tr(" Bastion тоже считается крейсером для резервов."," Bastions also count as cruisers for reserves."):"")+
    (tau(r)?tr(" На каждые три Tau Capital Ships можно взять один Bastion или Stronghold."," Every three Tau capital ships allow one Bastion or Stronghold."):
      rt?tr(" На три собственных крейсера RT можно независимо взять по одному Demiurg и Kroot. Три союзника или резерва в сумме открывают один союзный линкор."," Each three RT cruisers also allow one Demiurg and one Kroot independently. Three allies or reserves combined unlock one allied battleship."):"");
  return '<details class="quotabox" open><summary>'+(tau(r)?tr("Резервы и союзники","Reserves and allies"):tr("Резервы","Reserves"))+' <span>BBGM · '+(rt?"186":tau(r)?"45, "+ARMY_INDEX[r.army].page:"45")+'</span></summary><table><thead><tr><th>'+tr("Класс","Class")+'</th><th>'+tr("В расчёте¹","Ships¹")+'</th><th>'+tr("Взято","Taken")+'</th><th>'+tr("Доступно","Free")+'</th></tr></thead><tbody>'+
    rows.map(v=>'<tr'+(v.over?' class="overquota"':'')+'><td>'+v.label+'</td><td>'+v.support+'</td><td>'+v.n+'</td><td>'+v.free+(v.marine!=null?' · SM '+v.marine:'')+'</td></tr>').join("")+
    '</tbody></table><p>¹ '+explanation+
    (r.army==="calixis"?tr(" Для Space Marines в Calixis нужно два. Квота общая."," Calixis Space Marines use two instead, from the same pool."):"")+'</p></details>';
 }
 function headers(e){return ["Type / Hits","Speed","Turns","Shields","Armour",e.form.race==="TY"?"Spores":"Turrets"];}
 function key(e){
  const h=e.form;
  if(h.id==="Merchant"&&!q(e,"Ion cannons")||h.id==="Explorer"&&q(e,"Bor’kan configuration")||h.id==="Hero"&&q(e,"Tolku configuration")||["Emissary","Protector"].includes(h.id)&&!q(e,"Assault"))return h.page+"b";
  return h.page;
 }
 function stats(e){
  const row=PROFILES[key(e)]?.slice();if(!row)return;
  const has=k=>q(e,k);
  if(has("Nurgle"))row[0]=row[0].replace(/\d+$/,v=>String(+v+1));
  if(has("6 hits"))row[0]="Cruiser/6";
  if(e.form.id==="Kroot")row[0]="Special/"+(10+2*(has("+2 HP")-has("−2 HP")));
  if(has("Advanced Shielding")||has("Additional shield")||has("Extra Power Field")||has("+1 Shield"))row[3]=String(Number(row[3])+1);
  if(has("Extra turrets")||gubbin(e,"Extra Turrets")||has("+1 Turret")||has("Ship Defence Grid"))row[5]=String(Number(row[5])+1);
  if(has("Furious prow")||has("Armoured prow"))row[4]="6+ front / 5+";
  if(has("Dauntless prow"))row[4]="5+";
    if(["Hero","Custodian","Protector","Emissary"].includes(e.form.id))row[4]="6+ front / 5+";
    if(has("Armoured prow"))row[2]="45°";
  if(has("Fast Clipper")||e.evilSunz||has("Advanced Drive Technology")||has("Advanced Engines"))row[1]=(parseInt(row[1])+5)+"cm";
  if(has("Gravitic Thrusters"))row[2]=(2*parseInt(row[2]))+"°";
    if(has("Reduced launch bays")||gubbin(e,"Soopa Boostas")&&e.form.id!=="Hulk")row[1]=(parseInt(row[1])+5)+"cm";
  if(has("Maniac Turrets"))row[5]="D3";
  if(has("Extra Turrets")&&e.form.type!=="E")row[5]=String(Number(row[5])+1);
  if(e.form.id==="Conveyor"){row[3]=String(+row[3]+has("Repair Tender"));row[1]=(15+5*has("Fuel Tanker"))+"cm";}
  return row;
 }
 // BBGM p. 7 and hull-specific Tractor Fields. Re-evaluate the *fitted*
 // profile so a temporary upgrade never overwrites the user's base choice.
 function baseRule(e){
  const special={Void:233,Grunt:280,Custodian:298}[e.form.id];
  if(special)return "BBGM "+special;
  const row=stats(e);
  if(Number(row?.[0].split("/").at(-1))>=11)return "11+ Hits";
  if(Number(row?.[3])>=3)return "3+ Shields";
  return "";
 }
 const largeBase=e=>!!(baseRule(e)||q(e,"Large base")||q(e,"Traktor Field"));
 const exempt=e=>e.form.mode==="venerable"||["Killer","Fortress","Barge","gBarge"].includes(e.form.id);
  function arms(e,beforePayload=false,beforeScenario=false){
    const rows=profile(e,beforePayload);
    if(e.exterminator&&!beforeScenario&&!exempt(e)){
      const target=rows.filter(row=>/^Prow/i.test(row[0]))[e.exterminator-1];
      if(target)rows[rows.indexOf(target)]=["Armageddon Weapon","Planetary targets","—","Front"];
    }
    return rows;
  }
  function profile(e,beforePayload){
  const {id}=e.form,has=k=>q(e,k);
  let rows=(WEAPONS[key(e)]||[]).map(r=>r.slice());
  function select(names,start=0,prefix=""){
   return names.flatMap((name,i)=>has(name)&&rows[start+i]?[[prefix+rows[start+i][0]+(has(name)>1?" ×"+has(name):""),...rows[start+i].slice(1)]]:[]);
  }
  if(id==="Hive")return [...select(["Prow pyro-acid","Tentacles & claws","Prow bio-plasma","Prow torpedoes"],0,"Prow · "),...select(["Thorax pyro-acid","Thorax bio-plasma","Thorax launch bay"],4,"Thorax · "),...select(["Side pyro-acid","Side bio-plasma","Side launch bay"],7,"Side · ")];
  if(id==="Tyranid")return [...select(["Prow pyro-acid","Prow tentacles","Prow claws","Prow torpedoes"],0,"Prow · "),...select(["Thorax tentacles","Thorax claws","Thorax torpedoes"],4,"Thorax · "),...select(["Side pyro-acid","Side bio-plasma"],7,"Side · ")];
  if(id==="Scout"||id==="Drone")return select(["Pyro-acid","Feeder tentacles","Bio-plasma discharge"]);
  if(id==="Kraken")return select(["Pyro-acid","Feeder tentacles","Massive claws","Torpedoes"]);
  if(["Wraithship","Dragonship","Shadowhunter"].includes(id))rows=select([id==="Shadowhunter"?"Phantom lance":"Pulsar lance","Weapons battery","Torpedoes","Launch bays"]);
  if(["Torture","Corsair","Succubus"].includes(id))rows=[rows[0],...select(["Torpedoes","Phantom lance",...(id==="Torture"?["Impaler","Launch bays"]:["Weapons battery","Impaler"])],1)];
  if(id==="Basha")rows=[...rows.slice(0,2),...select(["Gunz","Heavy gunz","Torpedo launcha"],2)];
  if(has("Fast Clipper"))return [];
  if(e.widowmakers)rows=rows.filter(row=>!/weapons? battery/i.test(row[0]));
  if(id==="Hammer")rows[2][0]="OR "+rows[2][0];
    if(id==="Bastion")rows.push(["OR Dorsal Torpedoes","Speed: 30cm","4","All round"]);
  if(id==="Kroot"){rows[0][2]=String(12+2*(has("+2 HP")-has("−2 HP")));if(has("+15cm range"))rows[0][1]="45cm";}
  if(e.form.mode==="venerable"&&id!=="Seditio"){
   if(has("Refit · S6 torpedoes")){
    rows=rows.filter(row=>!row[0].startsWith("Prow"));
    rows.unshift(["Prow Torpedoes","Speed: 30cm","6","Front"]);
   }
   for(const row of rows)if(/launch bay/i.test(row[0])){
    row[1]="Thunderhawks: 20cm";row[2]=Math.ceil(parseInt(row[2])/2)+" squadrons";
   }
  }
  rows=rows.flatMap(row=>{
    const name=row[0];
    if(has("Dauntless prow")&&/Prow Nova Cannon/i.test(name))return [["Prow Lance Battery","30cm","3","Front"]];
      if(has("Hammer of Justice")&&/weapons? battery/i.test(name)){row[1]="45cm";row[2]="6";}
    if(id==="Hulk"&&has("Torpedo Bommerz")&&/launch bay/i.test(name))row[1]+=" / Torpedo Bommerz: 20cm";
    if(has("30cm batteries")&&/Weapons Battery/i.test(name)){row[1]="30cm";row[2]="10";}
    if(has("Lance gun decks")&&/Weapons Battery/i.test(name))return [[name,"45cm","4",row[3]],[name.split(" ")[0]+" Lance Battery","45cm","2",row[3]]];
    if(has("Dorsal lance")&&id!=="Slayer"&&/Prow Torpedo/i.test(name))return [];
    if(/launch bay/i.test(name)){
        if(id==="mDictator")row[1]="Furies: 30cm / Starhawks: 20cm";
        if(e.form.fleet==="nemesis")row[1]="Furies: 30cm / Marauders: 20cm / Sharks: 30cm";
        if(has("Shark Assault Boats")||has("Ordo Xenos Stormtroopers"))row[1]+=" / Sharks: 30cm";
        if(has("Assault Karrier"))row[1]="Assault Boats: 30cm";
        if(has("Thunderhawks")||has("Thunderhawk gunships")){
          const size=Math.ceil(parseInt(row[2])/2);
          row[1]="Thunderhawks: 20cm";row[2]=size+(size===1?" squadron":" squadrons");
        }
        if(e.noDreadclaws)row[1]=row[1].split(" / ").filter(w=>!w.includes("Dreadclaw")).join(" / ");
        if(e.khorneFleet)row[1]=row[1].split(" / ").filter(w=>/Dreadclaw|Thunderhawk/.test(w)).join(" / ")||"—";
        if(!beforePayload){
          if(has("Orbital mines"))row[1]="Orbital Mines";
          else if(has("Torpedo bombers"))row[1]+=e.form.race==="OR"?" / Torpedo Bommerz: 20cm":" / Torpedo Bombers: 20cm";
          if(has("Vampire Raiders"))row[1]+=" / Vampire Raiders: 25cm";
        }
      }
      if(has("Gravitic launcher")&&/Torpedo/i.test(name))return [["Gravitic Launcher","Speed: 20–40cm",row[2],row[3]]];
      if(has("Xeno Gravhooks")&&/^(Port|Starboard) Weapons? Batter/i.test(name))row[2]=String(+row[2]/2);
      if(has("Shokk-Attack Lance")&&/Prow Heavy Gunz/i.test(name))return [["Shokk-Attack Lance","30cm","4+","Front"]];
      if(/heavy gunz/i.test(name)&&!has("Torpedo launcha")){
        if(gubbin(e,"Looted Lances")){
          const range=e.form.type==="E"?15:/prow/i.test(name)&&id!=="Rok"?45:30;
          return [[name.replace(/heavy gunz.*/i,"Lance Battery"),range+"cm","2",row[3]]];
        }
        if(gubbin(e,"Maniac Gunners"))row[1]="30cm";
      }
      if(has("Prow bombardment cannon")&&/Prow (Torpedo|Lance)/i.test(name))return [["Prow Bombardment Cannon","30cm","3","L/F/R"]];
          if(has("Nova Cannon")&&/Prow Torpedo/i.test(name))return [WEAPONS[109][0]];
    if(has("Vengeance prow")&&/Torpedo/i.test(name))return [];
    if(has("Furious prow")&&/Torpedo/i.test(name))row[2]="9";
    if(has("Torpedo launcha")&&/Prow Heavy/i.test(name))return [["Torpedo launcha","Speed: 30cm","D6+2","Front"]];
    if(has("Prow torpedoes")&&(/Prow Lance/i.test(name)||id!=="Hammer"&&/Prow Launch/i.test(name)))return [["Prow Torpedoes","Speed: 30cm",id==="Despoiler"?"8":"6","Front"]];
    if(has("Bombardment cannon")&&/Prow Launch/i.test(name))return [["Prow Bombardment Cannon","30cm","3","Front"]];
    if(has("Lance")&&/Prow Bombardment/i.test(name))return [["Prow Lance","30cm","1","L/F/R"]];
    if(has("45cm weapon batteries")&&/Weapons? Battery/i.test(name))row[1]="45cm";
    if(has("45cm dorsal lances")&&/Dorsal Lance/i.test(name))row[1]="45cm";
    if(has("45cm psychic cannon")&&/Psychic/i.test(name))row[1]="45cm";
    if(has("Support · Railguns")&&/Hook/.test(name))return [[name.split(" ")[0]+" Railgun Battery","45cm","2",name.startsWith("Port")?"Front/Left":"Front/Right"]];
    if(has("Reduced launch bays")&&/Launch Bay/i.test(name))row[2]="2 squadrons";
    return [row];
  });
  if(id==="Conveyor"){
   const logistics=has("Repair Tender")+has("Fuel Tanker")+has("Heavy Transport");
   if(logistics)for(const row of rows){
    if(row[0].includes("Dorsal")){row[0]="Dorsal xenolance";row[1]="30cm";row[2]="1";row[3]="L/F/R";continue;}
    row[1]=(30+15*has("Logistics · range"))+"cm";
    if(row[0].includes("Prow"))row[2]=String(+row[2]+logistics+4*has("Logistics · prow firepower"));
    else if(has("Logistics · broadside lances")){row[0]=row[0].split(" ")[0]+" Lance Battery";row[2]="3";}
    else row[2]=String(+row[2]+logistics);
   }
  }
  if(e.khorneFleet)for(const row of rows)if(/Torpedo/i.test(row[0]))row[0]="Boarding Torpedoes";
    if(id==="Xenos"&&e.xenolance){
      rows[0][0]=e.xenolance;
      if(e.xenolance==="Long Range Lances"){rows[0][1]="45cm";rows[0][3]="L/F/R";}
    }
    if(id!=="Hulk"&&(has("Boarding Torpedoes")||has("Assault Karrier")))rows.push(["Boarding Torpedoes","Speed: 20cm","D6+2","Front"]);
    if(id==="Hulk"&&has("Boarding Torpedoes"))rows.push(["Boarding Torpedoes","Speed: 20cm","2D6","—"]);
  if(has("Dorsal bombardment cannon"))rows.push(["Dorsal Bombardment Cannon","30cm","3","L/F/R"]);
  if(has("Dorsal lance"))rows.push(["Dorsal Lance",id==="Slayer"?"60cm":"30cm","1","L/F/R"]);
  return rows;
 }
 function restrictions(f,r,esc){
  if(Campaign.reserve(r))return '<span class="purchase-note">Reserve Fleet · '+tr("Можно брать любые корабли без Support.","Any ships, no Support required.")+' BBGM 369</span>';
  const code="GHCL".includes(f.type)?"C":f.type;
  const hints=[],a=r.army;
  const extra={
   Furious:"Reserve Grand Cruiser · Bastion, Obscurus or 13th Black Crusade.",
   Governor:"Reserve Grand Cruiser · Bastion or Obscurus only.",
   Goliath:"Reserve Grand Cruiser · Bastion or Obscurus only.",
   Invincible:a==="calixis"?"Calixis · 0–1.":"Battleship · 1 per 3 cruisers or battlecruisers. No reserve slot.",
   Serpent:a==="calixis"?"Calixis · 0–2.":"Reserve Battlecruiser · 0–1.",
   Vanguard:"1 per 1,500 pts or part thereof. No reserve slot.",
   Fortress:"1 per full 1,250 pts of the game limit. No commander.",
   Blackship:a==="xenos"?"Up to 1,000 pts: 0–1. Above 1,000 pts: 1 required, maximum 2 for Puritans without a Combined Squadron.":"Hereticus · choose a detachment or command of the main fleet. Use Lead main fleet for a Blackship flagship.",
   Flame:"Aspect Warrior Fighting Crew included (p. 247).",
   Dethroner:a==="black"?"Battleship · 1 per 3 cruisers or heavy cruisers. No reserve slot.":"Warhost Nemesis · 0–1, reduced launch bays.",
   Desecrator:"Battleship · 1 per 3 cruisers or heavy cruisers. No reserve slot.",
   Punisher:f.mode==="marshal"?"Arbites Marshal · No reserve slot. Maximum three Punishers across the fleet.":"1 reserve per 1,000 pts or part thereof. With Arbites Marshal, maximum three Punishers across the fleet.",
   Avenger:["bastion","obscurus"].includes(a)?"Second Avenger needs no extra support (p. 104).":"",
   Ark:"≥ 1,000 pts · Archmagos Veneratus must command this ship.",
   Seditio:"Unique · Ultramarines only.",
   Terminus:"Mark of Nurgle included · flagship unless Planet Killer present."
  };
  if(extra[f.id])hints.push(extra[f.id]);
  if(f.id==="Blackship")hints.push("Radical → Xenotech → Xeno Gravhooks · buy up to 2 special escorts here. Maximum one Defence Monitor. Both count towards the Combined Squadron limit (p. 165).");
  if(a==="dominion"&&code==="C"&&f.mode!=="venerable")hints.push("0–10 cruisers across all sources, including Vanguard and reserves.");
  if(tau(r)&&f.mode==="merc"&&["Stronghold","Bastion"].includes(f.id))
    hints.push("One Bastion or Stronghold per three Tau Capital Ships. Separate from Support (pp. 313–314).");
  if(a==="traders"&&f.mode==="merc")hints.push("Each three Rogue Trader cruisers allow one Demiurg and one basic Kroot Warsphere, in addition to the reserve cruiser. Maximum one Stronghold.");
  if(a==="traders"&&f.mode==="reserve"&&f.type==="B")hints.push("0–1 allied battleship for three reserve cruisers, Demiurg or Kroot combined.");
  if(a==="clanz"&&f.mode==="blood")hints.push("3–10 escorts total, including up to three captured Navy or Chaos escorts.");
  if(f.mode==="reserve"&&a==="black"){
   if(["Pagan","Heretic","Schismatic","Unbeliever"].includes(f.id))hints.push("1 of each class per 1,500 pts or part thereof.");
   if(f.id==="Apostate")hints.push("0–3 in the 13th Black Crusade.");
  }
  if(f.mode==="ally")hints.push("0–1 Corsair cruiser. Counts towards the cruiser limit, grants no support.");
  if(f.fleet==="clanz"&&f.type==="E")hints.push("Skwadron = Warlord’s command. Squadron = one separate Tiddla formation (p. 287).");
  if(f.id==="Terminus")hints.push("Death Guard · p. 191.");
  if(f.mode==="borrow")hints.push("Obscurus · shares Imperial Navy reserve slots. Class upgrades allowed, named variants excluded.");
  if(f.mode==="borrow"&&f.id==="Repulsive")hints.push("Additional shield +15 pts · 45cm dorsal lances are exclusive to Bringer of Despair (p. 203).");
  if(f.options.some(o=>o.unavailable))hints.push(tr("Доступны улучшения класса. Именные варианты другой фракции исключены.","Class upgrades are available. Named variants from another faction are excluded."));
  if(f.mode==="venerable")hints.push("0–1 · ≥ 1,000 pts. Counts as a Battle Barge, keeps original hull type for reserves.");
  if(f.mode==="det")hints.push("0–1 Rogue Trader reserve cruiser (p. 185).");
  if(f.mode==="marine"&&a==="mechanicus")hints.push("1 Strike Cruiser per 3 Mechanicus capital ships. 1 Battle Barge per 3 Strike Cruisers. See p. 133.");
  if(f.mode==="guest"&&f.id==="Bastion")hints.push("Rogue Trader detachment · 1 cruiser, ≥ 1,000 pts, 1 Kroot or Demiurg (p. 185).");
  if(f.mode==="demi")hints.push("Bastions ≤ 50% of the game limit. No support for battleships or grand cruisers.");
  if(f.fleet==="traders"&&f.id==="Cargo")hints.push("One Cargo Vessel satisfies the transport requirement. A lone, unnumbered Cargo Vessel can operate as a transport.");
  if(f.fleet==="craft"&&["Wraithship","Dragonship"].includes(f.id))hints.push("A Ghostship cannot be the flagship, even without a Fleet Commander.");
  if(Fleet.isReserve(f)){
   const row=quotas(r).find(v=>v.code===code);
   if(row&&!(a==="mechanicus"&&f.mode==="marine"))hints.push(names()[code]+" · "+tr("кораблей в расчёте","eligible hulls committed")+" "+row.spent+" / "+row.support);
   if(["craft","corsairs"].includes(a)&&f.mode==="reserve")hints.push("Eldar Hero required.");
  }
  return hints.length?'<span class="purchase-note">'+hints.map(esc).join("<br>")+"</span>":"";
 }
 function source(f,esc){
  return '<a href="'+esc(f.sourceUrl)+'" target="_blank" rel="noopener">'+esc(f.note)+' ↗</a>';
 }
 function escorts(e){
  return Fleet.gravEscorts(e).map(h=>{
    const {name,page}=h;
    if(h.id==="Monitor")return {name,page,stats:["Escort/1","25cm","90°","2","6+","2"],
      arms:[["Lance Battery","30cm","1","Front"],["Weapons Battery","30cm","8","L/F/R"]]};
    if(h.id==="Fireship")return {name,page,stats:["Escort/1","25cm","90°","1","5+","1"],arms:[]};
    const child={form:{...h,options:h.fit?[{name:h.fit}]:[]},counts:h.fit?[1]:[],xenolance:e.xenolance};
    const row=stats(child);
    row[1]="25cm";row[2]="90°";
    return {name,page,stats:row,arms:arms(child)};
  });
 }
 function detail(e,esc){
  const row=stats(e);if(!row)return "";
  return card(e,row,arms(e),esc)+escorts(e).map(h=>'<p><strong>'+esc(h.name)+'</strong> · BBGM '+parseInt(h.page)+'</p>'+card(e,h.stats,h.arms,esc)).join("");
 }
 function card(e,row,weapons,esc){
  return '<div class="statline" lang="en" translate="no">'+headers(e).map((field,i)=>'<span>'+field+' <b>'+esc(row[i])+'</b></span>').join("")+'</div>'+
    (weapons.length?'<details class="armament" lang="en" translate="no"><summary>Armament · '+weapons.length+'</summary><table><thead><tr><th>System</th><th>Range</th><th>Str.</th><th>Arc</th></tr></thead><tbody>'+weapons.map(w=>'<tr>'+w.map(cell=>'<td>'+esc(cell)+'</td>').join("")+'</tr>').join("")+'</tbody></table></details>':"");
 }
 function render(node,r,esc){
  const info=ARMY_INDEX[r.army];
  node.innerHTML='<div class="memo"><a href="'+esc(info.url)+'" target="_blank" rel="noopener">'+esc(info.title)+" · "+esc(info.date)+' ↗</a>'+
   '<p>'+tr("Пороги зависят от лимита очков в настройках ростера. Squadron 0 означает автоматическую группировку эскортов. Крупные корабли с номером 0 действуют отдельно до расстановки.","Thresholds use the game limit set in roster settings. Squadron 0 groups escorts automatically and leaves capital ships independent until deployment.")+'</p>'+
   r.reminders.map(note=>'<p lang="en" translate="no">'+esc(note)+'</p>').join("")+
   r.blocks.map(({clan,frame,rows},i)=>
    (clan&&clan!==r.blocks[i-1]?.clan?'<h3 class="group-head">'+esc(Squadrons.heading(clan))+'</h3>':"")+
    (frame?'<h3 class="group-head">'+esc(Squadrons.heading(frame))+'</h3>':"")+
    rows.map(({copies})=>{const e=copies[0];return '<section><strong>'+esc(Roster.groupName(copies))+'</strong><p>'+esc(Roster.composition(e,r))+'</p>'+detail(e,esc)+source(e.form,esc)+'</section>';}).join("")).join("")+
   '<p><a href="https://github.com/EnragedOxygen/bfg-roster#readme" target="_blank" rel="noopener">'+tr("Источники и границы проверок","Sources and validation coverage")+' ↗</a></p></div>';
 }
 return {baseRule,largeBase,summary,quota,stats,arms,escorts,exempt,headers,detail,source,render,restrictions};
})();
