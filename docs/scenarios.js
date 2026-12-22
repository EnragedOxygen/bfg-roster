"use strict";

// Only forces bought or supplied for a one-off game belong here. Never use them
// as donors, commanders or support for the regular fleet.
const Scenarios=(()=>{
  const names={
    raid:"Raiders · Defender · 63",ring:"Defensive Ring · Defender · 65",
    attackRing:"Defensive Ring · Attacker · 65",convoy:"Convoy · Defender · 66",
    fort:"Star Fort Assault · 73",ex:"Exterminatus! · Attacker · 75",
    defence:"Exterminatus! · Defender · 75",assault:"Planetary Assault · Attacker · 78",
    planet:"Planetary Assault · Defender · 78"
  };
  const mines={minefield:["Minefield",60,2],mine:["Orbital Mine",5,20]};
  const ground={air:["Air Base",20,3],laser:["Defence Laser Silo",15,3],missile:["Missile Silo",10,3]};
  const normal={
    fortress:["Blackstone Fortress",400,1],station:["Space Station",100,1],dock:["Orbital Dock",100,1],
    platform:["Orbital Weapons Platform",30,3],orbLaser:["Orbital Defence Laser Platform",30,3],launcher:["Orbital Torpedo Launcher",30,3],
    enforcer:["Enforcer",150,1],commander:["Commander",130,1],defender:["Defender",120,1],
    monitor:["Defence Monitor",60,3],fireship:["Fireship",10,6],...mines,...ground
  };
  const markers={boarding:["Boarding Torpedoes · S4",12],bomber:["Bomber marker",8],fighter:["Fighter marker",7]};
  const orbital={way:["Waystation",30,1],city:["Orbital City",180],port:["Orbital Port",280],security:["Security Orbitals",80],
    core:["Core Module",20],bay:["Launch Bay",10],hook:["Gravitic Hook",5],rail:["Railgun Battery",15],
    ion:["Ion Cannon Turret",15],factory:["Manufacturing & Research",10],habitat:["Habitat",5],orca:["Orca",25],rig:["Nicassar rig · core",20],rigHook:["Rig · Gravitic Hook",5],dhow:["Nicassar Dhow",45]};
  function defences(a){
    if(a==="harvest")return {gauss:["Defence Laser Silo · Gauss Particle Whips",15,3]};
    if(["hive","vanguard"].includes(a))return markers;
    if(["clanz","waaagh"].includes(a))return {...mines,...ground,fireship:normal.fireship,rok:["Rok",40,4]};
    if(["craft","corsairs","dark"].includes(a))return {...mines,spire:[a==="dark"?"Tormentor":"Haven",200],
      laserPlatform:["Laser Defence Platform",50],torpPlatform:["Torpedo Platform",50]};
    if(["protection","commerce"].includes(a))return orbital;
    return normal;
  }
  function model(r,id){
    const a=r.army,eldar=["craft","corsairs","dark"].includes(a),tau=["commerce","protection"].includes(a);
    const ork=["clanz","waaagh"].includes(a),ty=["vanguard","hive"].includes(a);
    const rolls=Math.ceil(r.budget/500),def=["defence","planet","ring"].includes(id);
    const fields={},notes=[],errors=[];
    const require=(ok,msg)=>{if(!ok)errors.push(msg);};
    const limit={raid:1000,ring:300,attackRing:600,convoy:300,fort:1000}[id];
    if(limit)require(r.budget<=limit,names[id]+" · maximum "+limit+" pts.");
    const transport=tau?"Courier":a==="dark"?"Slaver Corsair":eldar?"Eldar":"standard";
    if(id==="attackRing")require(r.entries.reduce((v,e)=>v+(e.form.type==="E"?e.total:
    Fleet.gravEscorts(e).reduce((sum,h)=>sum+h.cost,0)),0)>=300,
      "Defensive Ring · at least 300 pts in escort squadrons (p. 65).");
    if(id==="fort")notes.push("One central Ramilies star fort. No additional defences (p. 73).");
    if(id==="ex"){
      const count=r.entries.filter(e=>e.exterminator).length;
      require(count>=1&&count<=Math.ceil(r.budget/1000),"Exterminators · "+count+" / 1–"+Math.ceil(r.budget/1000)+" (p. 75).");
      notes.push("Designate the Exterminator in the ship editor. Replace one prow system unless exempt (pp. 75, 153, 195, 197).");
    }
    const needs=["convoy","raid","assault"].includes(id);
    if(needs&&r.entries.some(e=>e.form.id==="Governor"))notes.push("Governor · Transport Capacity 1 (p. 124).");
    if(needs&&a==="harvest")errors.push("Necrons cannot take the transport role in this scenario (pp. 78, 324).");
    else if(id==="convoy"||id==="raid"&&eldar){
      notes.push("2 × 3 "+transport+" Transports · Ld "+(eldar||tau?7:6)+" · separate from fleet points.");
      if(id==="convoy"&&tau)fields.merchant=["Merchant Heavy Transport · replaces 3 Couriers",0,2];
    }else if(id==="raid"){
      notes.push("Roll three times on p. 63. Keep Decoys and Q-ships secret. Transport Leadership 6.");
    }else if(id==="assault"){
      const pods=r.entries.some(e=>e.form.mode==="venerable"||["Barge","Strike","gBarge","gStrike"].includes(e.form.id)||
        (e.form.race==="CH"&&"BGHCL".includes(e.form.type)&&!Fleet.q(e,"Daemonship")&&
          (e.form.mode==="csm"||Fleet.q(e,"Chaos Space Marines")||a==="legion"&&e.form.mode==="native")));
      if(r.entries.some(e=>Fleet.commander(e)?.name.startsWith("Hereticus")))
        notes.push("Ordo Hereticus · "+rolls+" additional Transport(s) for the equal enemy limit (pp. 78, 169).");
      if(ty||a==="traders")notes.push("No free transports (p. 78).");
      else if(eldar||pods){
        const count=3*Math.floor(r.budget/1500);
        notes.push("Planetary Assault · "+count+" "+transport+" Transports · 3 per full 1,500 pts · Ld "+(eldar?7:6)+" (p. 78).");
      }
      else{
        const n=Math.ceil(r.budget/750);
        notes.push("Record "+n+" D6 result(s) from p. 78. Free transports · Ld 6.");
        fields.small=["1–"+(tau||ork?4:3)+" · 3 "+transport+" Transports",0,n];
        fields.heavy=[ork?"5 · Ork Landa":tau?"5 · Merchant Transport":"4–5 · Heavy Transport",0,n];
        fields.special=["6 · "+(ork?"Rok":tau?"Kroot Warsphere · basic":"High Conveyor"),0,n];
        if(tau)fields.merchant=["Replace 3 Couriers with 1 Merchant Heavy Transport",0,n];
      }
    }
    if(def){
      if(ty){
        if(a==="hive")Object.assign(fields,markers);
        notes.push("Hive Ship required. Ordnance only, up to 10% of fleet limit in multiples of five (p. 338).");
      }else if(id==="ring")notes.push("Roll for the central dock or station, then three times on the defence table (p. 65).");
      else{
        fields.dice=["Σ "+rolls+"D6 × 10 pts · "+tr("введите сумму кубиков, 0 для случайной таблицы","enter dice sum, 0 for random table"),0,6*rolls];
        Object.assign(fields,defences(a));
        notes.push("Separate defence allowance. Zero dice sum uses random defences from p. 361. Record paid purchases only.");
        if(id==="defence")notes.push("Up to 25% of regular fleet points may also buy defences (p. 75).");
        if(tau)notes.push("Tau orbitals only. Include one Waystation. Each core supports up to four additional modules (p. 302).");
      }
    }
    return {fields,notes,errors,def,ty,rolls};
  }

  function apply(r,scenario,sort){
    if(scenario===undefined)return [];
    const invalid=()=>{throw new Error("Invalid scenario data");};
    if(!scenario||typeof scenario.id!=="string"||!Object.hasOwn(names,scenario.id))invalid();
    const {id}=scenario;
    const {fields,notes,errors,def,ty,rolls}=model(r,id);
    const choices=[];
    let cost=0;
    for(const [key,n] of Object.entries(scenario)){
      if(key==="id")continue;
      if(!Number.isSafeInteger(n)||n<0||n>99999)invalid();
      // Keep old Tau saves readable. Excluded assets never consume the defence allowance.
      if(fields.way&&(Object.hasOwn(mines,key)||Object.hasOwn(ground,key))){
        if(n)errors.push("Tau · "+normal[key][0]+" × "+n+" excluded. Reselect the scenario to remove it (p. 302).");
        continue;
      }
      // Drop pods replace assault transport rolls. Keep the rolls dormant
   // so that removing the ship restores the previous scenario selection.
   if(id==="assault"&&!fields.small&&["small","heavy","special"].includes(key))continue;
   if(!Object.hasOwn(fields,key))invalid();
      const [name,price,max]=fields[key];
      if(n>max)errors.push(name+" · "+n+" / "+max);
      if(n&&key!=="dice"){
    const type=Object.hasOwn(ground,key)||key==="gauss"?1:
     Object.hasOwn(orbital,key)||["fortress","station","dock","platform","orbLaser","launcher","laserPlatform","torpPlatform","spire"].includes(key)?2:0;
    choices.push({text:n+" × "+name,type,price:n*price});
   }
      cost+=n*price;
    }
    const qty=key=>scenario[key]||0;
    const sum=keys=>keys.split(" ").reduce((s,k)=>s+qty(k),0);
    if(fields.small&&sum("small heavy special")!==Math.ceil(r.budget/750))errors.push("Planetary Assault · record one transport result per started 750 pts (p. 78).");
    if(fields.merchant&&qty("merchant")){
      const groups=id==="convoy"?2:qty("small");
      if(qty("merchant")>groups)errors.push("Tau · three Courier Transports per Merchant replacement (pp. 313–314).");
      else notes.push("After replacement · "+(3*(groups-qty("merchant")))+" Couriers + "+(qty("merchant")+qty("heavy"))+" Merchant Heavy Transport(s).");
    }
    if(def&&ty){
      if(cost&&(!r.entries.some(e=>e.form.id==="Hive")||cost%5||cost*10>r.budget))errors.push("Ordnance · Hive Ship required, ≤ 10%, total divisible by five (p. 338).");
      notes.push("Ordnance · "+cost+" / "+Math.floor(r.budget/50)*5+" pts.");
    }else if(fields.dice){
      const dice=qty("dice"),bonus=dice*10,extra=Math.max(0,cost-bonus);
      if(dice&&dice<rolls)errors.push("Defence dice sum · "+rolls+"–"+6*rolls);
      if(extra>(id==="defence"?Math.floor(r.budget/4):0))errors.push("Planetary Defences · allowance exceeded (pp. 75, 78).");
      if(fields.way){
        if(qty("port"))notes.push("Each Tau Orbital Port includes three Orcas at Ld 7 (p. 303).");
        if(!qty("way")&&dice)errors.push("Waystation required (p. 302).");
        if(sum("bay hook rail ion factory habitat")>4*qty("core")||qty("rigHook")>4*qty("rig")||qty("orca")>qty("hook")||qty("dhow")>qty("rigHook"))
          errors.push("Tau orbitals · 4 modules per core, 1 craft per matching hook (p. 302).");
      }
      notes.push("Planetary Defences · "+cost+" pts · "+bonus+" pts allowance · "+(id==="defence"?extra+" pts from regular fleet.":extra+" pts over allowance."));
      if(id==="defence")r.total+=extra;
    }
    r.messages.push(...errors);
    if(sort==="type")choices.sort((a,b)=>a.type-b.type);
  if(sort==="asc"||sort==="desc")choices.sort((a,b)=>sort==="asc"?a.price-b.price:b.price-a.price);
  return [names[id],...choices.map(c=>c.text),...notes];
  }
  function controls(r,id,values,esc){
    if(!id)return "";
    const {fields,notes}=model(r,id);
    return notes.map(v=>'<p class="subtle">'+esc(v)+'</p>').join("")+Object.entries(fields).map(([key,[label,cost,max]])=>
      '<label class="scenario-choice"><span>'+esc(label)+(cost?' · '+cost+' pts':'')+'</span>'+(max===1&&(values[key]||0)<=1?
      '<input type="checkbox" data-scenario="'+key+'"'+(values[key]?' checked':'')+'>':
      '<input type="number" step="1" min="0" max="'+(max??99999)+'" data-scenario="'+key+'" value="'+(values[key]||0)+'">')+'</label>').join("");
  }
  return {names,apply,controls};
})();
