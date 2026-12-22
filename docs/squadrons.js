"use strict";

// Derived assignments live only on decoded entries. Saved JSON and links keep the
// user's numbers, including zero for automatic grouping.
const Squadrons=(()=>{
 const {q,commander}=Fleet;
 const sq=e=>q(e,"Squadron");
 const sk=e=>q(e,"Skwadron");
 const rtEscort=e=>e.form.mode==="escort"||q(e,"RT auxiliary");
 const number=e=>q(e,"Carrier");
 const gunship=e=>["Orca","Warden","Dhow"].includes(e.form.id);
 const carrier=e=>["Explorer","Merchant","Emissary","Protector","Custodian"].includes(e.form.id);
 function groupBy(entries,key){
  const map=new Map();
  for(const e of entries){
   const k=key(e);
   if(!map.has(k))map.set(k,[]);
   map.get(k).push(e);
  }
  return map;
 }
 const different=(ships,key)=>new Set(ships.map(key)).size>1;
 const marine=e=>e.form.race==="SM"||e.form.mode==="venerable";
 const csm=e=>!q(e,"Daemonship")&&(e.form.mode==="csm"||!!q(e,"Chaos Space Marines")||e.form.fleet==="legion"&&e.form.mode==="native");
 const combinedHost=e=>q(e,"Combined Squadron")||Fleet.gravEscorts(e).length;
 // Share the actual partition with the roster, reference and exports. A capital
 // squadron and an escort squadron may legitimately have the same number.
 function assign(r,ships,kind,no,auto=false){
  if(!ships.length)return;
  const frames=r.squadrons.frames;
  const key=kind+no;
  if(!frames.has(key))frames.set(key,{key,kind,no,auto,ids:[],size:0,total:0});
  for(const ship of ships)ship[kind==="k"?"clanKey":"squadKey"]=key;
 }
 function label(unit){
  const kinds={
   c:tr("Эскадра крупных кораблей","Capital Squadron"),e:tr("Эскадра эскортов","Escort Squadron"),
   r:tr("Эскадра Rok","Rok Squadron"),g:tr("Эскадра канонерок","Gunship Squadron"),
   k:"Skwadron",x:tr("Сводная эскадра","Combined Squadron")
  };
  if(unit.kind==="x")return kinds.x+" · Xeno Gravhooks";
  if(unit.kind==="u")return kinds.g+" · Carrier #"+unit.no;
  const type=unit.combined?"x":({a:"e",b:"r"})[unit.kind]||unit.kind;
  return kinds[type]+(unit.auto?tr(" · авто "," · auto "):tr(" № "," "))+unit.no;
 }
 const heading=(unit,custom=true)=>custom&&unit.name?unit.name+" · "+label(unit):label(unit);
 const validName=name=>typeof name==="string"&&name.length<=100&&!/[\x00-\x1f\x7f]/.test(name);
 const invalidName=()=>new Error(tr("Проверьте названия эскадр.","Check squadron names."));
 function rename(raw,key,name){
  if(!validName(name))throw invalidName();
  const names=raw.squadronNames||{};
  if(name.trim())names[key]=name.trim();else delete names[key];
  if(Object.keys(names).length)raw.squadronNames=names;else delete raw.squadronNames;
 }
 // Sort only display groups. Purchase order determines auto squadrons, carrier
 // assignments and the flagship in a tie, so never sort the underlying entries.
 function orderBlocks(blocks,sort){
  const rank=e=>e.form.id==="Conveyor"?1:"XBGHCLTE".indexOf(e.form.type);
  function ordered(items,entries){
   return items.map(item=>{
    const ships=entries(item);
    const price=ships.reduce((sum,e)=>sum+e.total,0);
    const value=sort==="type"?Math.min(...ships.map(rank)):sort==="desc"?-price:sort==="asc"?price:0;
    return {item,flag:ships.some(e=>e.flagship),value};
   }).sort((a,b)=>b.flag-a.flag||a.value-b.value).map(x=>x.item);
  }
  const members=block=>block.rows.flatMap(row=>row.copies);
  for(const block of blocks)block.rows=ordered(block.rows,row=>row.copies);
  const groups=[...groupBy(blocks,b=>b.clan||b).values()];
  return ordered(groups,group=>group.flatMap(members)).flatMap(group=>ordered(group,members));
 }
 function layout(r,raw){
  const {frames}=r.squadrons,names=raw.squadronNames;
  if(names!==undefined){
   if(!names||typeof names!=="object"||Array.isArray(names)||Object.keys(names).length>6000)throw invalidName();
   for(const [key,name] of Object.entries(names)){
    if(!/^[acegbkrux][1-9]\d{0,3}$/.test(key)||!validName(name))throw invalidName();
    if(frames.has(key))frames.get(key).name=name.trim();
   }
  }
  for(const e of r.entries){
   for(const key of [e.squadKey,e.clanKey])if(key){
    const frame=frames.get(key);
    frame.ids.push(e.id);
    frame.size+=1+Fleet.gravEscorts(e).length;
    frame.total+=e.total;
    if(combinedHost(e)&&key===e.squadKey)frame.combined=true;
   }
  }
  for(const [key,unit] of frames)if(!unit.ids.length)frames.delete(key);
  // Preserve first appearance and put the host ahead of its escorts, even
  // if the escorts were bought first. Keep numbering aligned with warnings.
  const blocks=[],buckets=new Map();
  for(const copies of r.groups){
   const e=copies[0],key=e.squadKey;
   let block=key&&buckets.get(key);
   if(!block){
    block={frame:frames.get(key),clan:frames.get(e.clanKey),rows:[]};
    blocks.push(block);
    if(key)buckets.set(key,block);
   }
   if(combinedHost(e))block.rows.unshift({copies});else block.rows.push({copies});
  }
  r.blocks=orderBlocks(blocks,raw.sort);
  r.groups=[];
  for(const b of r.blocks)for(const row of b.rows){
   row.i=r.groups.length;r.groups.push(row.copies);
  }
 }
 // Auto IDs describe the current partition. Follow the surviving ships when
 // a previous group disappears, instead of giving its name to the next one.
 function reconcile(raw,before,after){
  if(!raw.squadronNames)return;
  const old=before.squadrons.frames,now=after.squadrons.frames;
  const targets=new Map(),names={},pending=[];
  for(const f of now.values())if(f.kind!=="k")for(const id of f.ids)targets.set(id,f);
  for(const [key,name] of Object.entries(raw.squadronNames)){
   const prev=old.get(key);
   if(!prev||prev.kind==="k"||!prev.auto&&now.has(key)){
    if(now.has(key))names[key]=name;
    continue;
   }
   const matches=new Map();
   for(const id of prev.ids){
    const unit=targets.get(id);
    // A Blackship's hook-only squadron can gain a number and regular escorts.
    if(unit&&(unit.auto||!old.has(unit.key)||prev.kind==="x"&&unit.combined))
      matches.set(unit,(matches.get(unit)||0)+1);
   }
   for(const [unit,count] of matches){
    if(unit.kind===prev.kind||prev.ids.length===count)pending.push({key,name,unit,count});
   }
  }
  const used=new Set();
  for(const {key,name,unit} of pending.sort((a,b)=>b.count-a.count)){
   if(!used.has(key)&&!names[unit.key]){names[unit.key]=name;used.add(key);}
  }
  if(Object.keys(names).length)raw.squadronNames=names;else delete raw.squadronNames;
  for(const f of now.values())f.name=names[f.key];
 }
 function capitals(r,check){
  const entries=r.entries.filter(e=>"BGHCL".includes(e.form.type)&&sq(e));
  for(const [id,ships] of groupBy(entries,sq)){
   assign(r,ships,"c",id);
   const prefix="Capital Squadron "+id+" · ";
   const type=e=>"HCL".includes(e.form.type)?"C":e.form.type;
   const max=type(ships[0])==="C"?4:3;
   check(!different(ships,type),prefix+"separate battleships, grand cruisers and cruisers (p. 39).");
   check(ships.length>=2&&ships.length<=max,prefix+"2–"+max+" ships (p. 39).");
   check(!ships.some(combinedHost),prefix+"a ship cannot also join a Combined Squadron.");
   if(ships.some(e=>e.form.id==="Blackship"))check(ships.every(e=>e.form.id==="Blackship"),prefix+"Blackship may only join another Blackship (p. 166).");
      check(!different(ships,e=>e.form.race==="AM"),prefix+"Mechanicus ships only (p. 133).");
   check(!different(ships,sk),prefix+"same Warlord required (p. 287).");
   if(r.army==="armageddon"||ships.some(e=>q(e,"Space Marine Captain")))
    check(!different(ships,marine),prefix+"Space Marines must stay separate (pp. 119, 162).");
   if(ships.some(e=>e.form.id==="Bastion"||e.form.id==="Stronghold"))check(ships.every(e=>["Stronghold","Bastion"].includes(e.form.id)),prefix+"Demiurg only (p. 310).");
   if(["black","legion","obscurus"].includes(r.army)){
    const marks=ships.map(e=>e.form.id==="Terminus"?"Nurgle":e.form.options.find((o,i)=>o.group==="Mark"&&e.counts[i])?.name).filter(Boolean);
    check(new Set(marks).size<=1,prefix+"incompatible Marks of Chaos (p. 190).");
    check(!different(ships,csm),prefix+"incompatible CSM crews (p. 191).");
    check(ships.filter(e=>q(e,"Chaos Lord")||commander(e)).length<=1,prefix+"one Warmaster or Lord (p. 191).");
   }
  }
 }

 function combined(r,escorts,check){
  const hosts=r.entries.filter(combinedHost);
  check(hosts.length<=1,"Only one Combined Squadron per fleet (pp. 165, 179).");
  for(const host of hosts){
   const id=q(host,"Combined Squadron"),rt=host.form.mode==="det",het=host.form.mode==="het";
   const members=id?escorts.filter(e=>sq(e)===id):[];
    const size=members.length+Fleet.gravEscorts(host).length;
   const prefix="Combined Squadron "+(id||"· Xeno Gravhooks")+" · ";
   const min=rt||het&&!q(host,"Lead main fleet")?2:1;
   check(size>=min&&size<=6,prefix+min+"–6 escorts in total, including attached escorts.");
   if(rt){
    check(members.every(rtEscort)&&escorts.filter(rtEscort).every(e=>sq(e)===id),prefix+"use the RT detachment escorts and auxiliaries (p. 185).");
   }else{
    check(members.every(e=>["SM","IN"].includes(e.form.race)&&!rtEscort(e)&&(het?e.form.mode==="het":true)),prefix+"Imperial or Space Marine escorts from the appropriate list (pp. 165, 168).");
    if(het)check(escorts.filter(e=>e.form.mode==="het").every(e=>id&&sq(e)===id),prefix+"keep the Hereticus detachment together.");

   }
   if(id)assign(r,[host,...members],"e",id);
   else assign(r,[host],"x",++r.squadrons.autoHooks,true);
   for(const e of members)e.combined=id;
  }
 }

 // Price ceilings apply to each group individually, including automatic groups.
 // At these prices a 65 pt Eldar ship needs two 40 pt wingmates, and a
 // 75 pt ship cannot fit. A fourth 40 pt vessel never fits the same squadron.
 function xenoMinimum(prices){
  const n=prices.length;
  const total=prices.reduce((s,p)=>s+p,0);
  const max=Math.floor(n/3);
  const floor=Math.min(...prices);
  const high=prices.filter(p=>p>=40).length;
  if(prices.some(p=>p+2*floor>150))return max+1;
  if(floor>=40){
   const expensive=prices.filter(p=>p>=65).length;
   if(n%3||expensive*2>prices.filter(p=>p===40).length)return max+1;
   return max;
  }
  return Math.max(Math.ceil(n/6),Math.ceil(total/150),Math.ceil(high/3),Math.ceil(n/Math.floor(150/floor)));
 }

 // Each explicit number represents one indivisible unit. A zero bucket can be
 // partitioned into any legal number of squadrons between min and max.
 function escorts(r,check){
  const a=r.army,all=r.entries,state=r.squadrons;
  const orks=["clanz","waaagh"].includes(a),pirates=a==="pirates";
    if(orks){
      let autoRok=0;
      for(const rocks of groupBy(all.filter(e=>e.form.id==="Rok"&&!sq(e)),sk).values()){
        for(let i=0;i<rocks.length;i+=4)assign(r,rocks.slice(i,i+4),"b",++autoRok,true);
      }
      for(const [id,rocks] of groupBy(all.filter(e=>e.form.id==="Rok"&&sq(e)),sq)){
        assign(r,rocks,"r",id);
        check(rocks.length<=4&&!different(rocks,sk),"Rok Squadron "+id+" · 1–4 Roks under one Warlord (pp. 286–287).");
        const budget=state.roks.get(sk(rocks[0]))||0;
        state.roks.set(sk(rocks[0]),budget+1);
      }
    }
  const list=all.filter(e=>Fleet.batchShip(e.form)&&!gunship(e));
  combined(r,list,check);
  const [lo,hi]=orks?[3,10]:a==="vanguard"?[6,12]:a==="hive"?[1,12]:pirates?[3,6]:[2,6];
  const kind=e=>{
   if(e.combined)return "combined";
      if(["commerce","protection"].includes(a)&&e.form.id==="Messenger"&&!sq(e))return "Messenger";
   if(rtEscort(e))return "RT";
   if(e.form.mode==="het")return "Hereticus";
   if(e.form.race==="AM")return "Mechanicus";
   if(a==="armageddon"&&marine(e))return "Space Marines";
   if(a==="traders"&&(q(e,"Transport role")||e.form.type==="T"))return "Transport";
   if(pirates&&e.form.id==="Xenos")return "flexible";
   if(e.form.mode==="xeno")return e.form.race;
   return "fleet";
  };
  const detachment=list.filter(rtEscort);
  if(detachment.length)check(!different(detachment,sq),"Rogue Trader · one escort squadron per detachment (p. 185).");
  const het=list.filter(e=>e.form.mode==="het");
  if(het.length)check(!different(het,sq),"Hereticus · one escort squadron (p. 168).");
  const explicit=groupBy(list.filter(sq),sq);
  for(const [id,ships] of explicit){
   const ordinary=ships.filter(e=>kind(e)!=="flexible");
   check(!different(ordinary,kind)&&!different(ships,sk),"Squadron "+id+" · incompatible escorts or Warlords.");
  }
  const autos=groupBy(list.filter(e=>!sq(e)),e=>sk(e)+"/"+kind(e));
  if(pirates){
   // The RT Xenos Vessel can complete an otherwise undersized group of any race.
   const flex=autos.get("0/flexible")||[];
   autos.delete("0/flexible");
   for(const ships of autos.values())while(ships.length<lo&&flex.length)ships.push(flex.pop());
   if(flex.length){
    const key="0/fleet";
    if(!autos.has(key)&&flex.length<lo){
     for(const ships of autos.values()){
      while(flex.length&&ships.length<hi&&ships.reduce((s,e)=>s+e.form.cost,0)+flex.at(-1).form.cost<=150)ships.push(flex.pop());
     }
    }
    if(flex.length){
     if(!autos.has(key))autos.set(key,[]);
     autos.get(key).push(...flex);
    }
   }
  }
  let widowGroups=0,autoSquad=0;
  for(const ships of [...explicit.values(),...autos.values()]){
   const id=sq(ships[0]),size=ships.length,label="Squadron "+(id||"auto")+" · ";
   let min=id?1:Math.ceil(size/hi);
   const max=id?1:Math.floor(size/lo);
   if(!id&&orks){
    const bosses=ships.filter(commander);
    // Auto squadrons still need enough distinct Tiddlas for the Skwadron.
    if(a==="clanz"&&bosses.length){
     const key=sk(ships[0]);
     const leader=bosses[0];
     const extra=Campaign.extraRolls(leader);
     const rest=all.filter(e=>sk(e)===key&&e.form.type!=="E").length;
     const used=state.tiddlas.get(key)?.max||0;
     min=Math.max(min,2+extra-rest-used);
    }
    min=Math.max(min,bosses.length);
    if(bosses.length>1&&min<=max){
     const others=ships.filter(e=>!commander(e));
     let i=0;
     for(let group=0;group<min;group++){
      const end=Math.min(i+hi,size-(min-group-1)*lo);
      if(bosses[group])ships[i++]=bosses[group];
      while(i<end)ships[i++]=others.shift();
     }
    }
   }
   // A lone unassigned transport or Cargo Vessel can fill the transport slot (pp. 184, 186).
   // An explicit escort number still requires a legal squadron.
   const loneCargo=a==="traders"&&!id&&size===1&&(ships[0].form.id==="Cargo"||ships[0].form.type==="T");
   const messengers=ships.filter(e=>e.form.id==="Messenger").length;
      const loneAllowed=size===1&&(messengers||ships[0].combined||loneCargo);
      if(id&&messengers&&["commerce","protection"].includes(a)){
        check(size===1||ships.some(e=>e.form.id==="Castellan"||a==="commerce"&&e.form.id==="Defender")&&
          ships.every(e=>["Castellan","Messenger"].includes(e.form.id)||a==="commerce"&&e.form.id==="Defender"),
          label+"Messenger · fly alone or with Castellans"+(a==="commerce"?" / Defenders":"")+" (pp. 313–314).");
      }
   const ok=loneAllowed||(size>=lo&&(id?size<=hi:min<=max));
   check(ok,label+size+" × escorts · "+lo+"–"+hi);
   if(a==="clanz"){
    const idx=sk(ships[0]),b=state.tiddlas.get(idx)||{min:0,max:0};
    const borrowed=ships.filter(e=>e.form.mode==="blood").length;
    b.min+=Math.max(min,Math.ceil(borrowed/3));
    b.max+=max;state.tiddlas.set(idx,b);
    check(borrowed<=3*(id?1:Math.max(1,max)),"Blood Axes · 0–3 Imperial Navy / Chaos escorts per squadron.");
   }
   if(a==="traders"&&!loneCargo&&kind(ships[0])!=="Transport")state.rtCount+=min;
   if(pirates){
    if(ships.some(e=>e.form.mode==="xeno")){
      if(ok)state.xenoMax+=max;
     const prices=ships.map(e=>e.form.cost+e.form.options.reduce((s,o,i)=>s+Roster.optionCost(o,e.counts[i],e,r),0));
     const value=prices.reduce((sum,cost)=>sum+cost,0);
     const needed=id?1:xenoMinimum(prices);
     if(needed<=max)min=Math.max(min,needed);
     state.xenosCount+=needed;
     check(value<=150*needed&&needed<=max,label+"Xenos squadron · ≤ 150 pts (p. 188).");
      }else if(ok)state.pirateCount+=max;
   }
   if(ships.some(e=>q(e,"Widowmakers"))){
    widowGroups++;
    check(size<=6&&ships.every(e=>e.form.id==="Cobra"),label+"Widowmakers · select a separate Cobra squadron (p. 117).");
    for(const e of ships)if(e.form.id==="Cobra")e.widowmakers=true;
   }
   // Numbered squadrons buy a single skill. For auto, fill squads in roster
   // order, leaving at least the minimum size for each remaining group.
   let start=0;
   for(let i=0;i<min;i++){
    const end=id?size:Math.min(start+hi,size-(min-i-1)*lo);
    const members=ships.slice(start,end);
    if(!loneCargo&&members.length){
     if(id)assign(r,members,"e",id);
     else assign(r,members,"a",++autoSquad,true);
    }
    // Count the actual auto partitions, not the number of hulls or visible rows.
    if(ok&&!loneCargo&&members.length&&!members.some(e=>e.combined)&&kind(members[0])!=="Transport"){
     state.escortUnits++;
     if(members.length>=3)state.largeEscortUnits++;
    }
    if(orks){
          const leaders=members.filter(commander);
          check(leaders.length<=1,label+"one Warlord per escort squadron.");
          for(const leader of leaders){
            const shared=leader.form.options.filter((o,i)=>o.group==="Gubbins"&&leader.counts[i]).map(o=>o.name);
            if(shared.length)for(const e of members)e.gubbins=shared;
          }
        }
        const buyer=members.find(e=>q(e,"Random Navy Crew Skill"));
    if(buyer){
     const peers=members.map(e=>e.id);
     for(const e of members){
      e.crewPeers=peers;
      if(e!==buyer)e.crewShared=true;
     }
    }
    start=end;
   }
  }
  if(pirates)state.pirateCount+=Math.min(state.xenoMax,Math.ceil(r.budget/1000));
    check(widowGroups<=1,"Widowmakers · only one 24th Destroyer Squadron (p. 117).");
 }

 function hooks(e){
  switch(e.form.id){
   case "Explorer":return ["Orca",3];
   case "Merchant":return ["Orca",q(e,"Ion cannons")?0:2];
   case "Custodian":return ["Warden",3];
   case "Emissary":return ["shared",q(e,"Assault")?3:q(e,"Support")?2:0];
   case "Protector":return ["shared",q(e,"Assault")?1:0];
  }
 }
 // A Dhow takes a whole carrier out of the Orca/Warden pool. Track reachable
 // capacity totals separately for Orca-only and shared hosts (1–3 hooks).
 function subsets(slots,demand){
  const paths=Array(demand+3);
  paths[0]={};
  let reached=0;
  for(const slot of slots){
   reached=Math.min(paths.length-1,reached+slot.free);
   for(let j=reached;j>=slot.free;j--){
    if(!paths[j]&&paths[j-slot.free])paths[j]={slot,prev:paths[j-slot.free]};
   }
  }
  return paths;
 }
 function assignHooks(r,check){
  const hosts=r.entries.filter(carrier),craft=r.entries.filter(gunship);
  if(!craft.length&&!hosts.some(number))return;
  const taken=new Set([...hosts,...craft].map(number)),byNumber=new Map();
  let next=1;
  for(const host of hosts){
   while(taken.has(next))next++;
   const id=number(host)||next++, [kind,free]=hooks(host);
   check(!byNumber.has(id),"Gravitic hooks · duplicate Carrier #"+id);
   byNumber.set(id,{host,id,kind,free,aboard:[]});
   host.carrier=id;
  }
  const slots=[...byNumber.values()];
  function place(slot,e){
   e.carrier=slot.id;e.parentName=slot.host.name;
   slot.free--;slot.aboard.push(e);
  }
  for(const e of craft.filter(number)){
   const slot=byNumber.get(number(e)),id=e.form.id;
   e.carrier=number(e);
   if(!slot){check(false,"Gravitic hooks · missing Carrier #"+number(e));continue;}
   check(slot.free>0&&(slot.kind==="shared"||slot.kind===(id==="Dhow"?"Orca":id))&&
     slot.aboard.every(other=>(other.form.id==="Dhow")===(id==="Dhow")),
     "Gravitic hooks · Carrier #"+slot.id+" · capacity, incompatible gunship or mixed Dhows (p. 307).");
   place(slot,e);
  }
  const auto=id=>craft.filter(e=>!number(e)&&e.form.id===id);
  const dhows=auto("Dhow"),orcas=auto("Orca"),wardens=auto("Warden");
  const available=slots.filter(s=>s.free>0);
  const total=list=>list.reduce((sum,s)=>sum+s.free,0);
  const fill=(list,ships)=>{
   for(const slot of list)while(ships.length&&slot.free>0)place(slot,ships.pop());
  };
  fill(available.filter(s=>s.aboard[0]?.form.id==="Dhow"),dhows);
  const normal=available.filter(s=>s.aboard[0]?.form.id!=="Dhow");
  const kind=k=>normal.filter(s=>s.kind===k);
  const dedicated=kind("Orca"),shared=kind("shared"),wardenOnly=kind("Warden");
  const empty=s=>!s.aboard.length;
  const purePaths=subsets(dedicated.filter(empty),dhows.length);
  const mixedPaths=subsets(shared.filter(empty),dhows.length);
  const oc=total(dedicated),wc=total(wardenOnly),common=total(shared);
  const reserved=[];
  for(let pure=Math.min(dhows.length+2,oc);pure>=0;pure--){
   if(!purePaths[pure])continue;
   const need=Math.max(0,dhows.length-pure);
   let mix=need;
   while(mix<=need+2&&!mixedPaths[mix])mix++;
   if(!mixedPaths[mix]||Math.max(0,orcas.length-oc+pure)+Math.max(0,wardens.length-wc)>common-mix)continue;
   for(let path of [purePaths[pure],mixedPaths[mix]])while(path.slot){reserved.push(path.slot);path=path.prev;}
   fill(reserved,dhows);
   const free=s=>!s.aboard.some(e=>e.form.id==="Dhow");
   fill(dedicated.filter(free),orcas);fill(wardenOnly,wardens);
   fill(shared.filter(free),orcas);fill(shared.filter(free),wardens);
   break;
  }
  check(!dhows.length&&!orcas.length&&!wardens.length,"Gravitic hooks · no valid assignment. Dhows require a separate carrier (pp. 307, 313–314).");
  const squadrons=groupBy(craft.filter(e=>e.carrier&&byNumber.has(e.carrier)),e=>sq(e)?"s"+sq(e):"c"+e.carrier);
  for(const members of squadrons.values()){
   r.squadrons.escortUnits++;
   if(members.length>=3)r.squadrons.largeEscortUnits++;
  }
  for(const slot of slots)assign(r,slot.aboard.filter(e=>!sq(e)),"u",slot.id,true);
 for(const slot of slots)check(!different(slot.aboard,sq),"Gravitic hooks · Carrier #"+slot.id+" · one squadron per parent ship.");
  for(const [id,members] of groupBy(craft.filter(sq),sq)){
   assign(r,members,"g",id);
  const parents=[...new Set(members.map(e=>byNumber.get(e.carrier)?.host).filter(Boolean))];
   check(members.length<=6&&!different(members,e=>e.form.id==="Dhow")&&
     (parents.length<2||sq(parents[0])&&!different(parents,sq))&&
     !r.entries.some(e=>e.form.type==="E"&&!gunship(e)&&sq(e)===id),
     "Squadron "+id+" · up to six gunships with squadroned parents. Keep Dhows separate (pp. 313–314).");
  }
 }
 function prepare(r){
  r.squadrons={frames:new Map(),autoHooks:0,escortUnits:0,largeEscortUnits:0,tiddlas:new Map(),roks:new Map(),rtCount:0,pirateCount:0,xenosCount:0,xenoMax:0};
  const check=(ok,message)=>{if(!ok)r.messages.push(message);};
  if(["black","legion"].includes(r.army)){
      const leader=r.entries.find(commander);
      const nurgle=leader&&(q(leader,"Nurgle")||leader.form.id==="Terminus");
      for(const e of r.entries)if(e.form.race==="CH"){
        e.noDreadclaws=!!(nurgle||q(e,"Nurgle")||e.form.id==="Terminus");
        e.khorneFleet=!!(leader&&q(leader,"Khorne"));
      }
    }
    capitals(r,check);
  escorts(r,check);
  if(r.army==="commerce"||r.army==="protection")assignHooks(r,check);
  if(r.army==="clanz"){
   for(const [id,ships] of groupBy(r.entries.filter(sk),sk))assign(r,ships,"k",id);
  const leaders=new Map(r.entries.filter(commander).map(e=>[sk(e),e]));
      for(const e of r.entries){
        const leader=leaders.get(sk(e));
        if(!leader)continue;
        e.evilSunz=!!q(leader,"Evil Sunz");
        const bonus=q(leader,"Deathskullz")?["Looted Lances","Looted Torpedoes"]:q(leader,"Bad Moonz")?["Maniac Gunners"]:[];
        if(bonus.length){
          e.gubbins=[...new Set([...(e.gubbins||[]),...bonus])];
          if(e===leader)check(!bonus.some(name=>q(e,name)),"Clan upgrade already includes "+bonus.join(" / ")+" (p. 270).");
        }
      }
  }
 }
 function reminders(r){
  const notes=[];
  if(["clanz","waaagh"].includes(r.army)&&r.entries.some(e=>e.form.type==="E")){
   notes.push("Young Gunz · After Leadership swaps, an escort squadron at Ld 5–6 gains one free Ork escort costing no more than its cheapest paid escort. Maximum 10 ships. Apply before Mob Rule (+1 Ld while over five models). BBGM p. 266.");
  }
  if(r.entries.some(e=>e.form.mode==="det"))notes.push("Rogue Trader detachment · No main fleet re-rolls. A Veteran Rogue Trader’s re-roll covers the cruiser and its accompanying escorts, separate or combined (p. 185).");
  if(r.entries.some(e=>e.form.mode==="het"&&e.form.id==="Blackship"&&!q(e,"Lead main fleet")))notes.push("Ordo Hereticus detachment · Separate Command Checks. No main fleet re-rolls. Scribe re-rolls apply only inside the detachment (p. 168).");
  if(r.entries.some(e=>e.widowmakers))notes.push("Widowmakers · Enemy contacts grant +2 instead of +1 on Leadership tests. No weapons batteries (p. 117).");
  if(r.entries.some(e=>q(e,"Fast Clipper")))notes.push("Fast Clipper · Advanced Drive Technology adds 5cm Speed and +1D6 on All Ahead Full (pp. 178, 184).");
  if(r.entries.some(e=>e.crewShared))notes.push("Imperial Navy Crew Skill · One roll and one 10 pt charge per escort squadron (p. 178).");
  const any=fn=>r.entries.some(fn);
    const has=name=>any(e=>q(e,name));
    if(r.army==="dominion")notes.push("Dominion · Attack Rating "+(any(e=>["reserve","mech","det","escort"].includes(e.form.mode))?2:3)+" (p. 162).");
    if(any(e=>e.form.mode==="ally"))notes.push("Gothic · Corsair allies make separate Command Checks. No fleet re-rolls or Push The Limit (p. 118).");
    if(any(e=>e.form.race==="AM")){
      notes.push("Mechanicus and other ships cannot share fleet re-rolls (p. 133).");
      if(any(e=>e.form.race==="AM"&&e.form.type!=="E"&&e.form.id!=="Ark"))notes.push("Gifts of the Omnissiah · Roll D6 per Mechanicus capital ship except the Ark. Re-roll inapplicable results. Select the Archmagos gift before rolling. Maximum two gifts (pp. 133–134, 149).");
    }
    if(any(e=>e.form.id==="Rok"&&r.army==="clanz"))notes.push("Rok Squadron · Use groups of one to four under the same Warlord (p. 287).");
    if(any(e=>e.form.id==="Bastion"||e.form.id==="Stronghold"))notes.push("Demiurg · No fleet commander, fleet re-rolls or mixed squadrons (p. 310).");
    if(r.army==="traders"&&any(e=>["reserve","merc"].includes(e.form.mode)))notes.push("Veteran Rogue Trader re-rolls exclude reserves and allies (p. 186).");
    if(r.army==="pirates"&&!r.campaign)notes.push("Pirate Captains · One re-roll each plus purchases. Use at most one per captain per turn. Xenos freebooters cannot use them (p. 188).");
    if(any(e=>Fleet.usesLance(e)&&!e.xenolance))notes.push("Xenolance · Roll D6 once for all Xenos Vessels in this fleet (p. 182).");
    if(has("Random Xenotech"))notes.push("Random Xenotech · Roll D6 per upgraded Rogue Trader cruiser (p. 178).");
    if(has("Xeno Gravhooks"))notes.push("Xeno Gravhooks · Up to two special escorts in the Combined Squadron, including at most one Defence Monitor. Replace normal movement rules with Speed 25cm and 90° turns (p. 165).");
    if(has("Radical · Xenotech"))notes.push("Xenotech · Roll 2D6 per upgraded Blackship. A Lord Inquisitor on board may choose the system (p. 165).");
    if(has("Lead main fleet"))notes.push("Ordo Hereticus · The Inquisitor commands the fleet. Each Scribe grants one fleet re-roll (p. 168).");
    if(has("Repair Tender")||has("Fuel Tanker")||has("Heavy Transport"))notes.push("Logistics Squadron · Ld 7, no transport capacity. Roll for the High Conveyor’s dorsal xenolance separately (p. 187).");
    if(has("Farseer"))notes.push("Farseer · One re-roll for its ship, a squadron mate or an escort squadron within 15cm (p. 251).");
    if(r.army==="nemesis"&&any(e=>Reference.arms(e).some(row=>/launch bay/i.test(row[0]))))notes.push("Warhost Nemesis · Carriers with base Leadership 8+ gain Expert Pilots in one-off games (p. 228).");
    if(any(e=>["Hero","Custodian","Protector","Emissary"].includes(e.form.id)))notes.push("Prow Deflector · 6+ front armour until prow critical damage (pp. 293, 298–300).");
    if(any(e=>e.form.id==="Slayer"))notes.push("Daemon Slayer · Roll for Gifts of the Omnissiah. Use Mechanicus leadership, boarding and Hit-and-Run rules (p. 174).");
    if(any(e=>e.form.id==="Hammer"))notes.push("Hammer · Fire either Torpedoes or Bombardment Kannon in a turn. Reload before firing either again (p. 275).");
    if(any(e=>e.form.id==="Bastion"))notes.push("Bastion · Launch either attack craft or torpedoes after reloading (p. 312).");
    if(any(e=>e.noDreadclaws))notes.push("Nurgle · No Dreadclaws on marked ships or ships under a Nurgle Warmaster (p. 190).");
    if(any(e=>e.khorneFleet))notes.push("Khorne Warmaster · Only Boarding Torpedoes, Dreadclaws and Thunderhawks (p. 190).");
    if(has("Assault Karrier"))notes.push("Assault Karrier · Boarding Torpedoes included. Launch one extra assault boat when launching normally. Fleet launch capacity stays unchanged (p. 269).");
    if(any(e=>Fleet.gubbin(e,"Maniac Gunners")))notes.push("Maniac Gunners · Re-roll Gunz firepower. Heavy Gunz suffer a right column shift beyond 15cm (p. 268).");
    if(r.army==="clanz"&&!r.promotion)notes.push("Warlord · One included re-roll, usable only within the Warlord’s Skwadron (p. 287).");
    if(r.army==="harvest"&&!r.promotion)notes.push("Necron fleet · One included fleet re-roll. A Sepulchre sets Leadership to 10 and takes flagship priority (p. 324).");
    if(r.army==="vanguard")notes.push("Vanguard · Squadron Leadership equals remaining vessels, maximum 10 (p. 337).");
    if(r.army==="hive"&&any(e=>e.form.id==="Hive"))notes.push("Hive Ship · Leadership 8 unless upgraded to 9. Declare an Imperative before rolling (p. 338).");
    for(const e of r.entries){
      const cmd=commander(e);
      if(e.promotion||e.officerAward||!cmd||cmd.name.includes("Hereticus")||r.army==="clanz"||r.army==="pirates")continue;
      const bought=e.form.options.find((o,i)=>o.group==="Re-rolls"&&e.counts[i]);
      const base=["mechanicus","crusade","dominion","knights","craft","corsairs","dark"].includes(r.army)?0:1;
      notes.push(cmd.name+" · "+(cmd.name==="Abaddon"?"1 re-roll per turn":(base+Number(bought?.name[1]||0))+" re-roll(s) · "+base+" included")+".");
    }
    return notes;
 }
 return {prepare,reminders,carrier,gunship,number,hooks,layout,heading,label,rename,reconcile};
})();
