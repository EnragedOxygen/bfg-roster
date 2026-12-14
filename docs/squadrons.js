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
 function capitals(r,check){
  const entries=r.entries.filter(e=>"BGHCL".includes(e.form.type)&&sq(e));
  for(const [id,ships] of groupBy(entries,sq)){
   const prefix="Capital Squadron "+id+" · ";
   const type=e=>"HCL".includes(e.form.type)?"C":e.form.type;
   const max=type(ships[0])==="C"?4:3;
   check(!different(ships,type),prefix+"separate battleships, grand cruisers and cruisers (p. 39).");
   check(ships.length>=2&&ships.length<=max,prefix+"2–"+max+" ships (p. 39).");
   check(!ships.some(e=>q(e,"Combined Squadron")),prefix+"a ship cannot also join a Combined Squadron.");
   check(!different(ships,e=>e.form.race==="AM"),prefix+"Mechanicus ships only (p. 133).");
   check(!different(ships,sk),prefix+"same Warlord required (p. 287).");
   if(r.army==="armageddon"||ships.some(e=>q(e,"Space Marine Captain")))
    check(!different(ships,marine),prefix+"Space Marines must stay separate (pp. 119, 162).");
   if(ships.some(e=>e.form.mode==="demi"))check(ships.every(e=>["Stronghold","Bastion"].includes(e.form.id)),prefix+"Demiurg only (p. 310).");
   if(["black","legion","obscurus"].includes(r.army)){
    const marks=ships.map(e=>e.form.id==="Terminus"?"Nurgle":e.form.options.find((o,i)=>o.group==="Mark"&&e.counts[i])?.name).filter(Boolean);
    check(new Set(marks).size<=1,prefix+"incompatible Marks of Chaos (p. 190).");
    check(!different(ships,csm),prefix+"incompatible CSM crews (p. 191).");
    check(ships.filter(e=>q(e,"Chaos Lord")||commander(e)).length<=1,prefix+"one Warmaster or Lord (p. 191).");
   }
  }
 }

 function combined(r,escorts,check){
  const hosts=r.entries.filter(e=>q(e,"Combined Squadron"));
  check(hosts.length<=1,"Only one Combined Squadron per fleet (pp. 165, 179).");
  for(const host of hosts){
   const id=q(host,"Combined Squadron"),rt=host.form.mode==="det",het=host.form.mode==="het";
   const members=escorts.filter(e=>sq(e)===id);
   const prefix="Combined Squadron "+id+" · ";
   const min=rt||het?2:1;
   check(members.length>=min&&members.length<=6,prefix+min+"–6 escorts with this Squadron number.");
   if(rt){
    check(members.every(rtEscort)&&escorts.filter(rtEscort).every(e=>sq(e)===id),prefix+"use the RT detachment escorts and auxiliaries (p. 185).");
   }else{
    check(members.every(e=>["SM","IN"].includes(e.form.race)&&!rtEscort(e)&&(het?e.form.mode==="het":true)),prefix+"Imperial or Space Marine escorts from the appropriate list (pp. 165, 168).");
    if(het)check(escorts.filter(e=>e.form.mode==="het").every(e=>sq(e)===id),prefix+"keep the Hereticus detachment together.");

   }
   for(const e of members)e.combined=id;
  }
 }

 // Each explicit number represents one indivisible unit. A zero bucket can be
 // partitioned into any legal number of squadrons between min and max.
 function escorts(r,check){
  const a=r.army,all=r.entries,state=r.squadrons;
  const orks=["clanz","waaagh"].includes(a),pirates=a==="pirates";
  const list=all.filter(e=>(e.form.type==="E"||pirates&&e.form.type==="T"||
   a==="traders"&&e.form.type==="T"&&e.form.id!=="Conveyor"&&sq(e))&&!gunship(e));
  combined(r,list,check);
  const [lo,hi]=orks?[3,10]:a==="vanguard"?[6,12]:a==="hive"?[1,12]:pirates?[3,6]:[2,6];
  const kind=e=>{
   if(e.combined)return "combined";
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
  let widowGroups=0;
  for(const ships of [...explicit.values(),...autos.values()]){
   const id=sq(ships[0]),size=ships.length,label="Squadron "+(id||"auto")+" · ";
   const min=id?1:Math.ceil(size/hi),max=id?1:Math.floor(size/lo);
   // A lone unassigned Cargo Vessel can fill the transport slot (pp. 184, 186).
   // An explicit escort number still requires a legal squadron.
   const loneCargo=a==="traders"&&!id&&size===1&&ships[0].form.id==="Cargo";
   const loneAllowed=size===1&&(ships[0].form.id==="Messenger"||ships[0].combined||loneCargo);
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
    if(ok)state.pirateCount+=max;
    if(ships.some(e=>e.form.mode==="xeno")){
     const value=ships.reduce((sum,e)=>sum+e.form.cost,0);
     const needed=id?1:Math.max(min,Math.ceil(value/150));
     state.xenosCount+=needed;
     check(value<=150*needed&&needed<=max,label+"Xenos squadron · ≤ 150 pts (p. 188).");
    }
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
  for(const slot of slots)check(!different(slot.aboard,sq),"Gravitic hooks · Carrier #"+slot.id+" · one squadron per parent ship.");
  for(const [id,members] of groupBy(craft.filter(sq),sq)){
   const parents=[...new Set(members.map(e=>byNumber.get(e.carrier)?.host).filter(Boolean))];
   check(members.length<=6&&!different(members,e=>e.form.id==="Dhow")&&
     (parents.length<2||sq(parents[0])&&!different(parents,sq))&&
     !r.entries.some(e=>e.form.type==="E"&&!gunship(e)&&sq(e)===id),
     "Squadron "+id+" · up to six gunships with squadroned parents. Keep Dhows separate (pp. 313–314).");
  }
 }
 function prepare(r){
  r.squadrons={tiddlas:new Map(),rtCount:0,pirateCount:0,xenosCount:0};
  const check=(ok,message)=>{if(!ok)r.messages.push(message);};
  capitals(r,check);
  escorts(r,check);
  if(r.army==="commerce"||r.army==="protection")assignHooks(r,check);
  if(r.army==="clanz"){
   const fast=new Set(r.entries.filter(e=>commander(e)&&q(e,"Evil Sunz")).map(sk));
   for(const e of r.entries)e.evilSunz=fast.has(sk(e));
  }
 }
 function reminders(r){
  const notes=[];
  if(["clanz","waaagh"].includes(r.army)&&r.entries.some(e=>e.form.type==="E")){
   notes.push("Young Gunz · After Leadership swaps, an escort squadron at Ld 5–6 gains one free Ork escort costing no more than its cheapest paid escort. Maximum 10 ships. Apply before Mob Rule (+1 Ld while over five models). BBGM p. 266.");
  }
  if(r.entries.some(e=>e.form.mode==="det"))notes.push("Rogue Trader detachment · No main fleet re-rolls. A Veteran Rogue Trader’s re-roll covers the cruiser and its accompanying escorts, separate or combined (p. 185).");
  if(r.entries.some(e=>e.form.mode==="het"))notes.push("Ordo Hereticus detachment · Separate Command Checks. No main fleet re-rolls. Scribe re-rolls apply only inside the detachment (p. 168).");
  if(r.entries.some(e=>e.widowmakers))notes.push("Widowmakers · Enemy contacts grant +2 instead of +1 on Leadership tests. No weapons batteries (p. 117).");
  if(r.entries.some(e=>q(e,"Fast Clipper")))notes.push("Fast Clipper · Advanced Drive Technology adds 5cm Speed and +1D6 on All Ahead Full (pp. 178, 184).");
  if(r.entries.some(e=>e.crewShared))notes.push("Imperial Navy Crew Skill · One roll and one 10 pt charge per escort squadron (p. 178).");
  return notes;
 }
 return {prepare,reminders,carrier,gunship,number,hooks};
})();
