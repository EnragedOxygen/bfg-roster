"use strict";

// Append only. Existing links use these indexes.
const SHARE_NAMES_V1 = [
 "gothic",
 "armageddon",
 "bastion",
 "obscurus",
 "calixis",
 "mechanicus",
 "crusade",
 "dominion",
 "xenos",
 "knights",
 "traders",
 "pirates",
 "black",
 "legion",
 "nemesis",
 "corsairs",
 "craft",
 "dark",
 "waaagh",
 "clanz",
 "protection",
 "commerce",
 "harvest",
 "vanguard",
 "hive",
 "Battleships",
 "Emperor",
 "Fleet Admiral (Ld 8)",
 "Admiral (Ld 9)",
 "Solar Admiral (Ld 10)",
 "+1 re-roll",
 "+2 re-rolls",
 "+3 re-rolls",
 "Hereticus Inquisitor",
 "Hereticus Lord Inquisitor",
 "Scribe",
 "Magos",
 "Cardinal",
 "Fanatical Crusader",
 "Temple Assassin",
 "Sororitas Prioress",
 "Transcendent Astropath",
 "Inquisitorial Stormtroopers",
 "Munitorum Adept",
 "Null Zone Generator",
 "Daemonhost",
 "Arbites Marshal",
 "Cartel Crimelord",
 "Radical",
 "Shark Assault Boats",
 "Torpedo bombers",
 "Retribution",
 "Power Ram",
 "Special torpedoes",
 "Battlecruisers & Heavy Cruisers",
 "Mars",
 "Targeting Matrix",
 "Orbital mines",
 "Overlord",
 "Extra turrets",
 "Fleet Matrix Relay",
 "Cruisers",
 "Dominator",
 "Dictator",
 "Tyrant",
 "Nova Cannon",
 "45cm weapon batteries",
 "Lunar",
 "Gothic",
 "Light Cruisers",
 "Dauntless",
 "Prow torpedoes",
 "Escorts",
 "Firestorm",
 "RT auxiliary",
 "Squadron",
 "Sword",
 "Cobra",
 "Invincible",
 "Demiurg · p. 310",
 "Demiurg Bastion",
 "Reserves",
 "Apocalypse",
 "Oberon",
 "Armageddon",
 "Defiant",
 "Endeavour",
 "Endurance",
 "Falchion",
 "Vengeance",
 "Exorcist",
 "30cm batteries",
 "Avenger",
 "Chalice",
 "Jovian",
 "Firedagger",
 "Viper",
 "Arbites Punisher",
 "Long Serpent",
 "Reserves · Mechanicus",
 "AM Emperor",
 "AM Retribution",
 "AM Oberon",
 "AM Dictator",
 "AM Tyrant",
 "AM Lunar",
 "AM Gothic",
 "AM Defiant",
 "AM Endeavour",
 "Dorsal lance",
 "AM Endurance",
 "AM Nova",
 "AM Firestorm",
 "AM Gladius",
 "AM Sword",
 "AM Falchion",
 "AM Hunter",
 "AM Cobra",
 "Allies",
 "Eclipse",
 "Shadow",
 "Aurora",
 "Solaris",
 "Ordo Hereticus",
 "Inquisition Blackship",
 "Radical · Xenotech",
 "Nova",
 "Gladius",
 "Hunter",
 "RSV Firestorm",
 "RSV Sword",
 "RSV Falchion",
 "RSV Cobra",
 "Arbites · Marshal",
 "Rogue Trader detachment",
 "Exploration",
 "Veteran Rogue Trader",
 "Random Navy Crew Skill",
 "Random Xenotech",
 "Chosen Xenotech",
 "RT Endeavour",
 "Rogue Trader escorts",
 "Xenos Vessel",
 "Recommissioned Escort",
 "RT Iconoclast",
 "Cargo Vessel",
 "Allied vessels",
 "Demiurg Stronghold",
 "Kroot Warsphere",
 "+2 HP",
 "−2 HP",
 "+1 Shield",
 "+1 Turret",
 "+15cm range",
 "Battle Barge",
 "Master of the Fleet (Ld 10)",
 "Strike Cruiser",
 "Additional shield",
 "Bombardment cannon",
 "Lance",
 "Grand Cruisers",
 "Furious",
 "Governor",
 "Vengeance prow",
 "Furious prow",
 "Goliath",
 "Obscurus · Chaos reserves",
 "Repulsive",
 "Executor",
 "Hades",
 "Carnage",
 "Murder",
 "Reserves · Space Marines",
 "Ark Mechanicus · Omnissiah’s Victory",
 "Archmagos Explorator (Ld 8)",
 "Archmagos Veneratus (Ld 9)",
 "Honor Guard",
 "Terminator Boarding Party",
 "Vanguard Cruiser",
 "Venerable Battle Barges",
 "VBB · Emperor",
 "Refit · S6 torpedoes",
 "VBB · Retribution",
 "VBB · Mars",
 "VBB · Overlord",
 "VBB · Apocalypse",
 "VBB · Oberon",
 "VBB · Armageddon",
 "VBB · Vengeance",
 "VBB · Exorcist",
 "VBB · Avenger",
 "VBB · Despoiler",
 "VBB · Desolator",
 "VBB · Retaliator",
 "VBB · Repulsive",
 "VBB · Chaos Vengeance",
 "VBB · Executor",
 "VBB · Styx",
 "VBB · Hades",
 "VBB · Acheron",
 "VBB · Seditio Opprimere · Ultramarines",
 "Space Marine Captain",
 "Inquisitor (Ld 9)",
 "Lord Inquisitor (Ld 10)",
 "Ordo Xenos Stormtroopers",
 "Dorsal bombardment cannon",
 "Prow bombardment cannon",
 "GK Battle Barge",
 "Daemon Slayer",
 "45cm psychic cannon",
 "GK Strike Cruiser",
 "RT Lunar",
 "RT Carnage",
 "RT Tyrant",
 "RT Murder",
 "RT Dauntless",
 "Transports",
 "High Conveyor",
 "Repair Tender",
 "Heavy Transport",
 "Fuel Tanker",
 "Logistics · range",
 "Logistics · broadside lances",
 "Logistics · prow firepower",
 "Escort Carrier",
 "Q-Ship",
 "Transport",
 "Armed Freighter",
 "Despoiler",
 "Warmaster (Ld 8)",
 "Warmaster (Ld 9)",
 "Abaddon",
 "Desolator",
 "Retaliator",
 "45cm dorsal lances",
 "Chaos Vengeance",
 "Styx",
 "Acheron",
 "Devastation",
 "Lance gun decks",
 "Slaughter",
 "Void Stalker",
 "Pirate Prince",
 "Eldar Hero",
 "Flame of Asuryan",
 "Dragonship",
 "Pulsar lance",
 "Weapons battery",
 "Launch bays",
 "Torpedoes",
 "Ghostship",
 "Aspect Warriors",
 "Vampire Raiders",
 "Eldar Admiral",
 "Eldar Supreme Admiral",
 "Wraithship",
 "Torture",
 "Phantom lance",
 "Impaler",
 "Mimic Engine",
 "Dread Archon",
 "Succubus",
 "Explorer",
 "Bor’kan configuration",
 "Kor’el",
 "Kor’O",
 "Hero",
 "Tolku configuration",
 "Merchant",
 "6 hits",
 "Ion cannons",
 "Protector",
 "Assault",
 "Support",
 "Emissary",
 "Support · Railguns",
 "Custodian",
 "Auxiliaries",
 "Idolator",
 "Infidel",
 "Iconoclast",
 "Hellebore",
 "Aconite",
 "Nightshade",
 "Hemlock",
 "Shadowhunter",
 "Corsair",
 "Defender",
 "Messenger",
 "Castellan",
 "Mercenaries",
 "Pirate Captain",
 "Fraal Battleship",
 "Xenos freebooters",
 "Onslaught Attack Ship",
 "Savage Gunship",
 "Ravager Attack Ship",
 "Grunt Assault Ship",
 "Traktor Field",
 "Brute Ram Ship",
 "Chaos Lord",
 "Nurgle",
 "Tzeentch",
 "Slaanesh",
 "Khorne",
 "Chaos Space Marines",
 "Daemonship",
 "Special",
 "Activated Blackstone Fortress",
 "Planet Killer",
 "Dethroner",
 "Reduced launch bays",
 "Desecrator",
 "Chaos Space Marine ships",
 "Terminus Est",
 "Hecate",
 "Hellfire",
 "Pagan",
 "Heretic",
 "Schismatic",
 "Unbeliever",
 "Apostate",
 "CSM Warmaster",
 "CSM Battle Barge",
 "CSM Strike Cruiser",
 "Renegade Fleet Admiral",
 "Renegade Admiral",
 "Renegade Captain",
 "Blasphemer",
 "Farseer",
 "Incubi Bodyguards",
 "Gorbag’s Revenge",
 "Warlord",
 "Boarding Torpedoes",
 "Extra Power Field",
 "Looted Torpedoes",
 "Mad Meks",
 "Maniac Gunners",
 "Mega-Armoured Boarding Parties",
 "Slamblasta",
 "Dethdeala",
 "Kroolboy",
 "Hammer Battlekroozer",
 "Terror Ship",
 "Torpedo launcha",
 "Kill Kroozer",
 "Basha Lite Kroozer",
 "Gunz",
 "Heavy gunz",
 "Space Hulk",
 "Ork Rok",
 "Skwadron",
 "Goffs",
 "Evil Sunz",
 "Bad Moonz",
 "Deathskullz",
 "Blood Axes",
 "Snakebites",
 "Extra Turrets",
 "Looted Lances",
 "Maniac Turrets",
 "Ram Prow",
 "Soopa Boostas",
 "Tellyporta",
 "Klaws",
 "Imperial Navy Refit",
 "Assault Karrier",
 "Shokk-Attack Lance",
 "Warden",
 "Orca",
 "Tau reserves",
 "Nicassar Dhow",
 "Cairn Tombship",
 "+1 fleet re-roll",
 "+2 fleet re-rolls",
 "Sepulchre",
 "Reaper Grand Harvester",
 "Scythe Harvest Ship",
 "Shroud",
 "Jackal",
 "Dirge",
 "Vanguard Drone Ship",
 "Pyro-acid",
 "Feeder tentacles",
 "Kraken",
 "Massive claws",
 "Hive Ship",
 "Ld 9",
 "Hive Mind Influence",
 "Hive Mind Imperative",
 "Prow pyro-acid",
 "Tentacles & claws",
 "Prow bio-plasma",
 "Thorax pyro-acid",
 "Thorax bio-plasma",
 "Thorax launch bay",
 "Side pyro-acid",
 "Side bio-plasma",
 "Side launch bay",
 "Tyranid Cruiser",
 "Prow tentacles",
 "Prow claws",
 "Thorax tentacles",
 "Thorax claws",
 "Thorax torpedoes",
 "Escort Drone",
 "Bio-plasma discharge",
 "Hammer of Justice",
 "Armoured prow",
 "Widowmakers",
 "Fast Clipper",
 "Combined Squadron",
 "Transport role",
 "Main Pirate Captain",
 "Carrier",
 "Melta Torpedoes",
 "Torpedo Bommerz",
"Large base"
];
const RosterShare = (() => {
  // v1 uses "~" between rows and "." between fields. Names are permanent base-36 codes
  // or literal UTF-8 in base64url. A row containing only a number repeats an earlier entry.
  const ids = new Map(SHARE_NAMES_V1.map((name,index)=>[name,index.toString(36)]));
  const prefix="#f1=", legacy="#fleet=", maxLength=2000000;
  const matches = hash => hash.startsWith(prefix) || hash.startsWith(legacy);
  const invalid = () => new Error(I18n.t("Неизвестный формат или список флота."));
  function number(token) {
    if (!/^[0-9a-z]+$/.test(token)) throw invalid();
    const n=parseInt(token,36);
    if (!Number.isSafeInteger(n)) throw invalid();
    return n;
  }
  function encodeText(text) {
    const bytes=new TextEncoder().encode(text);
    return btoa(Array.from(bytes,b=>String.fromCharCode(b)).join("")).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
  }
  function decodeText(token) {
    const bytes=Uint8Array.from(atob(token.replaceAll("-","+").replaceAll("_","/")),c=>c.charCodeAt(0));
    return new TextDecoder("utf-8",{fatal:true}).decode(bytes);
  }
  const nameCode = name => ids.get(name) ?? "-"+encodeText(name);
  function readName(token) {
    if (token.startsWith("-")) return decodeText(token.slice(1));
    const name=SHARE_NAMES_V1[number(token)];
    if (name===undefined) throw invalid();
    return name;
  }
  function encode(raw,roster) {
    // Old combined rosters retain their campaign data and use campaign rules.
    const mask=raw.campaign?2:raw.tournamentRules?4:0;
    const header=[nameCode(raw.army),raw.budget.toString(36),encodeText(raw.revision ?? ""),encodeText(raw.title),mask];
    if(raw.scenario)header.push(encodeText(JSON.stringify(raw.scenario)));
    if(raw.renown||raw.god||raw.noPlayer)header[6]=[raw.renown?.toString(36)||"",raw.god||"",raw.noPlayer?"1":""].join("!");
    if(raw.squadronNames)header[7]=Object.entries(raw.squadronNames).map(([key,name])=>key+"!"+encodeText(name)).join(",");
    if(raw.sort)header[8]=raw.sort;
    const rows=[header.join(".")], seen=new Map();
    for (const [index,e] of roster.entries.entries()) {
      const options=Roster.options(e.form);
      const choices=options.flatMap((opt,i)=>{
        const qty=(e.savedCounts||e.counts)[i];
        if (!opt.legacyQuantity && qty===(opt.initial ?? opt.min ?? 0)) return [];
        const fields=[nameCode(opt.name)];
        const duplicate=options.findIndex(o=>o.name===opt.name)!==i;
        if (qty!==1 || duplicate) fields.push(qty.toString(36));
        if (duplicate) fields.push(i.toString(36));
        return [fields.join("!")];
      });
      const fields=[nameCode(e.section),nameCode(e.name),choices.join(","),encodeText(e.customName || ""),encodeText(e.description || "")];
      const item=raw.entries[index];
      if(item.appeals?.length)fields[5]=item.appeals.map(nameCode).join(",");
      if(item.player)fields[6]="1";
      while (fields.at(-1)==="") fields.pop();
      const row=fields.join(".");
      if (seen.has(row)) rows.push(seen.get(row).toString(36));
      else { rows.push(row); seen.set(row,index); }
    }
    const hash=prefix+rows.join("~");
    if (hash.length>maxLength) throw new Error(I18n.t("Слишком длинная ссылка."));
    return hash;
  }
  function decode(hash) {
    if (hash.length>maxLength+legacy.length) throw invalid();
    if (hash.startsWith(legacy)) return JSON.parse(decodeText(hash.slice(legacy.length)));
    if (!hash.startsWith(prefix)) throw invalid();
    const [header,...rows]=hash.slice(prefix.length).split("~",3002);
    const fields=header.split(".");
    if (rows.length>3000 || ![5,6,7,8,9].includes(fields.length) || !["0","1","2","3","4","6"].includes(fields[4])) throw invalid();
    const [army,budget,revision,title,mask]=fields;
    const item={version:1,army:readName(army),budget:number(budget),...(revision?{revision:decodeText(revision)}:{}),title:decodeText(title),
      entries:[]};
    if(mask&2)item.campaign=true;
    else if(mask&4)item.tournamentRules=true;
    if(fields.length===9){
      if(!["asc","desc","type"].includes(fields[8]))throw invalid();
      item.sort=fields[8];
    }
    if(fields[5])item.scenario=JSON.parse(decodeText(fields[5]));
    if(fields[6]){
      const parts=fields[6].split("!");
      if(parts.length!==3||!["","1"].includes(parts[2]))throw invalid();
      if(parts[0])item.renown=number(parts[0]);
      if(parts[1])item.god=parts[1];
      if(parts[2])item.noPlayer=true;
    }
    if(fields[7]){
      item.squadronNames={};
      for(const token of fields[7].split(",")){
        const pair=token.split("!");
        if(pair.length!==2||!/^[acegbkrux][1-9]\d{0,3}$/.test(pair[0])||Object.hasOwn(item.squadronNames,pair[0]))throw invalid();
        item.squadronNames[pair[0]]=decodeText(pair[1]);
      }
    }
    for (const row of rows) {
      if (!row.includes(".")) {
        const original=item.entries[number(row)];
        if (!original) throw invalid();
        item.entries.push({...original});
        continue;
      }
      const parts=row.split(".");
      if (parts.length>7 || parts.length===7&&parts[6]!=="1") throw invalid();
      const [section,name,options,customName,description]=parts;
      const choices=options ? options.split(",").map(token=>{
        const fields=token.split("!");
        if (fields.length>3) throw invalid();
        const [code,qty,index]=fields;
        const choice=[readName(code),qty===undefined?1:number(qty)];
        if (index!==undefined) choice.push(number(index));
        return choice;
      }) : [];
      item.entries.push({section:readName(section),name:readName(name),choices,
        ...(parts[5]?{appeals:parts[5].split(",").map(readName)}:{}),...(parts[6]?{player:true}:{}),
        ...(customName?{customName:decodeText(customName)}:{}),...(description?{description:decodeText(description)}:{})});
    }
    return item;
  }
  return {matches,encode,decode};
})();
