"use strict";

const ARMIES = new Map();
function registerArmy(slug, army) {
  if (ARMIES.has(slug)) throw new Error(I18n.t("Повтор списка ") + slug);
  ARMIES.set(slug, army);
}

const Roster = (() => {
  const {t} = I18n;
  const displayTitle = raw => raw.title.trim() || t("Новый ростер");
  const uuid = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
  const options = form => form.options || [];
  const initial = opt => opt.initial ?? opt.min ?? 0;
  // Compact shared rosters omit counts equal to initial. New purchases can use a different loadout.
  const startingQuantity = opt => opt.equipment ? 0 : initial(opt);
  const bound = (value,e) => typeof value === "function" ? value(e) : value;
  const listCost = (opt, qty, entry, roster) => opt.price ? opt.price(qty, entry, roster) : qty * (opt.cost || 0);
  function optionCost(opt,qty,entry,roster) {
    const cost=listCost(opt,qty,entry,roster);
    return roster?.campaign ? Campaign.charge(entry,opt,qty,cost) : cost;
  }
  const maximum = (opt, entry, roster) => opt.limit ? opt.limit(entry, roster) : opt.max ?? 1;
  const number = value => Number.isSafeInteger(value) && value >= 0;
  function formFor(slug, section, name) {
    const army=ARMIES.get(slug);
    return army?.sections.find(s=>s.name===section)?.forms.find(f=>f.name===name) ||
      army?.otherForms.get(section)?.get(name);
  }
  function create(army, title = "", budget = 1250) {
    return {version: 1, id: uuid(), army, revision: ARMY_INDEX[army].date, title, budget, tournamentRules:true, entries: []};
  }
  function add(raw, section, form) {
    const choices = options(form).map((opt, i) => [opt.name, startingQuantity(opt), i]);
    const entry = {id: uuid(), section, name: form.name, choices};
    raw.entries.push(entry);
    return entry;
  }
  function addEscorts(raw, form, count, choices={}) {
    if(!Fleet.batchShip(form) || form.fleet!==raw.army || !number(count) || count<1 || raw.entries.length+count>3000)
      throw new Error(tr("Проверьте количество эскортов.","Check escort quantity."));
    // Keep individual IDs and choices, so regrouping and removing one ship still work.
    return Array.from({length:count},()=>{
      const item=add(raw,form.section,form);
      for(const choice of item.choices)if(Object.hasOwn(choices,choice[0]))choice[1]=choices[choice[0]];
      return item;
    });
  }
  function entryCost(entry, roster) {
    const form = entry.form;
    return form.costFn ? form.costFn(entry, roster) : options(form).reduce(
      (sum, opt, i) => sum + optionCost(opt, entry.counts[i], entry, roster), form.cost);
  }
  function startingCost(form, section, budget) {
    const entry = {section, name: form.name, form, counts: options(form).map(startingQuantity)};
    return entryCost(entry, {budget, entries:[entry]});
  }
  function decode(raw) {
    if (!raw || raw.version !== 1 || !ARMIES.has(raw.army)) throw new Error(t("Неизвестный формат или список флота."));
    if(raw.sort!==undefined&&!["type","asc","desc"].includes(raw.sort))throw new Error(tr("Неизвестный порядок кораблей.","Invalid ship order."));
    if (typeof raw.title !== "string" || raw.title.length > 200 || !number(raw.budget) || raw.budget < 1 ||
        !Array.isArray(raw.entries) || raw.entries.length > 3000) throw new Error(t("Проверьте название, лимит очков и состав ростера."));
    const ids = new Set();
    for (const key of ["tournamentRules","noTournament","campaign"]) {
      if (raw[key] !== undefined && typeof raw[key] !== "boolean") throw new Error(tr("Некорректный режим игры.","Invalid game mode."));
    }
    const roster = {army: raw.army, budget: raw.budget, campaign:!!raw.campaign, entries: [], messages: [], total: 0};
    for (const item of raw.entries) {
      const form = formFor(raw.army,item.section,item.name);
      if (!form) throw new Error(t("В каталоге отсутствует корабль «") + String(item.name) + "».");
      if (typeof item.id !== "string" || ids.has(item.id) || !Array.isArray(item.choices)) throw new Error(t("Некорректная запись корабля."));
      ids.add(item.id);
      const opts = options(form);
      const counts = opts.map(initial);
      const seen = new Set();
      for (const choice of item.choices) {
        if (!Array.isArray(choice) || !number(choice[1])) throw new Error(t("Некорректное количество улучшений."));
        const [name, qty, savedIndex] = choice;
        const index = opts[savedIndex]?.name === name ? savedIndex : opts.findIndex(opt => opt.name === name);
        if (index < 0 || seen.has(index)) throw new Error(t("Неизвестная или повторная опция «") + String(name) + "».");
        seen.add(index);
        counts[index] = qty;
      }
      const entry = {id: item.id, name: form.name, section: form.section, form, counts, messages: []};
      for (const [field, limit] of [["customName",120],["description",1200]]) {
        if (item[field] === undefined) continue;
        if (typeof item[field] !== "string" || item[field].length > limit) throw new Error(t("Некорректная запись корабля."));
        if (item[field].trim()) entry[field] = item[field].trim();
      }
      opts.forEach((opt,i)=>{ if (opt.legacyQuantity && !seen.has(i)) counts[i]=opt.legacyQuantity(entry); });
      Campaign.checked(entry,item,roster.campaign);
      roster.entries.push(entry);
    }
    Campaign.prepare(raw,roster);
    // Resolve squadron-wide purchases and linked profiles before pricing the ships.
    roster.scenario=raw.scenario?.id;
    for(const entry of roster.entries)if(roster.scenario==="ex")entry.exterminator=Fleet.q(entry,"Exterminator");
    ARMIES.get(raw.army).prepare?.(roster);
    for (const entry of roster.entries) {
      entry.total = entryCost(entry, roster);
      if (!Number.isSafeInteger(entry.total)) throw new Error(t("Не удалось рассчитать стоимость ") + entry.name);
      roster.total += entry.total;
    }
    for (const entry of roster.entries) {
      const {form, counts} = entry;
      const groups = new Map();
      for (const [i, opt] of options(form).entries()) {
        const max = maximum(opt, entry, roster);
        const min = opt.min ?? 0;
        if (counts[i] && opt.unavailable)
          entry.messages.push(catalogueText(opt.label || opt.name) + " · " + opt.unavailable());
        else if (counts[i] < min || counts[i] > max || (counts[i] - min) % (opt.step || 1) !== 0)
          entry.messages.push(catalogueText(opt.label || opt.name) + t(" — допустимое количество ") + min + "–" + max + (opt.step > 1 ? t(", шаг ") + opt.step : "") + ".");
        if (!opt.group) continue;
        if (!groups.has(opt.group)) groups.set(opt.group, {count: 0, min: 0, max: 1});
        const g = groups.get(opt.group);
        if (opt.equipment) g.equipment = true;
        g.count += counts[i];
        if (opt.groupMax !== undefined) g.max = bound(opt.groupMax,entry);
        if (opt.groupMin !== undefined) g.min = bound(opt.groupMin,entry);
      }
      for (const [name, g] of groups) {
        if (g.count >= g.min && g.count <= g.max) continue;
        const label = g.equipment && name !== "Оружие" ? catalogueText("Оружие") + " · " + catalogueText(name) : catalogueText(name);
        entry.messages.push(label + t(" — выбрано ") + g.count + t(", требуется ") + (g.max===Infinity ? "≥ "+g.min : g.min === g.max ? g.min : g.min + "–" + g.max) + ".");
      }
      if (form.validate) entry.messages.push(...form.validate(entry, roster).map(catalogueText));
    }
    const army = ARMIES.get(raw.army);
    for (const section of army.sections) {
      for (const form of section.forms) {
        if (form.max === undefined) continue;
        const count = roster.entries.filter(e => e.form === form).length;
        if (count > form.max) roster.messages.push(form.name + t(" — максимум ") + form.max + t(" на флот, выбрано ") + count + ".");
      }
    }
    if (army.validate) {
      const entries = roster.entries.map(e => e.form.countsAs ? {...e, section:e.form.countsAs} : e);
      roster.messages.push(...army.validate({...roster, entries}, army).map(catalogueText));
    }
    if(roster.campaign)Campaign.checkFleet(roster);
    if(raw.tournamentRules&&!roster.campaign)roster.tournament=Tournament.inspect(roster);
    const scenarioNotes=Scenarios.apply(roster,raw.scenario,raw.sort);
    if (roster.total > roster.budget) roster.messages.push(t("Ростер превышает лимит на ") + (roster.total - roster.budget) + t(" очк."));
    if (raw.revision !== ARMY_INDEX[raw.army].date) roster.messages.push(t("Редакция сохранённого списка отличается. Проверьте стоимость и состав по текущей таблице."));
    const groups = new Map();
    // List validation and serialization use the purchases. The roster and reports use activations.
    roster.activations = roster.entries.flatMap(e=>e.form.activations?.(e) ?? [e]);
    roster.reminders = [...scenarioNotes,...(army.reminders?.(roster) ?? []),...(roster.tournament?.notes||[])];
    roster.pool = army.pool?.(roster) || "";
    for (const entry of roster.activations) {
      const key = JSON.stringify([entry.section, entry.name, entry.counts, entry.total, entry.customName, entry.description, entry.carrier, entry.widowmakers, entry.crewShared, entry.combined, entry.flagship, entry.gubbins, entry.xenolance, entry.appeals, entry.squadKey, entry.clanKey]);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(entry);
    }
    roster.groups = [...groups.values()];
    Squadrons.layout(roster,raw);
    return roster;
  }
  function groupName(copies, custom = true) {
    const entry = copies[0];
    return (custom && entry.customName ? entry.customName + " (" + entry.name + ")" : entry.name) + (copies.length > 1 ? " ×" + copies.length : "");
  }
  function portable(raw) {
    const saved=structuredClone(raw);
    if(saved.campaign)delete saved.tournamentRules;
    return saved;
  }
  function composition(entry, roster, framed=false) {
    const describe = entry.form.composition || ARMIES.get(roster.army).composition;
    return describe ? catalogueText(describe(entry, roster, framed)) : t("Не удалось загрузить состав корабля.");
  }
  function counted(parts) {
    return Object.entries(parts).filter(([, n]) => n > 0).map(([name, n]) => n + " × " + name).join(", ");
  }
  function problems(roster, custom = true) {
    return [...new Set([...roster.messages, ...roster.groups.flatMap((copies, i) =>
      copies.flatMap(e => e.messages.map(m => (i + 1) + ". " + groupName(copies,custom) + " — " + m)))])];
  }
  function format(raw, roster) {
    const info = ARMY_INDEX[raw.army];
    const lines = [displayTitle(raw), info.title, Tournament.title(roster), roster.total + " / " + raw.budget + t(" очк."), ""];
    let previous;
    for(const {frame,clan,rows} of roster.blocks){
      if(clan&&clan!==previous)lines.push(Squadrons.heading(clan)+" — "+clan.total+t(" очк."));
      previous=clan;
      if(frame)lines.push(Squadrons.heading(frame)+" — "+frame.total+t(" очк."));
      for(const {i,copies} of rows){
        const entry=copies[0];
        lines.push((i + 1) + ". " + groupName(copies) + " — " + entry.total * copies.length + t(" очк."), "   " + composition(entry, roster));
        lines.push("");
      }
    }
    lines.push(...roster.reminders);
    if (roster.pool) lines.push(roster.pool, "");
    const warnings = problems(roster);
    if (warnings.length) lines.push(t("Замечания к ростеру"), ...warnings, "");
    lines.push("BBGM · " + (roster.campaign ? tr("Кампания","Campaign") : "Skirmish") + " · " + info.date, info.url);
    const sources = roster.entries.flatMap(e => [e.form.sourceUrl, ...options(e.form).filter((o,i) => e.counts[i]).map(o => o.sourceUrl)]);
    for (const source of new Set(sources.filter(url => url && url !== info.url))) lines.push(source);
    return lines.join("\n");
  }
  return {displayTitle, create, add, addEscorts, decode, portable, problems, format, composition, counted, groupName, formFor, options, listCost, optionCost, startingCost, maximum, uuid};
})();
