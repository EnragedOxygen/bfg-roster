"use strict";
// BBGM p. 415. This pass only inspects the final purchases, profiles and squadrons.
// The normal fleet checks (including the p. 45 reserve quotas) run in every mode.
const Tournament=(()=>{
  const {q}=Fleet;
  const unique=new Set(["Ark","Seditio","Killer","Terminus","Fortress","Flame","Gorbag","Slamblasta","Dethdeala","Kroolboy","Hulk"]);
  const isCapital=e=>"BGHCL".includes(e.form.type)||e.form.id==="Conveyor";
  const colossal=e=>["Hulk","Fortress"].includes(e.form.id);
  const title=(r,compact=false)=>[r.tournament?tr("Турнирные правила","Tournament rules"):tr("Без турнирных правил","Tournament rules off"),
    r.campaign&&!compact?tr("Флот для кампании","Campaign fleet")+" · Renown "+r.renown+
      (r.noPlayer?" · "+tr("Без флагмана игрока","Player flagship absent"):""):""].filter(Boolean).join(" · ");

  // A supported ship can supply its own support once. For the upper tier spend
  // eligible heavy/battlecruisers first, saving ordinary cruisers for the lower tier.
  function support(r){
    const a=r.army;
    const count=f=>r.entries.filter(e=>f(e.form)).length;
    const hull=id=>count(f=>f.id===id);
    const navy=["gothic","armageddon","bastion","obscurus","calixis"].includes(a);
    const chaos=["black","legion","nemesis"].includes(a);
    const rows=[];
    const row=(name,needed,available)=>{if(needed)rows.push({name,needed,available});};
    if(navy||chaos){
      const base=count(Fleet.supportCruiser);
      const heavy=count(f=>f.type==="H"),grand=count(f=>f.type==="G"),battleships=count(f=>f.type==="B");
      const lower=navy?(heavy+grand-Number(Fleet.avengerPair(r)))*(a==="armageddon"?1:2):heavy*2;
      const upper=3*(battleships+(chaos?grand:0));
      row(tr("Обычные крейсеры","Regular cruisers"),lower+Math.max(0,upper-heavy),base);
    }else if(a==="harvest"){
      // Round up the permitted Reaper count only after assigning the Cairns.
      row("Scythe",hull("Cairn")+Math.max(0,2*hull("Reaper")-1),hull("Scythe"));
    }else if(a==="commerce"||a==="protection"){
      const hero=a==="commerce"?hull("Hero"):0;
      const protector=a==="commerce"?hull("Protector"):0;
      // Use Explorers first. Merchants committed to Heroes cannot support Protectors.
      if(protector)row("Hero / Merchant",2*protector+Math.max(0,hero-hull("Explorer")),hero+hull("Merchant"));
      const demiurg=count(f=>f.mode==="merc"&&["Stronghold","Bastion"].includes(f.id));
      if(demiurg)row("Tau Capital Ships",hero+2*protector+3*demiurg,
        count(f=>f.race==="TA"&&"BGHCL".includes(f.type)&&["native","ta"].includes(f.mode)));
    }
    return rows;
  }
  function armament(e,values){
    const {arcs}=values;
    for(const [system,range,strength,arc] of Reference.arms(e)){
      const n=parseInt(strength,10)||0;
      if(/nova cannon/i.test(system))values.nova+=n;
      if(/launch bay/i.test(system)&&!/orbital mines/i.test(range)){
        // D3+1 / D6+2 are counted at maximum strength. Tyranid side
        // bays are fitted in pairs, with the number of copies in the label.
        const dice=/^D(\d+)\+(\d+)/i.exec(strength);
        const copies=Number(/×\s*(\d+)/.exec(system)?.[1]||1);
        values.bays+=(dice?Number(dice[1])+Number(dice[2]):n)*copies*(/per side/i.test(strength)?2:1);
        if(dice)values.variable=true;
      }
      if(!/lance/i.test(system)||!/^60\s*cm$/i.test(range))continue;
      const all=/dorsal/i.test(system)||/L\/F\/R|all round/i.test(arc);
      if(all||/front/i.test(arc))arcs[0]+=n;
      if(all||/left/i.test(arc))arcs[1]+=n;
      if(all||/right/i.test(arc))arcs[2]+=n;
    }
    if(q(e,"Orbital mines"))values.mines++;
  }
  function refits(e){
    // Optional refits explicitly identified as such in ship/upgrade entries.
    // Innate ship abilities and mandatory equipment remain in the base profile.
    const options=["Targeting Matrix","Extra turrets","Fleet Matrix Relay","Imperial Navy Refit","Refit · S6 torpedoes","Magos"];
    if(e.form.id==="Strike")options.push("Additional shield");
    if(e.form.race==="DE")options.push("Mimic Engine");
    return options.filter(name=>q(e,name));
  }
  function inspect(r){
    const a=r.army,all=r.entries;
    const v={nova:0,mines:0,bays:0,arcs:[0,0,0],bayLimit:({commerce:12,protection:10,crusade:9})[a]||8,
      lanceLimit:a==="mechanicus"?8:6,capital:all.filter(isCapital).length,escorts:r.squadrons.escortUnits,
      colossal:all.filter(colossal).length,minCapital:a==="dark"?2:3,support:support(r),notes:[]};
    v.units=v.capital+v.escorts+v.colossal;
    const issue=(rule,text)=>r.messages.push(tr("Турнир","Tournament")+" · §"+rule+" · "+text);
    const max=(rule,label,value,limit)=>{if(value>limit)issue(rule,label+" · "+value+" / "+limit);};
    if(r.budget!==1250)v.notes.push(tr("Нестандартный формат. Действуют лимиты турнира на 1 250 очков.","Non-standard format. The 1,250 pt tournament limits still apply."));
    if(!all.length)return v;
    const ids=new Map();
    for(const e of all){
      armament(e,v);
      const id=e.form.id;
      if(unique.has(id))ids.set(id,1+(ids.get(id)||0));
      for(const name of refits(e))issue("2.11",e.form.name+" · "+name+tr(" · запрещённый Refit"," · prohibited refit"));
    }
    for(const [id,n] of ids)max("2.4",Fleet.hulls[id].name,n,1);
    if(v.units<5)issue("2.6",tr("Крупные корабли и эскадры эскортов","Capital ships and escort squadrons")+" · "+v.units+" / 5");
    if(v.capital<v.minCapital&&!v.colossal)issue("2.6",tr("Крупные корабли","Capital ships")+" · "+v.capital+" / "+v.minCapital+
      (a==="dark"?"":tr(" или 1 Colossal Unit"," or 1 Colossal Unit")));
    max("2.7","Nova Cannon",v.nova,1);
    max("2.8","Launch Bays",v.bays,v.bayLimit);
    if(a==="crusade"&&v.bays>=9)v.notes.push("Space Marine Crusade · Launch up to 8 Attack Craft from 9 bays (§2.8).");
    if(v.variable)v.notes.push(tr("Ангары с переменной вместимостью учтены по максимуму.","Variable launch bays counted at maximum capacity."));
    v.arcs.forEach((value,i)=>max("2.9","60cm Lances · "+["Front","Port","Starboard"][i],value,v.lanceLimit));
    for(const {name,needed,available} of v.support)if(needed>available)issue("2.10","Support · "+name+" · "+
      tr("нужно ","need ")+needed+tr(", есть ",", have ")+available+tr(". Каждый корабль даёт поддержку один раз.",". Each ship can support only one other ship."));
    max("2.12",tr("Корабли с минами","Ships with mines"),v.mines,2);
    if(all.some(e=>q(e,"Special torpedoes")))v.notes.push("Special Torpedoes · Determine type by a D6 roll for the tournament (§2.11).");
    return v;
  }
  return {inspect,title};
})();
