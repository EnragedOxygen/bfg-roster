"use strict";

// BBGM pp. 369, 373–374, 378–381. Derive benefits from the current rank on
// every decode. Never write them into the purchased loadout or shared counts.
const Campaign=(()=>{
  // Starting fleets, pp. 368–369. The points limit identifies the fleet in
  // both legacy JSON and short links, so there is no second value to sync.
  const sizes={300:"Reserve Fleet",750:"Raiding Fleet",1000:"Patrol Fleet",1250:"Battlefleet"};
  const pureRaiders=["pirates","corsairs","dark","harvest","vanguard"];
  const canLead=(army,budget)=>budget===1250?!pureRaiders.includes(army):
    budget===1000?pureRaiders.includes(army)||["nemesis","clanz","protection"].includes(army):!sizes[budget];
  const reserve=r=>r.campaign&&r.budget===300;
  const heavy=f=>"BG".includes(f.type);
  const canRequestCommander=(r,e)=>[750,1000].includes(r.budget)&&e.flagship&&
    !r.entries.some(ship=>ship.player||ship!==e&&ship.officerAward);
  function checkFleet(r){
    const type=sizes[r.budget];
    const issue=msg=>r.messages.push((type||tr("Кампания","Campaign"))+" · BBGM 369 · "+msg);
    if(!type){
      issue(tr("Выберите лимит рядом с суммой очков — 300, 750, 1 000 или 1 250 очков.","Select a limit beside the points total — 300, 750, 1,000 or 1,250 pts."));
      return;
    }
    for(const e of r.entries)if(e.officerAward&&!e.inquisitorAward&&!canRequestCommander(r,e))
      e.messages.push(tr("Fleet Commander через Appeals доступен флагману Patrol Fleet или Raiding Fleet без командующего (стр. 374).",
        "Appeals · Fleet Commander requires a Patrol or Raiding Fleet flagship without a commander (p. 374)."));
    if(reserve(r))return;
    if(r.budget===1250&&pureRaiders.includes(r.army))issue(tr("У чисто рейдерских фракций нет Battlefleet.","Pure raiding factions have no Battlefleet."));
    if(!r.entries.length)return;
    const capital=r.entries.filter(Fleet.isCapital).length;
    const colossal=r.entries.some(Fleet.colossal);
    if(r.budget===1250){
      const units=capital+r.squadrons.escortUnits;
      if(units<5)issue(tr("Крупные корабли и эскадры эскортов","Capital ships and escort squadrons")+" · "+units+" / 5");
      if(capital<3&&!colossal)issue(tr("Нужно 3 крупных корабля или 1 Colossal Unit.","Requires 3 capital ships or 1 Colossal Unit."));
      return;
    }
    if(colossal)issue(tr("Colossal Units запрещены.","No Colossal Units allowed."));
    if(r.budget===750){
      if(!capital)issue(tr("Нужен хотя бы один крупный корабль.","Requires at least one capital ship."));
      const n=r.squadrons.largeEscortUnits;
      if(n<2)issue(tr("Эскадры из 3 и более эскортов","Squadrons of at least 3 escorts")+" · "+n+" / 2");
    }else{
      const flag=r.entries.find(e=>e.flagship);
      const hasHeavy=Fleet.fleets[r.army].some(f=>f.mode==="native"&&heavy(f));
      const fallback=flag&&!hasHeavy&&Fleet.isCapital(flag)&&
        (r.army!=="xenos"||flag.form.id==="Blackship")&&(r.army!=="dark"||flag.form.id==="Torture");
      if(!flag||!heavy(flag.form)&&!fallback)
        issue(hasHeavy?tr("Флагманом должен быть линкор или гранд-крейсер.","Flagship must be a Battleship or Grand Cruiser."):
          tr("Выберите лучший крупный корабль списка или линкор либо гранд-крейсер из резерва.","Use the best capital ship in the list or a reserve Battleship or Grand Cruiser as flagship."));
    }
  }
  const gods=["Khorne","Tzeentch","Slaanesh","Nurgle"];
  const chaos=a=>a==="black"||a==="legion";
  const tables={
    navy:"Commander|Battle Group Commander|Subsector Commander|Admiral|Fleet Admiral|Solar Admiral",
    inq:"Initiated Inquisitor|Lesser Inquisitor|Inquisitor|Inner Circle Inquisitor|Lord Inquisitor|High Lord Inquisitor",
    traders:"Captain|Rogue Trader|Chartist Captain|Master of Trades|High Merchant|Guildmaster",
    mechanicus:"Explorator Techpriest|Magos Errant|Magos Explorator|Aspiring Archmagos|Archmagos Explorator|Archmagos Veneratus",
    undivided:"Chaos Champion|Exalted Chaos Champion|Tyrant|Chaos Lord|Overlord|Warmaster",
    ork:"Nob|Big Nob|Boss|Big Boss|War Boss|Warlord",
    harvest:"Lord|Bronze Lord|Silver Lord|Golden Lord|Platinum Lord|C’Tan",
    eldar:"Captain|Lord|Shadow Lord|Prince|Shadow Prince|Kinf",
    dark:"Captain|Slavetaker|Incubi|Dracon|Archont|Dread Archont",
    tau:"El’Kor|El’Kais’Kor|El’Mont’Yr|O’Kor|O’Kais’Kor|O’Shovah"
  };
  const pathFor=(a,flag,god)=>{
    const cmd=flag&&Fleet.commander(flag)?.name;
    if(cmd?.startsWith("Hereticus"))return "hereticus";
    if(chaos(a))return god||"undivided";
    if(a==="armageddon"&&flag?.form.id==="Barge")return "marine";
    return ({armageddon:"navy",bastion:"navy",obscurus:"navy",calixis:"navy",nemesis:"navy",
      crusade:"marine",dominion:"marine",waaagh:"ork",clanz:"ork",craft:"eldar",
      corsairs:"eldar",commerce:"tau",protection:"tau"})[a]||a;
  };
  function rank(path,n){
    const i=[6,11,21,31,51].filter(x=>n>=x).length;
    const title=k=>tables[k].split("|")[i];
    const p={path,title:"",ld:[8,8,9,9,10,10][i],rr:[1,2,2,3,3,4][i],extras:[],grants:[]};
    const grant=(name,label=name)=>{p.grants.push(name);p.extras.push(label);};
    const bonus=(name,count)=>{if(count)p.extras.push(count+" × "+name);};
    if(gods.includes(path)){
      const [third,last,power,final]={
        Khorne:["Tyrant","Skulltaker","Chaos Space Marines","Terminator Boarding Party"],
        Tzeentch:["Prophet of Doom","Warpmonger","Vagaries of Fate","Vortex of Chaos"],
        Slaanesh:["Gedonist","Angel of Extasy","Veil of Lust","Sirens Call"],
        Nurgle:["Lord of Decay","Plaguemaster","Rapid Decay","Ark of Pestilence"]
      }[path];
      p.title=["Chaos Champion","Exalted Champion of "+path,third,"Lord of "+path,"Exalted Lord of "+path,last][i];
      p.rr=1;
      if(n>=6)grant(path,"Mark of "+path);
      if(n>=21)grant(power);
      if(n>=51)grant(final);
      return p;
    }
    switch(path){
      case "navy":case "gothic":
        p.title=title("navy");
        if(path==="gothic"){p.rr=1;bonus("Push The Limit",[0,1,1,2,2,3][i]);}
        break;
      case "xenos":case "hereticus":
        p.title=title("inq");
        if(path==="hereticus"){p.rr=0;p.retinue=[1,1,2,3,3,4][i];}
        break;
      case "marine":case "knights":
        p.title="Master of the Fleet";p.ld=10;
        if(path==="knights")p.rr=Math.min(3,p.rr);
        if(n>=11)grant("Honor Guard");
        if(n>=51)grant("Terminator Boarding Party");
        break;
      case "traders":
        p.title=title(path);p.ld=[8,8,8,9,8,10][i];p.rr=[1,1,2,2,2,3][i];
        bonus("Refit",[0,1,1,1,2,2][i]);break;
      case "mechanicus":
        p.title=title(path);p.ld=[7,8,8,9,9,10][i];p.rr=[1,1,2,2,3,3][i];
        bonus("Refit",[0,1,1,1,1,2][i]);break;
      case "undivided":
        p.title=title(path);p.rr=n>=51?2:1;p.marks=[0,1,1,2,2,2][i];
        bonus("Mark of Chaos",p.marks);break;
      case "ork":p.title=title(path);p.ld=null;break;
      case "harvest":
        p.title=title(path);p.ld=null;p.rr=[1,2,2,2,3,4][i];
        if(n>=21)grant("Sepulchre");break;
      case "eldar":case "dark":
        p.title=title(path);p.ld=["+0","+1","+1","+2","+2","+2"][i];
        p.rr=[1,1,2,2,3,path==="dark"?3:4][i];
        if(path==="dark"&&n>=21)grant("Incubi Bodyguards",n>=51?"Incubi 4+":"Incubi 5+");break;
      case "tau":
        p.title=title(path);p.rr=n<6?1:2;bonus("Refit",[0,0,1,1,2,2][i]);break;
      default:return null; // No promotion table in BBGM for Tyranids or Pirates.
    }
    return p;
  }
  function summary(p){
    return [p.title,p.ld!==null?"Ld "+p.ld:"",p.retinue?tr("Свита × "+p.retinue,p.retinue+(p.retinue===1?" henchman":" henchmen")):
      p.rr+" "+(p.rr===1?"re-roll":"re-rolls"),...p.extras].filter(Boolean).join(" · ");
  }
  function details(r){
    const p=r.promotion;
    const desc=r.invalidPlayer?tr("Проверьте флагман игрока","Check player flagship"):r.noPlayer?tr("Без флагмана игрока","Player flagship absent"):
      p?summary(p):tr("В BBGM нет таблицы продвижения для этого флота.","No BBGM promotion table for this fleet.");
    return (sizes[r.budget]?sizes[r.budget]+" · ":"")+"Renown "+r.renown+" · "+desc;
  }
  const mainOption=o=>(o.group==="Commander"&&o.name!=="Abaddon")||o.name==="Lead main fleet";
  const reRoll=o=>["Re-rolls","Fleet re-rolls"].includes(o.group);
  const officer=o=>o.group==="Commander"||o.group==="Allied commander"||
    ["Lead main fleet","Chaos Lord","Renegade Captain","Space Marine Captain","Veteran Rogue Trader"].includes(o.name);
  // Only awardable upgrades already represented in the catalogue. An Appeal
  // is recorded after resolution, not spent out of this turn's allowance.
  const prizes=new Set(["Chaos Lord","Renegade Captain","Space Marine Captain","Veteran Rogue Trader",
    "Honor Guard","Terminator Boarding Party","Chaos Space Marines","Incubi Bodyguards",
    "Aspect Warriors","Farseer","Boarding Torpedoes","Shark Assault Boats","Random Xenotech",
    "Impaler","Imperial Navy Refit","Special torpedoes","Torpedo bombers","Orbital mines"]);
  function eligible(o){
    return !o.escort&&(mainOption(o)||o.group==="Allied commander"||o.group==="Mark"||
      o.group==="Gubbins"||prizes.has(o.name));
  }
  function possible(e){
    return !Fleet.q(e,"Ghostship")&&!Fleet.q(e,"Daemonship")&&
      (e.form.options.some(mainOption)&&e.form.mode!=="het"||Fleet.q(e,"Lead main fleet")||
       e.form.fleet==="harvest"&&"BGHCL".includes(e.form.type));
  }
  const awarded=(e,name)=>!!e.appeals?.includes(name);
  const clanWarlord=(e,o)=>e.form.fleet==="clanz"&&o.name==="Warlord";
  function checked(e,item,active){
    if(item.player!==undefined&&typeof item.player!=="boolean")throw invalid();
    if(item.appeals!==undefined){
      if(!Array.isArray(item.appeals)||item.appeals.length>e.form.options.length||
         new Set(item.appeals).size!==item.appeals.length)throw invalid();
      const names=e.form.options.filter((o,i)=>eligible(o)&&e.counts[i]&&item.appeals.includes(o.name)).map(o=>o.name);
      if(names.length!==item.appeals.length)throw invalid();
      // Older Clanz rosters could record Warlord as an Appeal. It is now
      // a free Skwadron role, never an additional Fleet Commander award.
      const awards=e.form.fleet==="clanz"?names.filter(name=>name!=="Warlord"):names;
      if(active&&awards.length)e.appeals=awards;
    }
  }
  const invalid=()=>new Error(tr("Проверьте Renown, флагман и награды кампании.","Check Renown, flagship and campaign awards."));
  function prepare(raw,r){
    const n=raw.renown===undefined?1:raw.renown;
    if(!Number.isSafeInteger(n)||n<1||raw.god!==undefined&&(!chaos(r.army)||!gods.includes(raw.god))||
       raw.noPlayer!==undefined&&typeof raw.noPlayer!=="boolean"||raw.entries.filter(e=>e.player).length>1)throw invalid();
    if(!r.campaign)return;
    r.renown=n;r.noPlayer=!!raw.noPlayer||!canLead(r.army,r.budget);
    const index=raw.entries.findIndex(e=>e.player);
    const candidates=r.entries.filter(e=>possible(e)&&!e.form.options.some(o=>mainOption(o)&&awarded(e,o.name)));
    const best=list=>list.reduce((a,b)=>!a||b.form.cost>a.form.cost?b:a,null);
    const unoccupied=candidates.filter(e=>!["Chaos Lord","Renegade Captain","Space Marine Captain"].some(k=>awarded(e,k)));
    const flag=r.noPlayer?null:index>=0?r.entries[index]:
      candidates.find(e=>Fleet.q(e,"Sepulchre")||Fleet.q(e,"Main Pirate Captain"))||
      (r.budget===1000&&best(unoccupied.filter(e=>heavy(e.form))))||
      // Appointing another Skwadron leader must not move the player's Renown.
      (r.army!=="clanz"&&best(unoccupied.filter(Fleet.commander)))||
      best(unoccupied.filter(e=>e.form.type!=="E"))||best(unoccupied);
    if(flag&&!candidates.includes(flag)){
      r.invalidPlayer=true;
      r.messages.push(tr("Проверьте назначение флагмана игрока в разделе кампании.","Check the player flagship in the campaign section."));
    }
    if(!r.noPlayer&&!r.invalidPlayer)r.promotion=rank(pathFor(r.army,flag,raw.god),n);
    if(flag&&!r.invalidPlayer){
      flag.player=true;
      flag.promotion=r.promotion;
      const p=flag.promotion;
      if(p?.retinue){
        p.rr=Math.min(p.retinue,Fleet.q(flag,"Scribe"));
        if(p.rr)p.extras.push(p.rr+" re-roll"+(p.rr>1?"s":"")+" (Scribe)");
      }
      if(p?.path==="Tzeentch"&&n>=21)p.extras.push("+1 re-roll");
    }
    for(const e of r.entries){
      // Keep skirmish purchases for editing, sharing and switching back.
      e.savedCounts=e.counts;
      e.counts=e.form.options.map((o,i)=>{
        if(reRoll(o)||o.name==="Main Pirate Captain"&&!e.player)return 0;
        if(clanWarlord(e,o))return e.player?0:e.savedCounts[i];
        if(!officer(o)||awarded(e,o.name))return e.savedCounts[i];
        return e.player&&mainOption(o)&&(o.name.startsWith("Hereticus")||o.name==="Lead main fleet"||o.name==="Pirate Captain")?e.savedCounts[i]:0;
      });
      const inq=e.appeals?.some(name=>name.startsWith("Hereticus")||name==="Lead main fleet");
      if(e.form.options.some(o=>mainOption(o)&&awarded(e,o.name))){
        e.officerAward=inq?"Inquisitor · Ld 9":"Fleet Commander · Ld +1 · 1 re-roll";
      }
      if(inq)e.inquisitorAward=true;
      let slots=e.promotion?.retinue||(inq?3:0);
      if(slots){
        e.retinue=new Map();
        for(const [i,o] of e.form.options.entries())if(o.retinue&&e.counts[i]){
          const free=Math.min(slots,e.counts[i]);e.retinue.set(o.name,free);slots-=free;
        }
      }
    }
  }
  function extraRolls(e){
    if(e.promotion)return Math.max(0,e.promotion.rr-1);
    const extra=e.form.options.find((o,i)=>o.group==="Re-rolls"&&e.counts[i]);
    return Number(extra?.name[1]||0);
  }
  function included(e,o){
    return !!(e.player&&mainOption(o)||e.promotion&&(reRoll(o)||e.promotion.grants.includes(o.name)||
      o.group==="Mark"&&e.promotion.marks));
  }
  // A dropdown may replace an existing henchman. Show its prospective
  // cost, including the slot freed by the option being replaced.
  function openSlot(e,o){
    if(!o.retinue||!e.retinue)return false;
    const used=e.form.options.reduce((n,x,i)=>n+(x.retinue&&(!o.group||x.group!==o.group)?e.counts[i]:0),0);
    return used<(e.promotion?.retinue??3);
  }
  function charge(e,o,qty,cost){
    if(cost<=0)return cost;
    if(officer(o)||reRoll(o)||included(e,o)||awarded(e,o.name))return 0;
    if(o.retinue&&e.retinue){
      const free=e.retinue.get(o.name)||0;
      return cost-Math.min(qty,free)*o.cost;
    }
    return cost;
  }
  return {sizes,canLead,canRequestCommander,reserve,checkFleet,officer,clanWarlord,gods,chaos,rank,summary,details,eligible,extraRolls,openSlot,possible,checked,prepare,awarded,included,reRoll,charge,mainOption};
})();
